import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { HumanSurfaceBoardContact } from "./HumanSurfaceBoardContact";
import type { HumanSurfaceBoardData } from "./HumanSurfaceBoardData";

/*
 * The posture of a staged surfboard phrase (`prepareSurfboardPhrase`) at a
 * second: the mount from the water entry onto the prone deck, the paddle
 * outside the rails, the palms' brace and press, the pelvis tucked under the
 * braced chest, and the stand into the side stance on the feet, each carried by
 * the board's frame. Read from the phrase's body, board, phase ratios, entry
 * and prone references.
 * Parameter scope: What the phrase stages its posture from.
 * Returns: The posture at a second.
 */
export function prepareSurfboardPosture(
  scope: prepareSurfboardPosture.IScope,
): (t: number) => IAutoMovieMotionHumanPosture {
  const {
    body,
    board,
    end,
    at,
    phases,
    lead,
    firstFoot,
    start,
    pronePose,
    proneBones,
    proneHeight,
    inverseProne,
    entryHip,
    entryJoints,
    hips,
    leg,
    prone,
    front,
    rear,
    stanceMid,
    leftPalm,
    rightPalm,
  }: prepareSurfboardPosture.IScope = scope;
  // The eases of the phrase's phase ratios.
  const mounting: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(0, phases.mount);
  const bracing: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.paddleEnd, phases.palms);
  const pressing: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.palms, phases.release);
  const standing: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.release, phases.settle);
  const pitching: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.release, phases.feet);
  const balancing: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.palms, firstFoot);
  const paddling: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(phases.mount, phases.palms);
  const starting: (ratio: number) => number =
    HumanSurfaceBoardContact.prepareEase(
      phases.mount,
      (phases.mount + phases.palms) / 2,
    );
  // Each joint the mount blends, from the entry's angles to the prone ones.
  const mounted: IMount[] = entryJoints.map(
    (bone: AutoMovieHumanoidBone): IMount => ({
      bone,
      from: start.joints[bone] ?? [0, 0, 0],
      to: pronePose.joints[bone] ?? [0, 0, 0],
    }),
  );
  const stanceSide: number = lead === "left" ? -1 : 1;
  const stanceTurn: number = stanceSide * STANCE_TURN;
  const stroke: number = phases.palms - phases.mount;
  const palmsOn: number = phases.palms * end;
  const palmsOff: number = phases.release * end;
  function prepareSide(
    side: AutoMovieHumanSide,
    palm: IAutoMovieVector3,
  ): ISide {
    const left: boolean = side === "left";
    const acquired: number = side === lead ? firstFoot : phases.feet;
    const ankle: IAutoMovieResolvedBone =
      proneBones[
        left
          ? AutoMovieEngineBoneIndex.leftFoot
          : AutoMovieEngineBoneIndex.rightFoot
      ]!;
    const heading: number =
      180 + stanceSide * (side === lead ? LEAD_FOOT_TURN : TRAIL_FOOT_TURN);
    return {
      side,
      limb: left ? "leftLeg" : "rightLeg",
      arm: left ? "leftArm" : "rightArm",
      site: side === lead ? front : rear,
      acquired,
      raising: HumanSurfaceBoardContact.prepareEase(phases.palms, acquired),
      settledTurn: HumanFootRotation(heading, 0),
      ankle,
      sole: prepareHumanFootPoint(
        body,
        side,
        "sole",
      )()({
        ankle: ankle.worldPosition,
        rotation: ankle.worldRotation,
      }),
      toGoal: HumanSurfaceBoardContact.prepareAnkle(body, side),
      lowerLeg:
        proneBones[
          left
            ? AutoMovieEngineBoneIndex.leftLowerLeg
            : AutoMovieEngineBoneIndex.rightLowerLeg
        ]!.worldPosition,
      proneWrist:
        proneBones[
          left
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!,
      lowerArm:
        proneBones[
          left
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition,
      palm,
      outward: left ? -1 : 1,
      cadence: left ? 0 : Math.PI,
      reach: HumanHand.prepareReach(body, side, "palm", "flat"),
      contact: HumanHand.prepareOffset(body, side, "palm", "flat")().point,
    };
  }
  const sides: ISide[] = [
    prepareSide("left", leftPalm),
    prepareSide("right", rightPalm),
  ];
  const centred: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
    AutoMovieEngineVector3.prepareLerp(prone, stanceMid);
  const legsOf: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);
  return (t: number): IAutoMovieMotionHumanPosture => {
    const ratio: number = Math.max(0, Math.min(1, t / end));
    if (ratio === 0) return start;
    const frame: IAutoMovieRigidTransform = at(ratio);
    function world(point: IAutoMovieVector3): IAutoMovieVector3 {
      return HumanSurfaceBoardContact.world(frame, point);
    }
    const mount: number = mounting(ratio);
    const brace: number = bracing(ratio);
    const press: number = pressing(ratio);
    const standUp: number = standing(ratio);
    const pitchUp: number = pitching(ratio);
    const frontFacing: number =
      HumanSurfaceBoardContact.heading(frame.rotation) + 180;
    const yaw: number =
      start.yaw + mount * wrap(frontFacing - start.yaw) + standUp * stanceTurn;
    // Turn the pelvis under the braced chest so the lead knee can fold
    // without driving the sole through the deck. Unfold both after release.
    const tuck: number = press * (1 - pitchUp);
    const pitch: number =
      start.pitch +
      (pronePose.pitch - start.pitch) * mount -
      PRESS_PITCH * press -
      PRESS_PITCH * pitchUp -
      TUCK_PITCH * tuck;
    const torso: TorsoAngles = { yaw, pitch, roll: 0 };
    const bodyRotation: IAutoMovieQuaternion = humanPostureHeading(torso);
    // Keep the shoulders in reach while the palms bear. Centre between the
    // new foot targets before rising over both soles.
    const balance: number = balancing(ratio);
    const supportCentre: IAutoMovieVector3 = centred(balance);
    const bodyHeight: number =
      proneHeight +
      (BRACE_RISE * brace +
        PRESS_RISE * press +
        TUCK_RISE * tuck +
        STAND_RISE * standUp) *
        leg;
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      entryHip,
      world({ ...supportCentre, y: supportCentre.y + bodyHeight }),
    )(mount);
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hip,
      AutoMovieEngineQuaternion.rotateVector(bodyRotation, hips),
    );
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      bodyRotation,
      inverseProne,
    );
    function fromProne(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        root,
        AutoMovieEngineQuaternion.rotateVector(carry, point),
      );
    }
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, from, to } of mounted) {
      joints[bone] = [
        from[0] + mount * (to[0] - from[0]),
        from[1] + mount * (to[1] - from[1]),
        from[2] + mount * (to[2] - from[2]),
      ];
    }
    // Bend the trunk toward the boardside grip while freeing the hips to
    // swing the lead leg under the body.
    const spine: readonly [number, number, number] = joints.spine ?? [0, 0, 0];
    joints.spine = [spine[0] + TUCK_SPINE * tuck, spine[1], spine[2]];
    const rest: IAutoMovieMotionHumanPosture = {
      root,
      ...torso,
      joints,
      limbs: {},
    };
    // Each side's goal and how far its foot is through the swing to the deck.
    const goals: (Omit<IAutoMovieHumanLimbGoal, "bend"> | undefined)[] = [];
    const swing: number[] = [];
    for (const [index, side] of sides.entries()) {
      const raise: number = side.raising(ratio);
      swing[index] = raise;
      if (raise === 0) continue;
      const settledRotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(frame.rotation, side.settledTurn);
      const free: IAutoMovieVector3 = fromProne(side.sole);
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        free,
        world(side.site),
      )(raise);
      goals[index] = side.toGoal(
        reach,
        AutoMovieEngineQuaternion.prepareSlerp(
          AutoMovieEngineQuaternion.multiply(carry, side.ankle.worldRotation),
          settledRotation,
        )(raise),
        ratio >= side.acquired,
      );
    }
    const ankles: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: goals[0]?.point ?? hip,
      right: goals[1]?.point ?? hip,
    };
    const legs: IAutoMovieMotionHumanPosture["limbs"] = legsOf(yaw)(
      root,
      ankles,
    );
    for (const [index, side] of sides.entries()) {
      const goal: Omit<IAutoMovieHumanLimbGoal, "bend"> | undefined =
        goals[index];
      if (goal !== undefined)
        rest.limbs[side.limb] = {
          ...goal,
          bend: AutoMovieEngineVector3.prepareLerp(
            fromProne(side.lowerLeg),
            legs[side.limb]!.bend,
          )(swing[index]!),
        };

      // A paddle lies outside the rail in the water. Palms then transfer
      // onto material sites and recover away from them after their release.
      if (ratio <= phases.mount) continue;
      const palm: IAutoMovieVector3 = side.palm;
      const phase: number =
        2 * Math.PI * ((ratio - phases.mount) / stroke) + side.cadence;
      const paddle: number = Math.sin(Math.PI * paddling(ratio));
      const lift: number = standUp;
      const p: IAutoMovieVector3 = world({
        x:
          palm.x +
          side.outward *
            (paddle * board.width * PADDLE_REACH +
              lift * body.measure.upperArm * RECOVER_SPREAD),
        y:
          palm.y +
          PADDLE_DIP * paddle * Math.cos(phase) +
          lift * RECOVER_RISE * leg,
        z:
          palm.z +
          PADDLE_STROKE * leg * paddle * Math.sin(phase) +
          RECOVER_FORWARD * lift * leg,
      });
      const palmNormal: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: -1,
          z: 0,
        });
      const palmForward: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 0,
          z: -1,
        });
      const wrist: ReturnType<ISide["reach"]> = side.reach({
        point: p,
        normal: palmNormal,
        forward: palmForward,
      });
      const paddleStart: number = starting(ratio);
      rest.limbs[side.arm] = {
        point: AutoMovieEngineVector3.prepareLerp(
          fromProne(side.proneWrist.worldPosition),
          wrist.point,
        )(paddleStart),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          AutoMovieEngineQuaternion.multiply(
            carry,
            side.proneWrist.worldRotation,
          ),
          wrist.rotation,
        )(paddleStart),
        bend: AutoMovieEngineVector3.prepareLerp(
          fromProne(side.lowerArm),
          world({
            ...palm,
            x: palm.x + side.outward * body.measure.upperArm,
            y: palm.y + body.measure.upperArm,
            z: palm.z + body.measure.upperArm,
          }),
        )(paddleStart),
        contact: side.contact,
        planted: palmsOn <= t && t < palmsOff,
      };
    }
    return rest;
  };
}

