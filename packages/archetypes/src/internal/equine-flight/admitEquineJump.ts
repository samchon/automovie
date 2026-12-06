import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";
import { readEquineObstacle } from "./readEquineObstacle";

import type { EquineJumpTechnique } from "./EquineJumpTechnique";
import type { IEquineJumpRequest } from "./IEquineJumpRequest";
import { EQUINE_JUMP_HEIGHT } from "./EQUINE_JUMP_HEIGHT";
import { EQUINE_JUMP_SPREAD } from "./EQUINE_JUMP_SPREAD";
import { EQUINE_JUMP_DITCH } from "./EQUINE_JUMP_DITCH";

/**
 * Admit a jump or a baulk on its leg.
 * @param archetype The source archetype name.
 * @param index The leg's index.
 * @param leg The leg.
 * @param technique The technique.
 * @param plan The admitted trajectory plan.
 * @param footing The authored footing.
 * @returns The jump request, or undefined for an admitted baulk.
 * @throws {AutoMovieArchetypeRefusal} For a leg that is not a level forward
 * straight, a jump without obstacles or beyond the FEI's height, spread or
 * ditch width, a negative clearance, or a baulk that does not end at a halt
 * with a pause.
 */
export function admitEquineJump(
  archetype: string,
  index: number,
  leg: AutoMovieArchetypeQuadruped.IRideLeg,
  technique: EquineJumpTechnique,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  footing: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
): IEquineJumpRequest | undefined {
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
  const obstacles: IEquineObstacleObstacle[] = readEquineObstacle(
    plan,
    span,
    footing,
  );
  if (obstacles.length === 0)
    refuse("A jump needs an authored pole or ditch across the leg");
  const rails: readonly IEquineObstacleObstacle[] = obstacles.filter(
    (o: IEquineObstacleObstacle): boolean => o.top > 0,
  );
  if (rails.some((o: IEquineObstacleObstacle): boolean => o.top > EQUINE_JUMP_HEIGHT))
    refuse(`An obstacle may not exceed ${EQUINE_JUMP_HEIGHT} m`);
  if (
    rails.length > 0 &&
    rails[rails.length - 1]!.to - rails[0]!.from > EQUINE_JUMP_SPREAD
  )
    refuse(`A spread may not exceed ${EQUINE_JUMP_SPREAD} m`);
  if (
    obstacles.some(
      (o: IEquineObstacleObstacle): boolean =>
        o.top === 0 && o.to - o.from > EQUINE_JUMP_DITCH,
    )
  )
    refuse(`A ditch may not exceed ${EQUINE_JUMP_DITCH} m`);
  return {
    index,
    start: span.from,
    end: span.from + span.span,
    clearance: technique.clearance,
    obstacles,
  };

  /**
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
