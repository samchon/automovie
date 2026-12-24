import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";
import { copyMeshStreams } from "../shape/copyMeshStreams";
import { countMeshStreamBytes } from "../shape/countMeshStreamBytes";
import type { ISurfaceMoment } from "./ISurfaceMoment";
import { sameRecord } from "./sameRecord";

/**
 * Own the samples of a surface at the given seconds. The bytes of each are charged before
 * the next one is read. A span ends where the connections of the surface change, since
 * morph targets move the vertices of one mesh and cannot change what connects them.
 *
 * @param seconds Seconds of the clip with the seconds at which the producer holds them.
 */
export function captureSurface(
  surface: AutoMovieExport.ISurface,
  seconds: ReadonlyMap<number, number>,
  charge: (bytes: number) => IAutoMovieExportError | null,
  lost: IAutoMovieExportOutcome[],
): ISurfaceMoment[][] | IAutoMovieExportError {
  const spans: ISurfaceMoment[][] = [];
  for (const [time, second] of seconds) {
    const sample: AutoMovieExport.ISurfaceSample | null = surface.sample(second);
    if (!sample)
      return refuse(
        "The recorded surface at second " + second + ".",
        "The sample is missing or belongs to another surface.",
        "Record the required interval again.",
      );
    const { mesh } = sample;
    if (mesh.skin || mesh.partSkin || mesh.targets?.length || mesh.contact)
      return refuse(
        "A resolved world-space draw surface.",
        "The sample still requires deformation.",
        "Evaluate the surface before capturing it.",
      );
    const over: IAutoMovieExportError | null = charge(countMeshStreamBytes(mesh));
    if (over) return over;
    // A producer can reuse its arrays on the next read.
    const moment: ISurfaceMoment = { time, mesh: copyMeshStreams(mesh) };
    const span: ISurfaceMoment[] | undefined = spans.at(-1);
    if (span && sameTopology(span[0]!.mesh, mesh)) span.push(moment);
    else spans.push([moment]);
    for (const outcome of sample.lost ?? [])
      if (!lost.some((entry: IAutoMovieExportOutcome): boolean =>
        entry.feature === outcome.feature && sameRecord(entry.source, outcome.source)))
        lost.push(outcome);
  }
  return spans;

  function refuse(
    expected: string,
    reason: string,
    recovery: string,
  ): IAutoMovieExportError {
    return exportError("binding", "surfaces", surface.id, expected, reason, recovery);
  }
}

/** Positions and normals may move. Every other array has to stay as it is. */
function sameTopology(a: IAutoMovieMesh, b: IAutoMovieMesh): boolean {
  const before: readonly ArrayLike<number>[] = a.moreUvs ?? [];
  const after: readonly ArrayLike<number>[] = b.moreUvs ?? [];
  return (
    before.length === after.length &&
    before.every((set: ArrayLike<number>, index: number): boolean => sameValues(set, after[index]!)) &&
    AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES.every((name: AutoMovieGeometryRenderInventoryOperations.MeshStreamName): boolean => {
      const left: ArrayLike<number> | null = a[name] ?? null;
      const right: ArrayLike<number> | null = b[name] ?? null;
      if (left === null || right === null) return left === right;
      return name === "positions" || name === "normals"
        ? left.length === right.length
        : sameValues(left, right);
    })
  );
}

/** Whether two arrays hold the same numbers, whichever kind of array each is. */
function sameValues(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}
