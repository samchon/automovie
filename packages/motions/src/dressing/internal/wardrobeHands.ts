import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmTargetFromWrist } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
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
   * Rigid grip and stationary facing of a bone at an admitted posture.
   */
  export function bone(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    name: AutoMovieHumanoidBone,
  ): IAutoMovieRigidTransform {
    const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([name]);
    const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture(
        body,
        posture,
        undefined,
        {},
        undefined,
        requested,
      );
    return AutoMovieEngineRigidTransform.bone(
      poseBones(body, resolution.pose, undefined, requested).get(name)!,
    );
  }

  /*
   * The grip frame sampled in the display's actual hand rotation.
   */
  export function grip(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieRigidTransform {
    const selected: ReadonlySet<AutoMovieHumanoidBone> = new Set(
      HumanHand.frameBones(body, side, "grip"),
    );
    const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture(
        body,
        posture,
        undefined,
        {},
        undefined,
        selected,
      );
    const posed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolution.pose,
      undefined,
      selected,
    );
    return {
      position: HumanHand.frame(body, posed, side, "grip").point,
      rotation: posed.get(side === "left" ? "leftHand" : "rightHand")!
        .worldRotation,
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
  ): (fraction: number) => IAutoMovieRigidTransform {
    const position: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(from.position, to.position);
    const rotation: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
      AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
    return (fraction: number): IAutoMovieRigidTransform => {
      const u: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(fraction);
      return { position: position(u), rotation: rotation(u) };
    };
  }

  /*
   * Assign a grip target to one arm while preserving every other part of the
   * posture. A channel demand that leaves the arm out (`trajectoryArmGoal`'s, while
   * the arm is on its planned trajectory) takes the posture as it is, with no elbow
   * search for a goal no reader takes.
   */
  export function arm(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    target: IAutoMovieRigidTransform,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
  ): IAutoMovieMotionHumanPosture {
    if (channels !== undefined && !channels.includes(`${side}Arm`))
      return posture;
    const site: IAutoMovieVector3 = HumanHand.offset(body, side, "grip").point;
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
    return gripGoal(posture, side, point, target.rotation, bend, site);
  }

  /*
   * Prepare elbow hints over a bound path, keeping the exact grip geometry.
   */
  export function prepareArm(
    body: IAutoMovieMotionHumanBody,
    base: (seconds: number) => IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    path: (seconds: number) => IAutoMovieRigidTransform,
    duration: number,
    knots: readonly number[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieMotionHumanPosture {
    const site: IAutoMovieVector3 = HumanHand.offset(body, side, "grip").point;
    function wrist(target: IAutoMovieRigidTransform): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        target.position,
        AutoMovieEngineQuaternion.rotateVector(target.rotation, site),
      );
    }
    const elbow: (seconds: number) => IAutoMovieVector3 = prepareHumanElbowPath(
      duration,
      knots,
      (
        seconds: number,
      ): Parameters<typeof AutoMovieMotionHumanBend.solve>[0] => {
        const target: IAutoMovieRigidTransform = path(seconds);
        return {
          body,
          posture: base(seconds),
          side,
          point: wrist(target),
          rotation: target.rotation,
          fallback: "hang",
        };
      },
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const target: IAutoMovieRigidTransform = path(seconds);
      return gripGoal(
        posture,
        side,
        wrist(target),
        target.rotation,
        elbow(seconds),
        site,
      );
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
   * Roll a rounded grip around the actual hand contact while the model aligns.
   */
  export function roll(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    desired: IAutoMovieRigidTransform,
    fraction: number,
    displayed?: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    if (fraction <= 0) return STILL;
    const turn: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineRigidTransform.relative(
      displayed ?? grip(body, posture, side),
      desired,
    ).rotation;
    return {
      ...STILL,
      rotation: AutoMovieEngineQuaternion.slerp(
        STILL.rotation,
        turn,
        AutoMovieEngineMotionSampling.minimumJerkShare(fraction),
      ),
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
      from,
      to,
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
   * Prove the posed hand reached its geometric goal before publishing custody.
   */
  export function verify(
    context: Pick<IAutoMovieMotionHumanActionContext, "body">,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    expected: IAutoMovieRigidTransform,
    tolerance: number,
  ): void {
    const shown: IAutoMovieRigidTransform = grip(context.body, posture, side);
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
    const positions: readonly IAutoMovieVector3[] = a === b ? [a] : [a, b];
    let best: number = Infinity;
    let answer: IAutoMovieRigidTransform["rotation"] = rotations[0]!;
    for (const rotation of rotations) {
      const miss: number = Math.max(
        ...positions.map((position: IAutoMovieVector3): number => {
          const shown: IAutoMovieRigidTransform = grip(
            body,
            arm(body, entry.posture, side, { position, rotation }),
            side,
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
 * Merge a grip's exact wrist and prepared bend into a posture.
 */
function gripGoal(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  bend: IAutoMovieVector3,
  site: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    limbs: {
      ...posture.limbs,
      [`${side}Arm`]: humanArmTargetFromWrist(
        { point, rotation },
        bend,
        site,
      ),
    },
  };
}
