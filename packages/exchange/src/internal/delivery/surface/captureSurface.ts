import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { exportError } from "../admission/exportError";
import { MESH_STREAM_NAMES } from "../shape/MESH_STREAM_NAMES";
import { copyMeshStreams } from "../shape/copyMeshStreams";
import { countMeshStreamBytes } from "../shape/countMeshStreamBytes";
import type { MeshStreamName } from "../shape/MeshStreamName";
import type { ISurfaceMoment } from "./ISurfaceMoment";
import { sameRecord } from "./sameRecord";

/**
 * Own the samples of a surface at the given seconds. The bytes of each are charged before
 * the next one is read.
 *
 * @param seconds Seconds of the clip with the seconds at which the producer holds them.
 */
export function captureSurface(
  surface: AutoMovieExport.ISurface,
  seconds: ReadonlyMap<number, number>,
  charge: (bytes: number) => IAutoMovieExportError | null,
  lost: IAutoMovieExportOutcome[],
): ISurfaceMoment[] | IAutoMovieExportError {
  const moments: ISurfaceMoment[] = [];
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
    const first: IAutoMovieMesh | undefined = moments[0]?.mesh;
    // @todo The film compiler's `planDelivery` admits no zero scale, by which a file
    //   switches between two meshes. Once it does, a surface that is torn or remeshed is
    //   written as one mesh for each span of equal topology. Until then the caller
    //   exports the spans one by one.
    if (first && !sameTopology(first, mesh))
      return refuse(
        "The same vertices, triangles and coordinates at second " + second + ".",
        "Morph targets move the vertices of one mesh and cannot change what connects them.",
        "Export the spans before and after the change as separate clips.",
      );
    // A producer can reuse its arrays on the next read.
    moments.push({ time, mesh: copyMeshStreams(mesh) });
    for (const outcome of sample.lost ?? [])
      if (!lost.some((entry: IAutoMovieExportOutcome): boolean =>
        entry.feature === outcome.feature && sameRecord(entry.source, outcome.source)))
        lost.push(outcome);
  }
  return moments;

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
  return MESH_STREAM_NAMES.every((name: MeshStreamName): boolean => {
    const left: number[] | null = a[name] ?? null;
    const right: number[] | null = b[name] ?? null;
    if (left === null || right === null) return left === right;
    return (
      left.length === right.length &&
      (name === "positions" ||
        name === "normals" ||
        left.every((value: number, i: number): boolean => value === right[i]))
    );
  });
}
