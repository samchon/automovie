import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionBound,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { HumanColliderBound } from "../collider-placement/bounds/HumanColliderBound";
import { HUMAN_GROUP_RADIANS_PER_DEGREE } from "./HUMAN_GROUP_RADIANS_PER_DEGREE";
import { HUMAN_GROUP_RIG_REFUSAL } from "./HUMAN_GROUP_RIG_REFUSAL";
import type { IHumanGroupAngularWriter } from "./IHumanGroupAngularWriter";
import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import type { IHumanGroupArticulationRefusal } from "./IHumanGroupArticulationRefusal";
import type { IHumanGroupSpeed } from "./IHumanGroupSpeed";
import { humanGroupLength } from "./humanGroupLength";
import { humanGroupTurnRefusal } from "./humanGroupTurnRefusal";
import { prepareHumanGroupCurveRate } from "./prepareHumanGroupCurveRate";
import { pureHumanGroupAxis } from "./pureHumanGroupAxis";
import { upperFloat64 as upper } from "./upperFloat64";

/**
 * Bound posed material travel from an unweighted world-axis turn and direct
 * clinical joint writers. Each pivot's rate acts only on material below it in
 * the rig. The contact normal bound sums angular travel independently of the
 * levers.
 */
export function prepareHumanGroupArticulation(
  body: IAutoMovieMotionHumanBody,
  turn: IAutoMovieMotionHumanPreparedCurve | undefined,
  joints: readonly IAutoMovieMotionHumanPreparedJoint[],
  sites: readonly Pick<IAutoMovieHumanoidSurfaces.IFrame, "bone" | "point">[],
): IHumanGroupArticulation | IHumanGroupArticulationRefusal {
  let turnRate: IHumanGroupAngularWriter["curve"] | undefined;
  if (turn !== undefined) {
    const count: number = turn.times.length - 1;
    if (
      turn.width !== 4 ||
      count < 1 ||
      turn.origins?.length !== 4 * count ||
      turn.coefficients.length !== 3 * (turn.degree + 1) * count ||
      !turn.times.slice(1).every((end, i): boolean => {
        const span: number = end - turn.times[i]!;
        return 0 < span && span < Infinity;
      })
    )
      return { success: false, reason: "the group turn needs ordered, nonempty quaternion cells" };
    turnRate = prepareHumanGroupCurveRate(turn);
    if (!pureHumanGroupAxis(turn, 1) && !pureHumanGroupAxis(turn, 2)) {
      const reason: string | undefined = humanGroupTurnRefusal(
        turn,
        turnRate,
        turn.origins,
      );
      if (reason !== undefined) return { success: false, reason };
    }
  }

  const levers: Map<AutoMovieHumanoidBone, number> = new Map();
  let rootLever: number = 0;
  for (const { bone, offset, shapes } of body.colliders.segments) {
    for (const shape of shapes) {
      const { centre, radius } = HumanColliderBound(shape);
      const extent: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
        upper(radius),
        [1, 1, 1],
        [
          humanGroupLength(offset),
          humanGroupLength(shape.transform.position),
          humanGroupLength(centre),
        ],
      );
      if (
        extent === undefined ||
        !include(bone as AutoMovieHumanoidBone, extent)
      )
        return HUMAN_GROUP_RIG_REFUSAL;
    }
  }
  for (const { bone, point } of sites)
    if (!include(bone, humanGroupLength(point))) return HUMAN_GROUP_RIG_REFUSAL;

  const rates: IHumanGroupAngularWriter[] = joints.map(
    ({ bone, angles }): IHumanGroupAngularWriter => ({
      curve: prepareHumanGroupCurveRate(angles),
      scale: HUMAN_GROUP_RADIANS_PER_DEGREE,
      lever: levers.get(bone) ?? 0,
    }),
  );
  if (turnRate !== undefined)
    rates.push({ curve: turnRate, scale: 1, lever: rootLever });
  return {
    success: true,
    keys: rates.flatMap(({ curve }) => curve.keys),
    speed(window): IHumanGroupSpeed | undefined {
      const values: number[] = [];
      for (const { curve, scale } of rates) {
        const rate: number | undefined = curve.rate(window);
        if (rate === undefined) return undefined;
        const radians: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
          0,
          [rate],
          [scale],
        );
        if (radians === undefined) return undefined;
        values.push(radians);
      }
      const distance: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
        0,
        values,
        rates.map(({ lever }) => lever),
      );
      const angle: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
        0,
        values,
        rates.map(() => 1),
      );
      return distance === undefined || angle === undefined
        ? undefined
        : { distance, angle };
    },
  };

  function include(bone: AutoMovieHumanoidBone, extent: number): boolean {
    let next: AutoMovieHumanoidBone | null = bone;
    let lever: number = extent;
    while (next !== null) {
      const record: IAutoMovieBone | undefined = body.bones[AutoMovieCoreBoneIndex[next]];
      if (record === undefined) return false;
      levers.set(next, Math.max(levers.get(next) ?? 0, lever));
      const raised: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
        lever,
        [1],
        [humanGroupLength(record.rest.translation)],
      );
      if (raised === undefined) return false;
      lever = raised;
      next = record.parent;
    }
    rootLever = Math.max(rootLever, lever);
    return true;
  }
}
