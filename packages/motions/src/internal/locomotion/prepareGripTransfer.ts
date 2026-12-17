import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreEnvelope,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import type { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { ZERO } from "../reference-frames/ZERO";
import { prepareMixHumanPosture } from "../rider-placement/equestrian/prepareMixHumanPosture";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";
import type { prepareHumanKeyedSupportRegistration } from "./prepareHumanKeyedSupportRegistration";

/**
 * Guide a suspended pull around its two fixed grips. A straight root chord
 * cuts inside the arms' sweep and can fold the elbows past their limits.
 * Register the moving shape to both grip points before laying the tracks.
 * Authored keys retain their normal constraints and remain the only stops.
 */
export function prepareGripTransfer(
  body: IAutoMovieMotionHumanBody,
  contacts: readonly IHumanKeyedSupportContact[],
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  frames: ReturnType<typeof preparePoseBones>,
  register: ReturnType<typeof prepareHumanKeyedSupportRegistration>,
  fit: ReturnType<typeof prepareHumanBodyFitFit>,
): (a: IKey, b: IKey) => IKey[] {
  const ease: (ratio: number) => number = AutoMovieCoreEnvelope.prepareSmooth();
  return (a: IKey, b: IKey): IKey[] => {
    const held: IHumanKeyedSupportContact[] = contacts.filter(
      (c: IHumanKeyedSupportContact): boolean => c.start <= a.time && b.time <= c.end,
    );
    if (held.length !== 2 || held.some((
      c: IHumanKeyedSupportContact,
    ): boolean =>
      !c.gripSocket || c.fixed === undefined || c.window.kind !== "grip",
    )) return [];
    const from: IAutoMovieResolvedBones = frames(resolve(a.posture).pose);
    const to: IAutoMovieResolvedBones = frames(resolve(b.posture).pose);
    function curvatureOf(bone: AutoMovieHumanoidBone): number {
      const index: number = AutoMovieCoreBoneIndex[bone];
      const angle: number = AutoMovieCoreQuaternion.angle(
        from[index]!.worldRotation,
        to[index]!.worldRotation,
      );
      return (1.5 * angle) ** 2 + 6 * angle;
    }
    // PBRT 20e41fd8, AnimatedTransform, and DLMF 3.3.E5. A link of length
    // r rotating uniformly by theta departs from its chord by at most
    // r theta^2 / 8. Use the sum to size the guide mesh, not as a proof
    // of the interpolated body's error under changing rotation axes.
    // Ease both sides of each pull key so the incoming trunk turn
    // does not carry through a slower reach. For cubic smoothstep,
    // |s'| <= 3/2 and |s''| <= 6, so the bound includes tangential
    // acceleration r theta |s''| and radial acceleration r (theta s')^2.
    const curvature: number = Math.max(...held.map((
      c: IHumanKeyedSupportContact,
    ): number => {
      const side: AutoMovieHumanSide = c.window.part === "leftHand" ? "left" : "right";
      return body.measure.upperArm * curvatureOf(`${side}UpperArm`) +
        body.measure.forearm * curvatureOf(`${side}LowerArm`) +
        AutoMovieCoreVector3.length(c.frame.point) * curvatureOf(`${side}Hand`);
    }));
    const count: number = Math.ceil(
      Math.sqrt(curvature / (8 * AutoMovieCoreFilmTolerance.SITE)),
    );
    if (count <= 1) return [];
    const goals: IGoal[] = held.map((
      contact: IHumanKeyedSupportContact,
    ): IGoal =>
      ({ contact, frame: contact.fixed! }),
    );
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = goals.map(
      ({ contact, frame }: IGoal): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
        ({ bone: contact.frame.bone, point: contact.frame.point, goal: ZERO, frame }),
    );
    const mix: ReturnType<typeof prepareMixHumanPosture> = prepareMixHumanPosture(
      a.posture,
      b.posture,
    );
    const guides: IKey[] = [];
    for (let j: number = 1; j < count; ++j) {
      const share: number = j / count;
      const time: number = a.time + (b.time - a.time) * share;
      const seed: IAutoMovieMotionHumanPosture = register(
        mix(ease(share)),
        goals,
      );
      const result: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
        posture: seed,
        targets,
      });
      if (!result.feasible) continue;
      const posture: IAutoMovieMotionHumanPosture = result.posture;
      guides.push({
        time,
        type: "pass",
        posture,
        root: turnHumanPosture(posture),
      });
    }
    return guides;
  };
}
