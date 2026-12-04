import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../../posture/internal/HumanHand";
import { HumanHandShape } from "../../../posture/internal/HumanHandShape";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareBlendHumanJointBetween } from "../../../posture/internal/prepareBlendHumanJointBetween";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { prepareHumanFrameLocal } from "../../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanShapeBlend } from "../../../posture/internal/prepareHumanShapeBlend";
import { prepareCrawlPalms } from "./prepareCrawlPalms";

/*
 * The pieces the crawls on the hands share: where a wrist stands over its flat
 * palm, the palms laid on their floor points, a body tilted forward by a pitch
 * with its pelvis turned about the spine's axis, the root that puts the hip
 * joints' middle at a place, the arms carried in joint space, the hips over two
 * knees, and the search for the pitch that brings the shoulders to their place;
 * the feet are `crawlFeet`'s.
 */
export namespace crawlFrame {
  /*
   * The chest's share of the turn that levels the shoulders over a hiked
   * pelvis; the lumbar spine takes the rest (as
   * `AutoMovieMotionHumanTrunk.CHEST`).
   */
  export const CHEST: number = 0.6;

  /*
   * The most a crawl's trunk is pitched in a search, degrees: past horizontal,
   * beyond any body on its hands.
   */
  export const PITCH: number = 120;

  /*
   * The halvings of a pitch search: `PITCH` to under a ten-thousandth of a
   * degree.
   */
  export const HALVINGS: number = 24;

