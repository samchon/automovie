import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedMotion } from "../../animals/domestic/AutoMovieArchetypeQuadrupedMotion";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IEquineFlightClockAim } from "../equine-flight/IEquineFlightClockAim";
import { prepareSwingQuadrupedMotionArchetype } from "../quadruped-anatomy/prepareSwingQuadrupedMotionArchetype";
import type { IQuadrupedPoleSwingAxis } from "./IQuadrupedPoleSwingAxis";
import type { IQuadrupedPoleSwingBar } from "./IQuadrupedPoleSwingBar";
import type { IQuadrupedPoleSwingClearance } from "./IQuadrupedPoleSwingClearance";
import type { IQuadrupedPoleSwingKnot } from "./IQuadrupedPoleSwingKnot";
import type { IQuadrupedPoleSwingProbe } from "./IQuadrupedPoleSwingProbe";
import { QUADRUPED_POLE_SWING_SHARES } from "./QUADRUPED_POLE_SWING_SHARES";
import type { QuadrupedPoleSwingAim } from "./QuadrupedPoleSwingAim";
import type { QuadrupedPoleSwingCrossings } from "./QuadrupedPoleSwingCrossings";
import { apexQuadrupedPoleSwing } from "./apexQuadrupedPoleSwing";
import { floorQuadrupedPoleSwing } from "./floorQuadrupedPoleSwing";
import { prepareAcrossQuadrupedPoleSwing } from "./prepareAcrossQuadrupedPoleSwing";
import { roundQuadrupedPoleSwing } from "./roundQuadrupedPoleSwing";
import { weightQuadrupedSwingChord } from "./weightQuadrupedSwingChord";

/** Prepare one limb's pole clearance query from its fixed geometry. */
export function prepareCrossingsQuadrupedPoleSwing(
  ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  parts: readonly IAutoMovieModelPart[],
  shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState,
): ((
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  chain: readonly IAutoMovieVector3[],
) => QuadrupedPoleSwingCrossings) | undefined {
  if (ground === undefined || ground.poles.length === 0) return undefined;
  const poles: readonly IQuadrupedPoleSwingAxis[] = ground.poles.map(
    (pole: AutoMovieArchetypeQuadrupedFooting.IPole): IQuadrupedPoleSwingAxis => ({
      radius: pole.radius,
      across: prepareAcrossQuadrupedPoleSwing(pole),
    }),
  );
  const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
    prepareSwingQuadrupedMotionArchetype();
  const knots: readonly IQuadrupedPoleSwingKnot[] = Array.from(
    { length: QUADRUPED_POLE_SWING_SHARES - 1 },
    (_unused: unknown, index: number): IQuadrupedPoleSwingKnot => {
      const share: number = (index + 1) / QUADRUPED_POLE_SWING_SHARES;
      const row: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(share);
      return { share, ...row, weight: weightQuadrupedSwingChord(share, "elapsed") };
    },
  ).filter((knot: IQuadrupedPoleSwingKnot): boolean => knot.rise > 0);
  return (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    chain: readonly IAutoMovieVector3[],
  ): QuadrupedPoleSwingCrossings => {
    const up: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      chain[3]!,
      chain[4]!,
    );
    const radius: number = roundQuadrupedPoleSwing(limb, parts);
    const clearances: readonly IQuadrupedPoleSwingClearance[] = poles.map(
      (
        { radius: poleRadius, across }: IQuadrupedPoleSwingAxis,
      ): IQuadrupedPoleSwingClearance => {
        const reach: number = poleRadius + radius;
        return { reach, reachSquared: reach * reach, across };
      },
    );
    const neutralX: number = chain[0]!.x;
    return (
      aim: QuadrupedPoleSwingAim,
      off: number,
      on: number,
    ): (() => number) => {
      const duration: number = on - off;
      const samples: readonly IQuadrupedPoleSwingProbe[] = knots.map(
        (knot: IQuadrupedPoleSwingKnot): IQuadrupedPoleSwingProbe => ({
          ...knot,
          time: off + knot.share * duration,
        }),
      );
      return (): number => apexQuadrupedPoleSwing(
        clearances,
        samples,
        (knot: IQuadrupedPoleSwingProbe): IQuadrupedPoleSwingBar => {
          const moment: AutoMovieArchetypeTrajectory.IState = shown(knot.time);
          const goal: IEquineFlightClockAim = aim(
            moment,
            knot.along,
            knot.weight,
          );
          const x: number = goal.x ?? neutralX;
          return {
            ground: AutoMovieArchetypeFrame.point(moment.placement, {
              x,
              y: floorQuadrupedPoleSwing(goal, x),
              z: goal.z,
            }),
            axis: AutoMovieCoreQuaternion.rotateVector(
              moment.placement.rotation,
              up,
            ),
          };
        },
      );
    };
  };
}