/*
 * One joint the mount blends: its bone and its angles at the entry and prone.
 */
interface IMount {
  bone: AutoMovieHumanoidBone;
  from: readonly [number, number, number];
  to: readonly [number, number, number];
}

/*
 * One side of the surfboard posture: its limbs, the deck site and ratio its foot
 * takes, the prone references of its foot, leg and arm, and its palm.
 */
interface ISide {
  side: AutoMovieHumanSide;
  limb: AutoMovieHumanLimb;
  arm: AutoMovieHumanLimb;
  site: IAutoMovieVector3;
  acquired: number;
  raising: (ratio: number) => number;
  settledTurn: IAutoMovieQuaternion;
  ankle: IAutoMovieResolvedBone;
  sole: IAutoMovieVector3;
  toGoal: ReturnType<typeof HumanSurfaceBoardContact.prepareAnkle>;
  lowerLeg: IAutoMovieVector3;
  proneWrist: IAutoMovieResolvedBone;
  lowerArm: IAutoMovieVector3;
  palm: IAutoMovieVector3;
  outward: 1 | -1;
  cadence: number;
  reach: ReturnType<typeof HumanHand.prepareReach>;
  contact: IAutoMovieVector3;
}

/*
 * What the posture of a staged surfboard phrase reads.
 */
