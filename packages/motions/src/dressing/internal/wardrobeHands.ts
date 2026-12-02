import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmTargetFromWrist } from "../../compose/internal/humanArmTargetFromWrist";
import { motionHumanTiming } from "../../compose/internal/motionHumanTiming";
import { prepareHumanElbowPath } from "../../compose/internal/prepareHumanElbowPath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * World hand placements shared by wearable prop actions.
 */
export namespace wardrobeHands {
  /*
   * Admit a hand that is free to work the closure.
   */
  export function closureHand(
    side: AutoMovieHumanSide,
    held: string | undefined,
  ): void {
    if (held !== undefined)
      throw refusal("side", side, "free the hand that works the zip");
  }

  /*
   * Admit a supported jacket close enough to the wearer's own collar.
   */
  export function sleeveMount(subject: string, distance: number): void {
    if (distance > 0.12)
      throw refusal(
        "prop",
        subject,
        "the jacket must be seated on the performer before threading this sleeve",
      );
  }
  /*
   * What every wardrobe mode names: the staged wearable prop.
   */
  export interface IPropParams {
    /*
     * The wearable prop's scene id.
     */
    prop: string;
  }

  /*
   * The posed grip may miss its authored contact by at most one centimetre.
   */
  export const MISS: number = 0.01;

