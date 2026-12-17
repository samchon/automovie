import { AutoMovieCorePchip64 } from "@automovie/core";
import type {
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { resolveHumanHeadCharts } from "../hair-surface/resolveHumanHeadCharts";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowAnchor } from "./IHumanBrowAnchor";
import type { IHumanBrowRidge } from "./IHumanBrowRidge";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";

/**
 * Pilot convention. Start at the admitted canthi and
 * section the anterior head wall above the globe and posterior lid edges.
 * The foremost point of a piecewise linear section occurs at an edge.
 * This measures skin prominence, not individual hairline or bone anatomy.
 */
export function deriveHumanBrowRidge(
  skin: IHumanBrowSkin,
  surface: IHumanBrowSurface,
  boundaries: IHumanLidBoundaries,
  side: "left" | "right",
): IHumanBrowRidge {
  const sign: number = side === "right" ? 1 : -1;
  const bone: string = side + "Eye";
  const eyes: IAutoMovieHumanPreparedSkinEye[] = skin.eyeMeshes.filter(
    (eye: IAutoMovieHumanPreparedSkinEye): boolean => eye.bone === bone,
  );
  const frames: IAutoMovieResolvedBone[] = skin.restBones.filter(
    (frame: IAutoMovieResolvedBone): boolean => frame.bone === bone,
  );
  if (eyes.length !== 1 || frames.length !== 1)
    throw new Error(side + " brow needs one globe and eye frame");
  const centre: IAutoMovieVector3 = frames[0]!.worldPosition;
  const globe: ReadonlyArray<number> | Float32Array =
    readPreparedMeshBuffers(eyes[0]!.mesh)?.positions ??
      eyes[0]!.mesh.positions;
  let top: number = -Infinity;
  for (let j: number = 1; j < globe.length; j += 3)
    top = Math.max(top, globe[j]!);
  if (!(top > 0 && Number.isFinite(top)) || globe.length % 3 !== 0)
    throw new Error(side + " brow needs a superior globe extent");
  const paths: [number[], number[]] | undefined = boundaries.margins.get(sign);
  if (paths === undefined) throw new Error(side + " brow needs two canthi");
  const { positions, indices, owners, coordinates }: IHumanBrowSurface = surface;
  let floor: number = centre.y + top;
  let inner: number = Infinity;
  let outer: number = -Infinity;
  for (const path of paths)
    for (const vertex of path) {
      floor = Math.max(floor, positions[3 * vertex + 1]!);
      const lateral: number = sign * positions[3 * vertex + 2]!;
      inner = Math.min(inner, lateral);
      outer = Math.max(outer, lateral);
    }
  const middle: number = sign * centre.z;
  if (!(inner > 0 && inner < middle && middle < outer))
    throw new Error(side + " brow canthi do not bracket the eye centre");
  const charts: ReadonlySet<number> = resolveHumanHeadCharts(owners);
  const triangles: number[] = [];
  let extent: number = outer;
  for (let offset: number = 0; offset < indices.length; offset += 3) {
    const a: number = 3 * indices[offset]!;
    const b: number = 3 * indices[offset + 1]!;
    const c: number = 3 * indices[offset + 2]!;
    if (
      Math.max(positions[a + 1]!, positions[b + 1]!, positions[c + 1]!) <=
      floor
    )
      continue;
    const za: number = sign * positions[a + 2]!;
    const zb: number = sign * positions[b + 2]!;
    const zc: number = sign * positions[c + 2]!;
    if (Math.max(za, zb, zc) <= 0) continue;
    if (
      !charts.has(coordinates[a]!) ||
      !charts.has(coordinates[b]!) ||
      !charts.has(coordinates[c]!)
    )
      continue;
    if (Math.max(positions[a]!, positions[b]!, positions[c]!) > centre.x) {
      triangles.push(offset);
      extent = Math.max(extent, za, zb, zc);
    }
  }
  const medial: IHumanBrowAnchor = required(inner);
  const pupil: IHumanBrowAnchor = required(middle);
  const lateral: IHumanBrowAnchor = required(outer);
  const anchors: IHumanBrowAnchor[] = [medial, pupil, lateral];
  // Sample once per nominal tail radius (the appearance contract's
  // two-millimetre tail diameter). Stop at the first unsupported section
  // or where the nominal lower edge would reach the orbital exclusion.
  const radius: number = 0.002 / 2;
  // The maximum authored width factor of two permits a head radius
  // equal to the whole nominal width. Do not round the cap across an
  // absent wall or past the sagittal plane.
  let cap: number = 0;
  for (let index: number = 1; index * radius <= 0.009; ++index) {
    const z: number = inner - index * radius;
    if (z <= 0 || section(z) === undefined) break;
    cap = index * radius;
  }
  const samples: number = Math.floor((extent - outer) / radius);
  if (!Number.isSafeInteger(samples))
    throw new Error(side + " brow needs a finite sampled wall");
  let tail: IHumanBrowAnchor = lateral;
  for (let index: number = 1; index <= samples; ++index) {
    const z: number = outer + index * radius;
    if (z <= tail.lateral)
      throw new Error(side + " brow tail cannot resolve the sampled skin extent");
    const next: IHumanBrowAnchor | undefined = section(z);
    if (next === undefined || next.height - radius <= floor) break;
    tail = next;
  }
  // Intermediate maxima establish continuity of sampled support. Fitting
  // their heights as knots also transfers individual mesh terraces into
  // the hairline. Interpolate only the landmarks and the final endpoint.
  if (tail !== lateral) anchors.push(tail);
  const xs: number[] = anchors.map(
    (point: IHumanBrowAnchor): number => point.lateral,
  );
  const ys: number[] = anchors.map(
    (point: IHumanBrowAnchor): number => point.height,
  );
  const slopes: number[] = AutoMovieCorePchip64.slopes(xs, ys);
  // The rounded head meets the measured medial station horizontally.
  slopes[0] = 0;
  return {
    medial,
    cap,
    centre: pupil,
    lateral,
    tail,
    height: new AutoMovieCorePchip64(xs, ys, slopes),
    floor,
    front: centre.x,
    triangles,
  };

  function required(z: number): IHumanBrowAnchor {
    const point: IHumanBrowAnchor | undefined = section(z);
    if (point === undefined)
      throw new Error(side + " brow needs an interior orbital ridge at " + z + " m");
    return point;
  }

  function section(lateral: number): IHumanBrowAnchor | undefined {
    let peak: number = centre.x;
    let height: number = -Infinity;
    let low: number = Infinity;
    let high: number = -Infinity;
    let flat: boolean = false;
    for (const offset of triangles)
      for (let j: number = 0; j < 3; ++j) {
        // Shared edges arrive twice with opposite winding. Interpolate
        // each crossing in canonical order so roundoff cannot create a
        // second apparent peak at a slightly different height.
        const first: number = indices[offset + j]!;
        const second: number = indices[offset + (j + 1) % 3]!;
        const a: number = 3 * Math.min(first, second);
        const b: number = 3 * Math.max(first, second);
        const start: number = sign * positions[a + 2]!;
        const end: number = sign * positions[b + 2]!;
        if (lateral < Math.min(start, end) || lateral > Math.max(start, end))
          continue;
        const endpoint: number = start === lateral
          ? a
          : end === lateral
            ? b
            : -1;
        const t: number = endpoint < 0 ? (lateral - start) / (end - start) : 0;
        const y: number = endpoint >= 0
          ? positions[endpoint + 1]!
          : positions[a + 1]! + t * (positions[b + 1]! - positions[a + 1]!);
        const x: number = endpoint >= 0
          ? positions[endpoint]!
          : positions[a]! + t * (positions[b]! - positions[a]!);
        if (y < floor || x <= centre.x) continue;
        low = Math.min(low, y);
        high = Math.max(high, y);
        if (x > peak) {
          peak = x;
          height = y;
          flat = false;
        } else if (x === peak && height !== y) flat = true;
      }
    if (flat || !(low < height && height < high) || !Number.isFinite(peak))
      return undefined;
    return { lateral, height };
  }
}
