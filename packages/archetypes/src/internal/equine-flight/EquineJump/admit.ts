import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../../animals/AutoMovieArchetypeQuadrupedFooting";
import * as EquineObstacle from "../EquineObstacle";

import type { Technique } from "./Technique";
import type { IRequest } from "./IRequest";
import { HEIGHT } from "./HEIGHT";
import { SPREAD } from "./SPREAD";
import { DITCH } from "./DITCH";

/**
 * Admit a jump or a baulk on its leg.
 * Parameter archetype: The source archetype name.
 * Parameter index: The leg's index.
 * Parameter leg: The leg.
 * Parameter technique: The technique.
 * Parameter plan: The admitted trajectory plan.
 * Parameter footing: The authored footing.
 * Returns: The jump request, or undefined for an admitted baulk.
 * For a leg that is not a level forward
 * straight, a jump without obstacles or beyond the FEI's height, spread or
 * ditch width, a negative clearance, or a baulk that does not end at a halt
 * with a pause.
 */
export function admit(
  archetype: string,
  index: number,
  leg: AutoMovieArchetypeQuadruped.IRideLeg,
  technique: Technique,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  footing: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
): IRequest | undefined {
  if (
    leg.kind !== "straight" ||
    leg.reverse === true ||
    (leg.rise ?? 0) !== 0
  )
    refuse("A jump or a baulk needs a level forward straight leg");
  const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
  if (technique.kind === "baulk") {
    if (
      leg.pause === undefined ||
      plan.at(plan.when(span.from + span.span)).speed !== 0
    )
      refuse("A baulk must bring the horse to a halt and pause there");
    return undefined;
  }
  if (technique.clearance < 0)
    refuse("The clearance must be a nonnegative number of metres");
  const obstacles: EquineObstacle.IObstacle[] = EquineObstacle.read(
    plan,
    span,
    footing,
  );
  if (obstacles.length === 0)
    refuse("A jump needs an authored pole or ditch across the leg");
  const rails: readonly EquineObstacle.IObstacle[] = obstacles.filter(
    (o: EquineObstacle.IObstacle): boolean => o.top > 0,
  );
  if (rails.some((o: EquineObstacle.IObstacle): boolean => o.top > HEIGHT))
    refuse(`An obstacle may not exceed ${HEIGHT} m`);
  if (
    rails.length > 0 &&
    rails[rails.length - 1]!.to - rails[0]!.from > SPREAD
  )
    refuse(`A spread may not exceed ${SPREAD} m`);
  if (
    obstacles.some(
      (o: EquineObstacle.IObstacle): boolean =>
        o.top === 0 && o.to - o.from > DITCH,
    )
  )
    refuse(`A ditch may not exceed ${DITCH} m`);
  return {
    index,
    start: span.from,
    end: span.from + span.span,
    clearance: technique.clearance,
    obstacles,
  };

  /*
   * Report the leg that cannot carry the technique.
   */
  function refuse(reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: `legs[${index}].equineFootwork`,
      value: technique,
      feasible: null,
      reason,
      fix: "Approach the obstacle at the canter on a level straight leg.",
    });
  }
}