  /*
   * Prepare the rigid grip and stationary facing of a bone at an admitted
   * posture.
   * Parameter body: The body.
   * Parameter name: The bone.
   * Returns: The bone's frame at a posture.
   */
  export function prepareBone(
    body: IAutoMovieMotionHumanBody,
    name: AutoMovieHumanoidBone,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const requested: readonly AutoMovieHumanoidBone[] = [name];
    const index: number = AutoMovieEngineBoneIndex[name];
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
      const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveHumanPosture(body, posture, { requested });
      return AutoMovieEngineRigidTransform.bone(
        poseBones(body, resolution.pose, requested)[index]!,
      );
    };
  }

  /*
   * Prepare the grip frame sampled in the display's actual hand rotation.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The grip frame at a posture.
   */
  export function prepareGrip(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
    const selected: readonly AutoMovieHumanoidBone[] = [
      ...HumanHand.frameBones(body, side, "grip"),
    ];
    const hand: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand;
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
      const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveHumanPosture(body, posture, { requested: selected });
      const posed: IAutoMovieResolvedBones = poseBones(
        body,
        resolution.pose,
        selected,
      );
      return {
        position: HumanHand.frame(body, posed, side, "grip").point,
        rotation: posed[hand]!.worldRotation,
      };
    };
  }

  /*
   * Local affordance lookup with one actionable refusal for absent or
   * incompatible sockets.
   */
  export function site(
    prop: IAutoMovieMotionHumanPropReader["prop"],
    id: string,
    kind?: IAutoMovieAffordance["kind"],
  ): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined = prop.affordances?.find(
      (point: IAutoMovieAffordance): boolean =>
        point.id === id && (kind === undefined || point.kind === kind),
    );
    if (found === undefined)
      throw refusal(
        "opening",
        id,
        "the wearable does not declare a compatible contact",
      );
    return found;
  }

  /*
   * World or local rigid transform of a declared native model contact.
   */
  export function frame(
    contact: IAutoMovieAffordance,
  ): IAutoMovieRigidTransform {
    return {
      position: contact.frame.translation,
      rotation: contact.frame.rotation,
    };
  }

  /*
   * A true aperture's middle rather than its lower-edge origin.
   */
  export function middle(
    aperture: IAutoMovieAffordance,
  ): IAutoMovieRigidTransform {
    const f: IAutoMovieRigidTransform = frame(aperture);
    if (
      aperture.height === undefined ||
      aperture.width === undefined ||
      aperture.height <= 0 ||
      aperture.width <= 0
    )
      throw refusal(
        "opening",
        aperture.id,
        "the slot supplies no positive opening dimensions",
      );
    return AutoMovieEngineRigidTransform.compose(f, {
      position: { x: 0, y: aperture.height / 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
  }

  /*
   * Bind two admitted grip keys, following Godot Curve3D's separation of
   * prepared position and orientation data from sampling. Both reads use
   * the same clamped minimum-jerk progress.
   */
  export function preparePath(
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ): (ratio: number) => IAutoMovieRigidTransform {
    const position: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(from.position, to.position);
    const rotation: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
      AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
    return (ratio: number): IAutoMovieRigidTransform => {
      const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(ratio);
      return { position: position(u), rotation: rotation(u) };
    };
  }

  /*
   * Prepare the assignment of a grip target to one arm while preserving every
   * other part of the posture. A channel demand that leaves the arm out
   * (`trajectoryArmGoal`'s, while the arm is on its planned trajectory) takes
   * the posture as it is, with no elbow search for a goal no reader takes.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Returns: The posture with the grip target on the arm, for a posture, a
   * target and the channels demanded.
   */
  export function prepareArmGrip(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    target: IAutoMovieRigidTransform,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanPosture {
    const limb: "leftArm" | "rightArm" =
      side === "left" ? "leftArm" : "rightArm";
    const site: IAutoMovieVector3 = HumanHand.offset(body, side, "grip").point;
    const goal: ReturnType<typeof prepareGripGoal> = prepareGripGoal(
      side,
      site,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      target: IAutoMovieRigidTransform,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture => {
      if (channels !== undefined && !channels.includes(limb)) return posture;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target.position,
        AutoMovieEngineQuaternion.rotateVector(target.rotation, site),
      );
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve({
        body,
        posture,
        side,
        point,
        rotation: target.rotation,
        fallback: "hang",
      });
      return goal(posture, point, target.rotation, bend);
    };
  }

  /*
   * Prepare elbow hints over a bound path, keeping the exact grip geometry.
   */
  export function prepareArm(
    body: IAutoMovieMotionHumanBody,
    base: (t: number) => IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    path: (t: number) => IAutoMovieRigidTransform,
    duration: number,
    knots: readonly number[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture {
    const site: IAutoMovieVector3 = HumanHand.offset(body, side, "grip").point;
    const goal: ReturnType<typeof prepareGripGoal> = prepareGripGoal(
      side,
      site,
    );
    function wrist(target: IAutoMovieRigidTransform): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        target.position,
        AutoMovieEngineQuaternion.rotateVector(target.rotation, site),
      );
    }
    const elbow: (t: number) => IAutoMovieVector3 = prepareHumanElbowPath(
      duration,
      knots,
      (t: number): Parameters<typeof AutoMovieMotionHumanBend.solve>[0] => {
        const target: IAutoMovieRigidTransform = path(t);
        return {
          body,
          posture: base(t),
          side,
          point: wrist(target),
          rotation: target.rotation,
          fallback: "hang",
        };
      },
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const target: IAutoMovieRigidTransform = path(t);
      return goal(posture, wrist(target), target.rotation, elbow(t));
    };
  }

  /*
   * A local translation without a change to the unit quaternion.
   */
  export function displaced(
    from: IAutoMovieRigidTransform,
    delta: IAutoMovieVector3,
  ): IAutoMovieRigidTransform {
    return {
      ...from,
      position: AutoMovieEngineVector3.add(from.position, delta),
    };
  }

  /*
   * Prepare the roll of a rounded grip around the actual hand contact while the
   * model aligns.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The roll for a posture, the desired grip, the roll's `ratio` and
   * the grip as displayed, if known.
   */
  export function prepareRoll(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    desired: IAutoMovieRigidTransform,
    ratio: number,
    displayed?: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform {
    const shown: ReturnType<typeof prepareGrip> = prepareGrip(body, side);
    return (
      posture: IAutoMovieMotionHumanPosture,
      desired: IAutoMovieRigidTransform,
      ratio: number,
      displayed?: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform => {
      if (ratio <= 0) return STILL;
      const turn: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineRigidTransform.relative(
          displayed ?? shown(posture),
          desired,
        ).rotation;
      return {
        ...STILL,
        rotation: AutoMovieEngineQuaternion.slerp(
          STILL.rotation,
          turn,
          AutoMovieEngineMotionSampling.minimumJerkShare(ratio),
        ),
      };
    };
  }

  /*
   * Construct a declared grip that takes custody at closure, or steadies the
   * receiver.
   */
  export function contact(
    prop: string,
    side: AutoMovieHumanSide,
    from: number,
    to: number,
    carries: boolean = true,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip",
      support: { kind: "prop", subject: prop, carries },
      start: from,
      end: to,
    };
  }

  /*
   * Reject incomplete authorship or a geometric fit that the wearer cannot
   * take.
   */
  export function refusal(
    axis: string,
    value: unknown,
    reason: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind:
        axis === "opening"
          ? "affordance"
          : axis === "reach"
            ? "reach"
            : axis === "base"
              ? "base"
              : "parameter",
      axis,
      value,
      feasible: null,
      reason,
      fix: "use a correctly sized stage wearable with reachable contacts for this body",
    });
  }

  /*
   * Prepare the proof that the posed hand reached its geometric goal before
   * publishing custody.
   * Parameter context: The context, read for its body.
   * Parameter side: The hand.
   * Parameter tolerance: The most the grip may miss, metres.
   * Returns: The proof for a posture and the expected grip.
   */
  export function prepareVerify(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    side: AutoMovieHumanSide,
    tolerance: number,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    expected: IAutoMovieRigidTransform,
  ) => void {
    const read: ReturnType<typeof prepareGrip> = prepareGrip(
      context.body,
      side,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      expected: IAutoMovieRigidTransform,
    ): void => {
      const shown: IAutoMovieRigidTransform = read(posture);
      const miss: number = AutoMovieEngineVector3.distance(
        shown.position,
        expected.position,
      );
      if (miss > tolerance)
        throw refusal(
          "reach",
          miss,
          "the posed grip misses the requested wearable contact",
        );
    };
  }

  /*
   * A free-space transfer time, preserving a readable short phase on screen.
   */
  export function duration(
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
  ): number {
    return Math.max(
      0.23,
      motionHumanTiming(
        AutoMovieEngineVector3.distance(a.position, b.position),
        {
          solid: false,
        },
      ),
    );
  }

  /*
   * Choose a hand roll that reaches both endpoints of a fully defined path.
   */
  export function fittedGrip(
    context: IAutoMovieMotionHumanActionContext<IPropParams>,
    side: AutoMovieHumanSide,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    rotations: readonly IAutoMovieRigidTransform["rotation"][],
    reason: string,
  ): IAutoMovieRigidTransform["rotation"] {
    const { body, entry }: typeof context = context;
    const place: ReturnType<typeof prepareArmGrip> = prepareArmGrip(
      body,
      side,
    );
    const read: ReturnType<typeof prepareGrip> = prepareGrip(body, side);
    const positions: readonly IAutoMovieVector3[] = a === b ? [a] : [a, b];
    let best: number = Infinity;
    let answer: IAutoMovieRigidTransform["rotation"] = rotations[0]!;
    for (const rotation of rotations) {
      const miss: number = Math.max(
        ...positions.map((position: IAutoMovieVector3): number => {
          const shown: IAutoMovieRigidTransform = read(
            place(entry.posture, { position, rotation }),
          );
          return AutoMovieEngineVector3.distance(shown.position, position);
        }),
      );
      if (miss < best) {
        best = miss;
        answer = rotation;
      }
      if (best < MISS / 2) break;
    }
    if (best > MISS) throw refusal("reach", best, reason);
    return answer;
  }
}

/*
 * Zero displacement before a rounded grip starts to roll.
 */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * Prepare the merge of a grip's exact wrist and prepared bend into a posture.
 */
function prepareGripGoal(
  side: AutoMovieHumanSide,
  site: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  bend: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    rotation: IAutoMovieRigidTransform["rotation"],
    bend: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    const goal: ReturnType<typeof humanArmTargetFromWrist> =
      humanArmTargetFromWrist({ point, rotation }, bend, site);
    return {
      ...posture,
      limbs: {
        ...posture.limbs,
        ...(side === "left" ? { leftArm: goal } : { rightArm: goal }),
      },
    };
  };
}