  /*
   * The trunk's pitch at which a reading of the body stops holding, sought
   * between upright and `PITCH`.
   * Parameter short: Whether the shoulders still fall short of their place at a
   * pitch, degrees; true at upright and false past the place.
   * Returns: The pitch, degrees.
   */
  export function pitched(short: (degrees: number) => boolean): number {
    let lo: number = 0;
    let hi: number = PITCH;
    for (let i: number = 0; i < HALVINGS; i++) {
      const mid: number = (lo + hi) / 2;
      if (short(mid)) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /*
   * Each wrist over its flat palm on the floor, in the floor frame of the
   * heading from the palm.
   * Parameter body: The body.
   * Parameter standing: The standing posture the crawl starts from.
   * Parameter forward: The heading's unit vector.
   * Returns: Each wrist from its palm, metres in the heading's frame.
   */
  export function wrists(
    body: IAutoMovieMotionHumanBody,
    standing: IAutoMovieMotionHumanPosture,
    forward: IAutoMovieVector3,
  ): Record<AutoMovieHumanSide, IAutoMovieVector3> {
    const local = prepareHumanFrameLocal({
      origin: { x: 0, y: 0, z: 0 },
      yaw: standing.yaw,
    });
    function wrist(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return local(
        HumanHand.prepareReach(body, side, "palm", "flat")({
          point: { x: 0, y: 0, z: 0 },
          normal: AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize({ x: 0, y: 1, z: 0 }),
            -1,
          ),
          forward,
        }).point,
      );
    }
    return { left: wrist("left"), right: wrist("right") };
  }

  /*
   * Prepare the two flat-palm target frames for one crawl plan. Only their
   * floor points and the current trunk change; each arm's original default
   * elbow solve still runs on that posture and point.
   */
  export function prepareLaid(
    body: IAutoMovieMotionHumanBody,
    forward: IAutoMovieVector3,
  ): ReturnType<typeof prepareCrawlPalms> {
    return prepareCrawlPalms(body, forward, FLAT);
  }

  /*
   * Prepare the crawl's flat fingers without constructing palm goals. This
   * serves descent phases whose joint-space arm writer replaces both goals
   * immediately, while retaining the laid posture's finger fallback.
   * Returns: A reader of a new posture and joint map from the current kneeling
   * posture with its leg goals, with all other fields preserved.
   */
  export function prepareFlatHands(): (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: { ...posture.joints, ...FLAT.left, ...FLAT.right },
    });
  }

  /*
   * Prepare a posture with both arms written by their joints, carried in joint
   * space from held angles toward others by a ratio, each hand shaped flat with
   * them (`HumanHand.shape`), and the arms' goals removed. Body/angles remain
   * unchanged while the current trunk, finger fallbacks and ratio vary.
   * Parameter body: The body.
   * Parameter held: Each arm's angles at ratio 0.
   * Parameter toward: Each arm's angles at ratio 1.
   * Returns: A reader of the posture from a posture and a ratio in [0, 1].
   */
  export function prepareArmed(
    body: IAutoMovieMotionHumanBody,
    held: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>,
    toward: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    // Each arm's three joints with their fixed-endpoint readers, in the order
    // they are written.
    function arm(side: AutoMovieHumanSide): IArmJoint[] {
      return [
        {
          bone: `${side}UpperArm`,
          read: prepareBlendHumanJointBetween(
            body,
            `${side}UpperArm`,
          )(held[side].upper, toward[side].upper),
        },
        {
          bone: `${side}LowerArm`,
          read: prepareBlendHumanJointBetween(
            body,
            `${side}LowerArm`,
          )(held[side].lower, toward[side].lower),
        },
        {
          bone: `${side}Hand`,
          read: prepareBlendHumanJointBetween(
            body,
            `${side}Hand`,
          )(held[side].hand, toward[side].hand),
        },
      ];
    }
    const arms: Record<AutoMovieHumanSide, IArmJoint[]> = {
      left: arm("left"),
      right: arm("right"),
    };
    // Each hand's digits in the flat shape's order, with the held angles'
    // finger each takes at ratio 0, and, when every digit has one, the blend
    // to the flat shape, the same at every moment.
    function digitsOf(side: AutoMovieHumanSide): IDigits {
      const list: IDigit[] = (
        Object.keys(FLAT[side]) as AutoMovieHumanoidBone[]
      ).map(
        (bone: AutoMovieHumanoidBone): IDigit => ({
          bone,
          fixed: held[side].fingers?.[bone],
          to: FLAT[side][bone]!,
        }),
      );
      const fixed: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const digit of list)
        if (digit.fixed !== undefined) fixed[digit.bone] = digit.fixed;
      return {
        list,
        blend: list.every((digit: IDigit): boolean => digit.fixed !== undefined)
          ? prepareHumanShapeBlend(fixed, FLAT[side])
          : undefined,
      };
    }
    const digits: Record<AutoMovieHumanSide, IDigits> = {
      left: digitsOf("left"),
      right: digitsOf("right"),
    };
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture =>
      writeArms(posture, ratio, arms, digits);
  }

  /*
   * Prepare the body tilted forward by a pitch at a ratio of the way down, its
   * pelvis turned about the spine's axis and the spine and the chest turning it
   * back, the arms hanging as the body's relaxed arms (`stand.relaxed`).
   * Parameter body: The body.
   * Parameter yaw: The heading, degrees about +Y.
   * Returns: A reader of the posture at the origin, with no limb goal, from the
   * whole-body pitch and neck flexion in degrees, the ratio of the way down,
   * and the pelvis's hike in degrees, positive lifting the left hip.
   */
  export function preparePosed(
    body: IAutoMovieMotionHumanBody,
    yaw: number,
  ): (
    degrees: number,
    neck: number,
    ratio: number,
    hike: number,
  ) => IAutoMovieMotionHumanPosture {
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = body.relaxed;
    return (degrees, neck, ratio, hike): IAutoMovieMotionHumanPosture => ({
      root: { x: 0, y: 0, z: 0 },
      yaw,
      pitch: degrees * ratio,
      roll: 0,
      joints: {
        ...relaxed,
        neck: [neck * ratio, 0, 0],
        hips: [0, 0, hike],
        spine: [0, 0, -(1 - CHEST) * hike],
        chest: [0, 0, -CHEST * hike],
      },
      limbs: {},
    });
  }

  /*
   * Prepare the hips over two knees: each hip joint a thigh from its knee, at
   * its place along the heading from a level point, so their middle is the
   * pelvis's height and their difference its turn about the spine's axis.
   * Parameter thigh: The thigh's length, metres.
   * Parameter forward: The heading's unit vector.
   * Parameter ahead: How far each hip joint lies before the level point, metres
   * along the heading.
   * Parameter separation: The hip joints' distance, metres.
   * Returns: A reader of the hips' middle, world metres, and the pelvis's turn,
   * degrees, positive lifting the left hip, from the level point (the hips'
   * middle on the floor, world metres), each knee joint (world metres) and the
   * trunk's pitch, degrees.
   */
  export function prepareOver(
    thigh: number,
    forward: IAutoMovieVector3,
    ahead: Record<AutoMovieHumanSide, number>,
    separation: number,
  ): (
    level: IAutoMovieVector3,
    knees: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    pitch: number,
  ) => IOverResult {
    return (
      level: IAutoMovieVector3,
      knees: Record<AutoMovieHumanSide, IAutoMovieVector3>,
      pitch: number,
    ): IOverResult => {
      function height(side: AutoMovieHumanSide): number {
        const along: number =
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(knees[side], level),
            forward,
          ) - ahead[side];
        return (
          knees[side].y + Math.sqrt(Math.max(0, thigh * thigh - along * along))
        );
      }
      const left: number = height("left");
      const right: number = height("right");
      const reach: number = separation * Math.sin((pitch * Math.PI) / 180);
      return {
        point: { ...level, y: (left + right) / 2 },
        hike:
          reach === 0
            ? 0
            : (Math.asin(Math.max(-1, Math.min(1, (left - right) / reach))) *
                180) /
              Math.PI,
      };
    };
  }

  /*
   * Prepare the root that puts a tilted posture's hip joints' middle at a
   * place.
   * Parameter body: The body.
   * Returns: A reader of the root, world metres, from the tilted posture whose
   * heading and pelvis count and the hip joints' middle, world metres.
   */
  export function prepareRootFor(
    body: IAutoMovieMotionHumanBody,
  ): (
    tilted: IAutoMovieMotionHumanPosture,
    hips: IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    const hipJoints = prepareHipJoints(body);
    return (
      tilted: IAutoMovieMotionHumanPosture,
      hips: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const joints = hipJoints(
        { x: 0, y: 0, z: 0 },
        humanPostureHeading(tilted),
        tilted.joints.hips,
      );
      return AutoMovieEngineVector3.subtract(
        hips,
        AutoMovieEngineVector3.prepareLerp(joints.left, joints.right)(0.5),
      );
    };
  }

  /*
   * Fixed clinical pairs use their numerical owner; changing pairs share one
   * synchronous metadata pass.
   */
  function writeArms(
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    arms: Record<AutoMovieHumanSide, IArmJoint[]>,
    digits: Record<AutoMovieHumanSide, IDigits>,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    // Both arms' goals are removed: the joints carry them.
    const { leftArm: _leftArm, rightArm: _rightArm, ...limbs } = posture.limbs;
    for (const side of ["left", "right"] as const) {
      for (const joint of arms[side]) joints[joint.bone] = joint.read(ratio);
      if (digits[side].blend !== undefined)
        Object.assign(joints, digits[side].blend(ratio));
      else {
        // A digit the held angles leave out starts from the posture's own.
        const shown: IAutoMovieMotionHumanPosture["joints"] = {};
        const missing: IAutoMovieMotionHumanPosture["joints"] = {};
        for (const digit of digits[side].list) {
          const start: readonly [number, number, number] | undefined =
            digit.fixed ?? posture.joints[digit.bone];
          const from: readonly [number, number, number] = start ?? [0, 0, 0];
          const out = start === undefined ? missing : shown;
          out[digit.bone] = [
            from[0] + (digit.to[0] - from[0]) * ratio,
            from[1] + (digit.to[1] - from[1]) * ratio,
            from[2] + (digit.to[2] - from[2]) * ratio,
          ];
        }
        Object.assign(joints, shown, missing);
      }
    }
    return { ...posture, joints, limbs };
  }

  /*
   * Side-only flat clinical shapes are immutable inputs to both palm writers.
   */
  const FLAT: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanPosture["joints"]>
  > = {
    left: HumanHandShape("left", "flat"),
    right: HumanHandShape("right", "flat"),
  };

  /*
   * A digit of the flat hand and the finger the held angles give it, if any.
   */
  interface IDigit {
    bone: AutoMovieHumanoidBone;
    fixed: readonly [number, number, number] | undefined;
    to: readonly [number, number, number];
  }

  /*
   * A hand's digits in the deterministic order of the flat shape, and the blend
   * to it where every digit is fixed.
   */
  interface IDigits {
    list: IDigit[];
    blend: ((ratio: number) => IAutoMovieMotionHumanPosture["joints"]) | undefined;
  }

  /*
   * An arm joint and its fixed-endpoint reader, one of six owned by one
   * descent plan.
   */
  interface IArmJoint {
    bone: AutoMovieHumanoidBone;
    read: ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>>;
  }
}

/*
 * The record of `IOverResult`'s site.
 */
type IOverResult = { point: IAutoMovieVector3; hike: number };
