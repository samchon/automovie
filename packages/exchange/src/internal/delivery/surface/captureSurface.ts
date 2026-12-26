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
 * A second without a sample is told and left out, so the surface moves straight between
 * its neighbours. When none of the seconds has one, the nearest recorded sample stands
 * for the first. No span is left when the record holds no sample at all.
 *
 * @param seconds Seconds of the clip with the seconds at which the producer holds them.
 * @param charge Whether the budget still holds the given bytes.
 * @returns The spans in order, or null when the budget is spent.
 */
export function captureSurface(
  surface: AutoMovieExport.ISurface,
  seconds: ReadonlyMap<number, number>,
  charge: (bytes: number) => boolean,
  lost: IAutoMovieExportOutcome[],
  tell: (error: IAutoMovieExportError) => void,
): ISurfaceMoment[][] | null {
  const spans: ISurfaceMoment[][] = [];
  const missing: [number, number][] = [];
  let deformed: boolean = false;
  for (const [time, second] of seconds) {
    const sample: AutoMovieExport.ISurfaceSample | null = surface.sample(
      second,
    );
    if (!sample) missing.push([time, second]);
    else if (!checkFiniteSample(sample, second)) continue;
    else if (!own(time, sample)) return null;
  }
  const gap: [number, number] | undefined = missing[0];
  if (gap !== undefined) {
    const [time, wanted]: [number, number] = gap;
    let stand: number | null = null;
    if (spans.length === 0) {
      const { interval, times }: AutoMovieExport.ISurface = surface;
      const others: number[] = [...times, interval.start, interval.end]
        .filter((second: number): boolean => !missing.some((
          [, asked],
        ): boolean => asked === second))
        .sort((a: number, b: number): number => Math.abs(a - wanted) - Math.abs(b - wanted));
      for (const second of others) {
        const sample: AutoMovieExport.ISurfaceSample | null = surface.sample(
          second,
        );
        if (!sample || !checkFiniteSample(sample, second)) continue;
        if (!own(time, sample)) return null;
        stand = second;
        break;
      }
    }
    fault(
      `The recorded surface at second ${wanted}.`,
      `The sample is missing or belongs to another surface at ${missing.length} of ${seconds.size} seconds. ${
        spans.length === 0
          ? "The delivery goes without this surface."
          : stand === null
            ? "The surface moves straight between the samples beside them."
            : `The sample of second ${stand} is written.`
      }`,
      "Record the required interval again.",
    );
  }
  if (deformed)
    fault(
      "A resolved world-space draw surface.",
      "The samples still carry a skin, morph targets or a contact field. They are written undeformed.",
      "Evaluate the surface before capturing it.",
    );
  return spans;

  /** Reject a sample whose positions contain a non-finite vertex coordinate. */
  function checkFiniteSample(
    sample: AutoMovieExport.ISurfaceSample,
    second: number,
  ): boolean {
    const positions: ArrayLike<number> = sample.mesh.positions;
    for (let i: number = 0; i < positions.length; ++i) {
      if (Number.isFinite(positions[i]!)) continue;
      const vertex: number = Math.floor(i / 3);
      fault(
        `Finite vertex positions at second ${second}.`,
        `Surface "${surface.id}" has a non-finite position at second ${second}, vertex ${vertex}. The sample was left out.`,
        "Produce finite vertex coordinates for every captured sample.",
      );
      return false;
    }
    return true;
  }

  /** False when the budget is spent. */
  function own(time: number, sample: AutoMovieExport.ISurfaceSample): boolean {
    const { mesh } = sample;
    if (mesh.skin || mesh.targets?.length || mesh.contact)
      deformed = true;
    if (!charge(countMeshStreamBytes(mesh))) return false;
    // A producer can reuse its arrays on the next read.
    const moment: ISurfaceMoment = { time, mesh: copyMeshStreams(mesh) };
    const span: ISurfaceMoment[] | undefined = spans.at(-1);
    if (span && sameTopology(span[0]!.mesh, mesh)) span.push(moment);
    else spans.push([moment]);
    for (const outcome of sample.lost ?? [])
      if (!lost.some((entry: IAutoMovieExportOutcome): boolean =>
        entry.feature === outcome.feature && sameRecord(entry.source, outcome.source)))
        lost.push(outcome);
    return true;
  }

  function fault(expected: string, reason: string, recovery: string): void {
    tell(
      exportError("binding", "surfaces", surface.id, expected, reason, recovery),
    );
  }
}

/** Positions and normals may move. Every other array has to stay as it is. */
function sameTopology(a: IAutoMovieMesh, b: IAutoMovieMesh): boolean {
  const before: readonly ArrayLike<number>[] = a.moreUvs ?? [];
  const after: readonly ArrayLike<number>[] = b.moreUvs ?? [];
  return (
    before.length === after.length &&
    before.every((set: ArrayLike<number>, index: number): boolean => sameValues(set, after[index]!)) &&
    AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES.every((
      name: AutoMovieGeometryRenderInventoryOperations.MeshStreamName,
    ): boolean => {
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
