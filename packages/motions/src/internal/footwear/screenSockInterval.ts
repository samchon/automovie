import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISockFaceScreen } from "./ISockFaceScreen";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import { SOCK_FACE_PADDING_VECTOR } from "./SOCK_FACE_PADDING_VECTOR";
import { encloseSockPoints } from "./encloseSockPoints";
import { joinSockBoxes } from "./joinSockBoxes";
import { sockFaceBoundsGap } from "./sockFaceBoundsGap";

/**
 * List the observations each swept sock face may reach in one interval.
 *
 * A face sweeps inside the box of its endpoint vertices. A probe whose
 * observed boxes over the interval stay a refinement away is clear of it.
 * Each remaining observation is screened against the face's box padded by
 * half the refinement, which encloses the padded vertices the clearance reads.
 *
 * @param observed Every displayed second's limb solids, by probe.
 * @param observations The interval's displayed seconds in reading order.
 */
export function screenSockInterval(
  faces: readonly (readonly number[])[],
  before: readonly IAutoMovieVector3[],
  after: readonly IAutoMovieVector3[],
  observed: readonly (readonly ISockObservedSolid[])[],
  observations: readonly number[],
): ISockFaceScreen[] {
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const occupied: IAutoMoviePropBox[] = observed[observations[0]!]!.map(
    (_, probe): IAutoMoviePropBox =>
      joinSockBoxes(
        observations.map(
          (observation): IAutoMoviePropBox =>
            observed[observation]![probe]!.bounds,
        ),
      ),
  );
  const screens: ISockFaceScreen[] = [];
  for (const [face, triangle] of faces.entries()) {
    const endpoints: IAutoMovieVector3[] = triangle.flatMap(
      (index): IAutoMovieVector3[] => [before[index]!, after[index]!],
    );
    const sweep: IAutoMoviePropBox = encloseSockPoints(endpoints);
    const near: number[] = [];
    for (const [probe, box] of occupied.entries())
      if (sockFaceBoundsGap(sweep, box) < refinement) near.push(probe);
    if (near.length === 0) continue;
    const position: IAutoMovieVector3 = AutoMovieEngineVector3.mean(endpoints);
    // Translate and pad the extrema in the exact order used for the vertices.
    // Each component operation is monotone, so this encloses the whole cloud.
    const padded: IAutoMoviePropBox = {
      min: AutoMovieEngineVector3.add(
        position,
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.subtract(sweep.min, position),
          SOCK_FACE_PADDING_VECTOR,
        ),
      ),
      max: AutoMovieEngineVector3.add(
        position,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(sweep.max, position),
          SOCK_FACE_PADDING_VECTOR,
        ),
      ),
    };
    const pairs: ISockFaceScreen["pairs"] = near.flatMap((probe) =>
      observations
        .filter(
          (observation): boolean =>
            sockFaceBoundsGap(padded, observed[observation]![probe]!.bounds) <
            refinement,
        )
        .map((observation) => ({ probe, observation })),
    );
    if (pairs.length !== 0) screens.push({ face, endpoints, position, pairs });
  }
  return screens;
}