export namespace prepareSurfboardPosture {
  /*
   * What a surfboard phrase stages its posture from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The board's deck.
     */
    board: HumanSurfaceBoardContact.IDeck;

    /*
     * The phrase's end, seconds from its start.
     */
    end: number;

    /*
     * The board's frame at a ratio of the phrase.
     * Parameter ratio: The ratio.
     * Returns: The frame.
     */
    at: (ratio: number) => IAutoMovieRigidTransform;

    /*
     * The phase shares (`HumanSurfaceBoardData.SURFBOARD`).
     */
    phases: typeof HumanSurfaceBoardData.SURFBOARD;

    /*
     * The lead foot.
     */
    lead: AutoMovieHumanSide;

    /*
     * The share the first foot takes the deck at.
     */
    firstFoot: number;

    /*
     * The entry posture.
     */
    start: IAutoMovieMotionHumanPosture;

    /*
     * The prone paddling posture.
     */
    pronePose: IAutoMovieMotionHumanPosture;

    /*
     * The prone posture's bones.
     */
    proneBones: IAutoMovieResolvedBones;

    /*
     * The prone hips' height over the sternum, metres.
     */
    proneHeight: number;

    /*
     * The inverse of the prone heading.
     */
    inverseProne: IAutoMovieQuaternion;

