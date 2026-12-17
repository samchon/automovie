import type {
  IAutoMovieBuiltEnvironmentSupportSweep,
  IAutoMovieBuiltFloatingBody,
  IAutoMovieBuiltSupportSweepReport,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import {
  AutoMovieCoreSupportTolerance,
} from "../../architecture/AutoMovieCoreSupportTolerance";
import { footprintsOverlap } from "../built-placement/footprintsOverlap";
import { prepareFirstAtOrAfter } from "../keyframes/keyframeSearch/prepareFirstAtOrAfter";
import type { ICandidateSolid } from "./ICandidateSolid";
import type { IResolvedBody } from "./IResolvedBody";
import { resolveBodies } from "./resolveBodies";
import { supportToleranceFinding } from "./supportToleranceFinding";

export function environmentSupportSweep(
  props: IAutoMovieBuiltEnvironmentSupportSweep.IProps,
): IAutoMovieResult<IAutoMovieBuiltSupportSweepReport, IAutoMovieConstraintError, IAutoMovieBuiltSupportSweepReport | null> {
  const tolerance: number = props.tolerance ?? AutoMovieCoreSupportTolerance;
  if (tolerance < 0)
    return { success: false, value: null, errors: [supportToleranceFinding("$input.tolerance", tolerance)] };
  const groundY: number = props.groundY ?? 0;

  const bodies = resolveBodies(props.environment);
  const { resolved, unresolved } = bodies.value;
  // Descending top heights make the first footprint hit below the slack-adjusted
  // ceiling the nearest admitted candidate.
  const descending: ICandidateSolid[] = resolved
    .flatMap((owner: IResolvedBody): ICandidateSolid[] =>
      owner.body.solids.map(
        (solid: IAutoMovieSubjectBox): ICandidateSolid => ({ solid, owner }),
      ),
    )
    .sort(
      (left: ICandidateSolid, right: ICandidateSolid): number =>
        right.solid.max.y - left.solid.max.y,
    );
  // A negated height ascends, as the search needs.
  const firstAtOrBelow: (negatedCeiling: number) => number =
    prepareFirstAtOrAfter(
      descending.length,
      (index: number): number => -descending[index]!.solid.max.y,
    );
  const floating: IAutoMovieBuiltFloatingBody[] = [];
  let grounded: number = 0;
  let borne: number = 0;
  let compared: number = 0;
  for (const subject of resolved) {
    const bounds: IAutoMovieSubjectBox = subject.body.bounds;
    if (bounds.min.y <= groundY + tolerance) {
      ++grounded;
      continue;
    }
    let nearest: IAutoMovieBuiltFloatingBody["below"] = null;
    for (
      let index: number = firstAtOrBelow(-(bounds.min.y + tolerance));
      index < descending.length;
      ++index
    ) {
      const candidate: ICandidateSolid = descending[index]!;
      if (candidate.owner === subject) continue;
      ++compared;
      if (footprintsOverlap(bounds, candidate.solid) === false) continue;
      nearest = {
        body: candidate.owner.locator,
        clearance: bounds.min.y - candidate.solid.max.y,
      };
      break;
    }
    if (nearest !== null && nearest.clearance <= tolerance) {
      ++borne;
      continue;
    }
    floating.push({
      body: subject.locator,
      basis: subject.body.bounds.basis,
      below: nearest,
    });
  }
  return {
    ...bodies,
    value: {
      measured: resolved.length,
      compared,
      grounded,
      borne,
      floating,
      unresolved,
    },
  };
}
