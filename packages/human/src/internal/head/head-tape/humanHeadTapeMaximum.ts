import type {
  IAutoMovieHumanHeadTape,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { AutoMovieHumanHeadTapeSource } from "../../../generation/AutoMovieHumanHeadTapeSource";
import { humanHeadTapeSourceMeasure } from "../head-tape-source/humanHeadTapeSourceMeasure";
import { humanHeadTapeSourcePlane } from "../head-tape-source/humanHeadTapeSourcePlane";

/**
 * Numerically maximize regular front-higher/no-side-tilt cranial paths.
 *
 * @evidence contracts/common.md#principled-implementation Actual plane anchors range above glabella and within the retained cranial region; both ear attachment inequalities are checked in world sagittal coordinates before original-source integration.
 * @evidence contracts/common.md#clear-and-simple-design The best admitted coarse start at each posterior-coordinate column receives simplex refinement under one shared evaluation budget, avoiding a single basin selected only by the longest coarse sample.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Only explicit range/anatomical exclusions and the original crown-pole endpoint are skipped. All producer, callback, getter, source/frame and quadrature errors propagate unchanged. An active artificial boundary or exhausted search resolution is refused; numerical search is not a global certificate.
 * @evidence contracts/common.md#meaningful-documentation States region, protocol inequalities, regular-path restriction and explicit numerical resolution.
 * @evidence contracts/performance.md#efficient-algorithms At most512 attempted plane measurements, each reusing the same admitted source and shared quadrature.
 * @evidence contracts/performance.md#reuse-equivalent-work Scalar closure can supply the previous optimum as an additional seed; all members borrow identical original scalar preparations.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The call retains only its best witness, source reader and scalar counters; no evaluated-plane or geometry cache survives.
 */
export function humanHeadTapeMaximum(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  region: IAutoMovieHumanHeadTape.MaximumRegion,
  attachments: readonly IAutoMovieHumanHeadTape.P2[],
  seed?: IAutoMovieHumanHeadTape.MaximumSeed,
): IAutoMovieHumanHeadTape.IPath {
  const [first, brow, crown]: readonly [number, number, number] = region;
  if (
    reader.source.domain[0] > first || first >= brow || brow >= crown || crown !== reader.source.domain[1]
  )
    throw new Error(
      "Head tape source has no ordered original cranial region",
    );
  let evaluations: number = 0;
  let unavailable: number = 0;
  let best: IAutoMovieHumanHeadTape.IPath | null = null;
  const coarse: IAutoMovieHumanHeadTape.IPath[] = [];
  const measuredPlanes: Map<string, IAutoMovieHumanHeadTape.IPath | null> =
    new Map();
  function evaluate(
    u: number,
    v: number,
  ): IAutoMovieHumanHeadTape.IPath | null {
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const key: string = `${u},${v}`;
    if (measuredPlanes.has(key)) return measuredPlanes.get(key)!;
    if (evaluations >= 512) return null;
    evaluations++;
    if (
      u === 1 &&
      (reader.part.pole === "top" || reader.part.pole === "both")
    ) {
      unavailable++;
      return null;
    }
    const front: number = brow + u * (crown - brow);
    const back: number = first + v * (front - first);
    const plane: IAutoMovieHumanHeadTapeSource.IPlane =
      humanHeadTapeSourcePlane(reader, front, back);
    if (
      attachments.some(
        (point: IAutoMovieHumanHeadTape.P2): boolean =>
          plane.a + plane.b * point[0] < point[1],
      )
    )
      return null;
    const measured: ReturnType<typeof AutoMovieHumanHeadTapeSource.measure> =
      humanHeadTapeSourceMeasure(reader, plane, 2);
    const path: IAutoMovieHumanHeadTape.IPath = {
      plane,
      ...measured,
      coordinates: [u, v],
      resolution: 1,
      evaluations,
      unavailable,
    };
    measuredPlanes.set(key, path);
    return path;
  }
  for (const u of [0, 0.5, 1])
    for (const v of [0, 0.5, 1]) {
      const candidate: IAutoMovieHumanHeadTape.IPath | null = evaluate(u, v);
      if (candidate !== null) coarse.push(candidate);
      if (
        candidate !== null &&
        (best === null || candidate.lengthMm > best.lengthMm)
      )
        best = candidate;
    }
  if (seed !== undefined) {
    const candidate: IAutoMovieHumanHeadTape.IPath | null = evaluate(
      seed[0],
      seed[1],
    );
    if (
      candidate !== null &&
      (best === null || candidate.lengthMm > best.lengthMm)
    )
      best = candidate;
  }
  if (best === null)
    throw new Error(
      "No admitted original head tape plane in the anatomical source region",
    );
  const starts: IAutoMovieHumanHeadTape.IPath[] = [best];
  for (const v of [0, 0.5, 1]) {
    const column: IAutoMovieHumanHeadTape.IPath | undefined = coarse
      .filter(
        (path: IAutoMovieHumanHeadTape.IPath): boolean =>
          path.coordinates[1] === v,
      )
      .sort(
        (
          a: IAutoMovieHumanHeadTape.IPath,
          b: IAutoMovieHumanHeadTape.IPath,
        ): number => b.lengthMm - a.lengthMm,
      )[0];
    if (column !== undefined && !starts.includes(column)) starts.push(column);
  }
  const maxima: IAutoMovieHumanHeadTape.IPath[] = starts.map(refine);
  maxima.sort(
    (
      a: IAutoMovieHumanHeadTape.IPath,
      b: IAutoMovieHumanHeadTape.IPath,
    ): number => b.lengthMm - a.lengthMm,
  );
  const selected: IAutoMovieHumanHeadTape.IPath = maxima[0]!;
  const step: number = selected.resolution;
  const upperBoundary: boolean = selected.coordinates[0] >= 1 - 2 * step;
  const lowerBoundary: boolean = selected.coordinates[1] <= 2 * step;
  if (upperBoundary || lowerBoundary)
    throw new Error(
      `Head tape maximum unresolved: ${JSON.stringify({ upperBoundary, lowerBoundary, region, coordinates: selected.coordinates, step, evaluations, unavailable, lengthMm: selected.lengthMm, differenceMm: selected.differenceMm, plane: selected.plane })}`,
    );
  return { ...selected, evaluations, unavailable };

  /**
   * Refine one admitted basin; no producer failure is classified as an
   * unavailable candidate.
   */
  function refine(
    initial: IAutoMovieHumanHeadTape.IPath,
  ): IAutoMovieHumanHeadTape.IPath {
    const simplex: IAutoMovieHumanHeadTape.IPath[] = [initial];
    for (const component of [0, 1] as const) {
      let vertex: IAutoMovieHumanHeadTape.IPath | null = null;
      for (const direction of [1, -1]) {
        const point: [number, number] = [...initial.coordinates];
        point[component] += direction / 8;
        vertex = evaluate(...point);
        if (vertex !== null) break;
      }
      if (vertex === null)
        throw new Error(
          "Head tape has no admitted nondegenerate numerical simplex",
        );
      simplex.push(vertex);
    }
    let step: number = Infinity;
    while (evaluations < 512) {
      simplex.sort(
        (
          a: IAutoMovieHumanHeadTape.IPath,
          b: IAutoMovieHumanHeadTape.IPath,
        ): number => b.lengthMm - a.lengthMm,
      );
      const leader: IAutoMovieHumanHeadTape.IPath = simplex[0]!;
      step = Math.max(
        ...simplex
          .slice(1)
          .map((vertex: IAutoMovieHumanHeadTape.IPath): number =>
            Math.hypot(
              vertex.coordinates[0] - leader.coordinates[0],
              vertex.coordinates[1] - leader.coordinates[1],
            ),
          ),
      );
      if (step <= 1e-7) break;
      const worst: IAutoMovieHumanHeadTape.IPath = simplex[2]!;
      const centre: [number, number] = leader.coordinates.map(
        (value: number, index: number): number =>
          (value + simplex[1]!.coordinates[index]!) / 2,
      ) as [number, number];
      function moved(factor: number): IAutoMovieHumanHeadTape.IPath | null {
        return evaluate(
          centre[0] + factor * (centre[0] - worst.coordinates[0]),
          centre[1] + factor * (centre[1] - worst.coordinates[1]),
        );
      }
      const reflected: IAutoMovieHumanHeadTape.IPath | null = moved(1);
      if (reflected !== null && reflected.lengthMm > leader.lengthMm) {
        const expanded: IAutoMovieHumanHeadTape.IPath | null = moved(2);
        simplex[2] =
          expanded !== null && expanded.lengthMm > reflected.lengthMm
            ? expanded
            : reflected;
      } else if (
        reflected !== null &&
        reflected.lengthMm > simplex[1]!.lengthMm
      )
        simplex[2] = reflected;
      else {
        const outside: boolean =
          reflected !== null && reflected.lengthMm > worst.lengthMm;
        const contracted: IAutoMovieHumanHeadTape.IPath | null = moved(
          outside ? 0.5 : -0.5,
        );
        if (
          contracted !== null &&
          contracted.lengthMm >
            (outside ? reflected!.lengthMm : worst.lengthMm)
        )
          simplex[2] = contracted;
        else
          for (let index: number = 1; index < 3; index++) {
            const vertex: IAutoMovieHumanHeadTape.IPath = simplex[index]!;
            const shrunk: IAutoMovieHumanHeadTape.IPath | null = evaluate(
              (leader.coordinates[0] + vertex.coordinates[0]) / 2,
              (leader.coordinates[1] + vertex.coordinates[1]) / 2,
            );
            if (shrunk === null)
              throw new Error(
                "Head tape numerical contraction has no admitted source plane",
              );
            simplex[index] = shrunk;
          }
      }
    }
    simplex.sort(
      (
        a: IAutoMovieHumanHeadTape.IPath,
        b: IAutoMovieHumanHeadTape.IPath,
      ): number => b.lengthMm - a.lengthMm,
    );
    const selected: IAutoMovieHumanHeadTape.IPath = simplex[0]!;
    const exhausted: boolean = step > 1e-7;
    if (exhausted)
      throw new Error(
        `Head tape numerical search budget unresolved: ${JSON.stringify({ region, coordinates: selected.coordinates, step, evaluations, unavailable })}`,
      );
    return { ...selected, resolution: step, evaluations, unavailable };
  }
}