    /*
     * The entry hips, world metres.
     */
    entryHip: IAutoMovieVector3;

    /*
     * The joints the mount blends.
     */
    entryJoints: readonly AutoMovieHumanoidBone[];

    /*
     * The rest hips' offset from the root.
     */
    hips: IAutoMovieVector3;

    /*
     * The leg's length, metres.
     */
    leg: number;

    /*
     * The prone site on the deck.
     */
    prone: IAutoMovieVector3;

    /*
     * The front stance site on the deck.
     */
    front: IAutoMovieVector3;

    /*
     * The rear stance site on the deck.
     */
    rear: IAutoMovieVector3;

    /*
     * The middle of the stance sites.
     */
    stanceMid: IAutoMovieVector3;

    /*
     * The left palm's site on the deck.
     */
    leftPalm: IAutoMovieVector3;

    /*
     * The right palm's site on the deck.
     */
    rightPalm: IAutoMovieVector3;
  }
}
/*
 * The alternatives of `TorsoAngles2`'s site.
 */
type TorsoAngles2 = "yaw" | "pitch" | "roll";

/*
 * The whole-body heading, pitch and roll of a staged surf posture, degrees.
 */
type TorsoAngles = Pick<IAutoMovieMotionHumanPosture, TorsoAngles2>;

// The staging coefficients below are provisional. The cited study orders
// the palm and foot supports but measures no posture angles or heights, so
// each value is an authored staging choice that the board-sport test
// bounds through its support and clearance checks, not a measurement.

/*
 * Turn of the standing body from the nose into the side stance, degrees
 * (provisional).
 */
const STANCE_TURN: number = 52;

/*
 * Trunk pitch removed as the palms press, and again as the feet take the deck,
 * degrees (provisional).
 */
const PRESS_PITCH: number = 38;

/*
 * Further pitch removed while the pelvis tucks under the braced chest, degrees
 * (provisional).
 */
const TUCK_PITCH: number = 48;

/*
 * Spine flexion added at the full tuck, degrees (provisional).
 */
const TUCK_SPINE: number = 75;

/*
 * Hip rise over the prone height at the full brace, in leg lengths
 * (provisional).
 */
const BRACE_RISE: number = 0.07;

/*
 * Hip rise at the full palm press, in leg lengths (provisional).
 */
const PRESS_RISE: number = 0.16;

/*
 * Hip rise at the full tuck, in leg lengths (provisional).
 */
const TUCK_RISE: number = 0.08;

/*
 * Hip rise when standing on the deck, in leg lengths (provisional).
 */
const STAND_RISE: number = 0.45;

/*
 * Lead foot turn from board-backward toward the stance side, degrees
 * (provisional).
 */
const LEAD_FOOT_TURN: number = 25;

/*
 * Trail foot turn from board-backward toward the stance side, degrees
 * (provisional).
 */
const TRAIL_FOOT_TURN: number = 45;

/*
 * Outward paddle reach, as a share of the board's width (provisional).
 */
const PADDLE_REACH: number = 0.45;

/*
 * Vertical paddle dip around the palm site, metres (provisional).
 */
const PADDLE_DIP: number = 0.06;

/*
 * Fore-aft paddle stroke around the palm site, in leg lengths (provisional).
 */
const PADDLE_STROKE: number = 0.23;

/*
 * Outward hand spread after release, in upper-arm lengths (provisional).
 */
const RECOVER_SPREAD: number = 0.7;

/*
 * Hand rise after release, in leg lengths (provisional).
 */
const RECOVER_RISE: number = 0.55;

/*
 * Forward hand travel after release, in leg lengths (provisional).
 */
const RECOVER_FORWARD: number = 0.25;

/*
 * Express one angular displacement on the closest arc.
 */
function wrap(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}
