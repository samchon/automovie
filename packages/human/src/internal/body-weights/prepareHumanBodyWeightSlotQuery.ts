import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";

import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { prepareHumanBodyWeightSampleKernel } from "./prepareHumanBodyWeightSampleKernel";

/**
 * Register the CC0 body weight surface by homologous rest joints and query
 * its Wendland C2 donor rows directly into a flat source-slot scratch buffer
 * without per-vertex `Map` allocations.
 *
 * Uses the exact same thin-plate spline, trust thresholds (5% diagonal and
 * 35 degrees, Abdrashitov et al. 2023 section 3.1) and hemisphere normal
 * affinity (Sun et al. 2007 equation 8) as `prepareHumanBodyWeightQuery`.
 */
export function prepareHumanBodyWeightSlotQuery(
  source: IHumanBodyWeightSource,
  target: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>,
  diagonal: number,
  excludedSlot: number = -1,
): (
  point: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  scratch: IHumanBodyWeightSlotScratch,
) => boolean {
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const bone of source.palette) {
    const origin: AutoMovieVector3Tuple | undefined = source.landmarks[bone];
    const image: AutoMovieVector3Tuple | undefined = target.get(bone);
    if (origin === undefined || image === undefined) continue;
    from.push(origin);
    to.push(image);
  }
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(from, to);
  function bytes(encoded: string): Uint8Array<ArrayBuffer> {
    return Uint8Array.from(atob(encoded), (c: string): number =>
      c.charCodeAt(0),
    );
  }
  const original: Float32Array = new Float32Array(
    bytes(source.positions).buffer,
  );
  const indices: number[] = Array.from(
    new Uint16Array(bytes(source.indices).buffer),
  );
  const starts: Uint32Array = new Uint32Array(bytes(source.starts).buffer);
  const slots: Uint8Array = bytes(source.slots);
  const weights: Float32Array = new Float32Array(bytes(source.weights).buffer);
  const positions: number[] = new Array<number>(original.length);
  const mapped: number[] = [];
  for (let i: number = 0; i < original.length; i += 3) {
    spline.map([original[i]!, original[i + 1]!, original[i + 2]!], mapped);
    positions[i] = mapped[0]!;
    positions[i + 1] = mapped[1]!;
    positions[i + 2] = mapped[2]!;
  }
  const mesh: IAutoMovieMesh = AutoMovieCoreGeometry.meshOf(positions, indices);
  const nearest: (p: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieCoreGeometry.createSignedMeshQuery(mesh, { boundary: "open" });
  const normals: number[] = mesh.normals!;
  function affinity(vertex: number, normal: AutoMovieVector3Tuple): number {
    const i: number = 3 * vertex;
    const dot: number =
      normals[i]! * normal[0] +
      normals[i + 1]! * normal[1] +
      normals[i + 2]! * normal[2];
    return dot > 0 ? dot * dot : 0;
  }
  const limit: number = 0.05 * diagonal;
  const cosine: number = Math.cos((35 * Math.PI) / 180);
  function add(
    scratch: IHumanBodyWeightSlotScratch,
    vertex: number,
    share: number,
  ): void {
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    let count: number = scratch.count;
    const end: number = starts[vertex + 1]!;
    for (let k: number = starts[vertex]!; k < end; ++k) {
      const slot: number = slots[k]!;
      if (slot === excludedSlot) continue;
      if (values[slot] === 0) used[count++] = slot;
      values[slot] = values[slot]! + share * weights[k]!;
    }
    scratch.count = count;
  }
  const sample: (
    point: AutoMovieVector3Tuple,
    row: IHumanBodyWeightSlotScratch,
    normal: AutoMovieVector3Tuple,
  ) => void = prepareHumanBodyWeightSampleKernel<IHumanBodyWeightSlotScratch>(
    mesh.positions,
    add,
    affinity,
  );
  return (
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    scratch: IHumanBodyWeightSlotScratch,
  ): boolean => {
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    for (let i: number = 0; i < scratch.count; ++i) values[used[i]!] = 0;
    scratch.count = 0;
    const hit: IAutoMovieSignedMeshQueryHit = nearest(point);
    if (
      hit.distance > limit ||
      hit.normal[0]! * normal[0] +
        hit.normal[1]! * normal[1] +
        hit.normal[2]! * normal[2] <
        cosine
    )
      return false;
    sample(point, scratch, normal);
    return scratch.count > 0;
  };
}
