import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieHumanLimb, IAutoMovieQuaternion as Rotation } from "@automovie/interface";

import { limbFindings } from "../human-action/limbFindings";
import { attitudeTrace } from "./attitudeTrace";
import type { BodyChoices } from "./BodyChoices";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyFreedom } from "./IBodyFreedom";
import { nearestTurns } from "./nearestTurns";
import { placeBodyFreedoms } from "./placeBodyFreedoms";

/**
 * Turn each hold whose limb misses the reference to where that limb's end is
 * nearest to its unturned attitude, over all instants that keep the hold.
 *
 * The limits of a wrist or an ankle leave a solve that starts half a turn away
 * no way that improves, so it starts on the right side.
 *
 * @param choices What to fill.
 * @param motions The motions of each freedom.
 * @param demands What the instants ask.
 * @param eased The attitude that a limb's end has at one of them with its joints unturned.
 */
export function easeBodyFreedoms(
  choices: BodyChoices,
  motions: ReadonlyMap<string, readonly IBodyFreedom.IMotion[]>,
  demands: readonly IBodyDemand[],
  eased: (demand: number, limb: AutoMovieHumanLimb) => Rotation,
): void {
  for (const [id, own] of motions) {
    const kept = demands.flatMap(({ holds }, i) => holds.flatMap(({ limb, goal, attitude, terms: { free } }) =>
      limb && goal && attitude && free.some((item) => item.id === id && item.share === 1)
        ? [{ i, limb, goal, wanted: { position: V.create(0, 0, 0), rotation: attitude }, free }] : []));
    if (!kept.some(({ goal }) => limbFindings(goal).length)) continue;
    const best: readonly Rotation[] = kept.map(({ i, limb }) => eased(i, limb));
    const values: Float64Array = choices.get(id)!;
    const set = (chosen: readonly number[]): void => {
      for (const [k, value] of chosen.entries()) values[k] = 2 * value / (own[k]!.most - own[k]!.least);
    };
    set(nearestTurns(own, (chosen) => {
      set(chosen);
      return kept.reduce((sum, { wanted, free }, k) =>
        sum + attitudeTrace(placeBodyFreedoms(choices, wanted, free).frame.rotation, best[k]!), 0);
    }));
  }
}
