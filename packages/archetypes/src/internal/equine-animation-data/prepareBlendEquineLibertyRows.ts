import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseFolded } from "../equine-body-placement/IEquineBodyPoseFolded";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePlaced } from "../equine-body-placement/IEquineBodyPosePlaced";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { foldedEquineStanceSupport } from "../equine-footing/foldedEquineStanceSupport";
import { placedEquineStanceSupport } from "../equine-footing/placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "../equine-footing/prepareArcEquineStanceSupport";
import type { EquineLibertyConstantsTrunk } from "./EquineLibertyConstantsTrunk";

/**
 * The pose at a share between the start and the target: the trunk turned and
 * moved by the share, each placed hoof on a lifted path with its fold and
 * direction blended, folded limbs tucked by twice the share.
 */
export function prepareBlendEquineLibertyRows<
  Id extends string,
  D extends string,
>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  trunk: EquineLibertyConstantsTrunk,
  target: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPoseLimb>
  >,
  tail: number,
): (share: number) => IEquineBodyPoseGoal {
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const feet: Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPoseLimb> =
    placedEquineStanceSupport(start.anchors);
  function prepareLimb(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): (share: number, stepped: number) => EquineBodyPoseLimb {
    const goal: EquineBodyPoseLimb = target[limb];
    if (goal.kind === "folded")
      return (share: number): IEquineBodyPoseFolded =>
        foldedEquineStanceSupport(goal.chain, goal.turns, eased(Math.max(0, Math.min(1, 2 * share))));
    if (AutoMovieEngineVector3.distance(goal.anchor, start.anchors[limb]) === 0)
      return (): EquineBodyPoseLimb => feet[limb];
    const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      body.chains[limb][4]!,
      body.chains[limb][3]!,
    );
    const arc: (share: number) => IAutoMovieVector3 =
      prepareArcEquineStanceSupport(start.anchors[limb], goal.anchor, 0.05);
    const turn: (share: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        { x: 0, y: 0, z: 0, w: 1 },
        AutoMovieEngineMath.rotationBetween(flat, goal.direction ?? flat),
      );
    return (_share: number, stepped: number): IEquineBodyPosePlaced => ({
      kind: "placed",
      anchor: arc(stepped),
      fold: goal.fold * stepped,
      direction: AutoMovieEngineQuaternion.rotateVector(turn(stepped), flat),
    });
  }
  const leftFore: ReturnType<typeof prepareLimb> = prepareLimb("leftFore");
  const rightFore: ReturnType<typeof prepareLimb> = prepareLimb("rightFore");
  const leftHind: ReturnType<typeof prepareLimb> = prepareLimb("leftHind");
  const rightHind: ReturnType<typeof prepareLimb> = prepareLimb("rightHind");
  return (share: number): IEquineBodyPoseGoal => {
    const s: number = eased(Math.max(0, Math.min(1, share)));
    const limbs: IEquineBodyPoseGoal["limbs"] = {
      leftFore: leftFore(share, s),
      rightFore: rightFore(share, s),
      leftHind: leftHind(share, s),
      rightHind: rightHind(share, s),
    };
    return { trunk: trunk(s), limbs, tail: tail * s };
  };
}
