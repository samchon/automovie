import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { HUMAN_BALANCE_RANGE } from "../balance-authoring/HUMAN_BALANCE_RANGE";
import { HUMAN_REACH_LEAN_LIMIT } from "../../internal/reach-range/HUMAN_REACH_LEAN_LIMIT";
import { prepareCheckHumanReach } from "../../internal/reach-placement/prepareCheckHumanReach";
import { prepareHumanBalanceOffset } from "../../internal/balance-reading/prepareHumanBalanceOffset";
import { prepareHumanBalanceShift } from "../../internal/balance-reading/prepareHumanBalanceShift";
import { prepareHumanTrunkPoseTip } from "../../internal/trunk-pose/prepareHumanTrunkPoseTip";

/*
 * The lean of a standing body into a hand's work that lies beyond its standing
 * arm: the trunk tips about the hips by the least pitch that keeps the wrist
 * within a share of the arm's length, and straightens as the work comes nearer.
 * With balance asked (`IAutoMovieMotionHumanBalance`), the hips move back by
 * the balance shift of that pitch so the centre of mass stays over the feet
 * where it stood; otherwise they stay where they stand and no centre of mass is
 * computed.
 *
 * A person wiping the far side of a counter or pulling a drawer does not lock
 * the elbow: the trunk inclines as far as the hand needs and no further. Work
 * still out of reach at the lean's limit
 * (`HUMAN_REACH_LEAN_LIMIT`) is refused, since it is walked up to
 * first.
 */

/*
 * Prepare the lean of a stroke.
 * Parameter props: The body, the hand, the share, the wrist's goal and the
 * arm's.
 * Returns: The stage of the posture the body stands in before it leans, whose
 * reader is the lean.
 */
export function prepareHumanLeanInto(
  props: ILeanIntoProps,
): (standing: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanLeanInto.ILean {
  // The step of the scan for the first pitch that reaches, degrees
  // (provisional: the measured distances change by a few millimetres per
  // five degrees near their least, so a reach is not stepped over).
  const SCAN: number = 5;
  // The step of the pitch the hips' shift is solved at, degrees
  // (provisional: the shift changes by a few millimetres per step, so the
  // proportion between two steps misplaces the centre by less).
  const KNOT: number = 5;
  const limit: number = props.limit ?? HUMAN_REACH_LEAN_LIMIT;
  const { body, share, refuse } = props;
  const left: boolean = props.side === "left";
  const limb: "leftArm" | "rightArm" = left ? "leftArm" : "rightArm";
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const tipped: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, limb);
  const offset: ReturnType<typeof prepareHumanBalanceOffset> | undefined =
    props.balance === true ? prepareHumanBalanceOffset(body) : undefined;
  const shifted: ReturnType<typeof prepareHumanBalanceShift> | undefined =
    offset === undefined ? undefined : prepareHumanBalanceShift(props.body);

  // The standing posture as the balance weighs it: lowered onto the
  // planted legs, the working arm on its goal.
  function weighed(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    const lowered: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: lower(posture).root,
    };
    if (props.arm === undefined) return lowered;
    const goal: IAutoMovieHumanLimbGoal = props.arm(lowered);
    return {
      ...lowered,
      limbs: left
        ? { ...lowered.limbs, leftArm: goal }
        : { ...lowered.limbs, rightArm: goal },
    };
  }
  return (
    standing: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanLeanInto.ILean => {
    // The hips' shift at each step of the pitch, solved on the standing
    // posture tipped there: the centre held where the unleaned body with its
    // arm placed has it, so a pitch of 0 shifts nothing. Only when balance
    // is asked (`props.balance`); otherwise the hips stay where they stand.
    // Every knot the pitch can reach, 0 to the limit, solved here.
    const held: number | undefined =
      offset === undefined ? undefined : offset(weighed(standing));
    const steps: readonly number[] = Array.from(
      { length: Math.ceil(limit / KNOT) + 1 },
      (_: unknown, index: number): number =>
        index === 0 || held === undefined || shifted === undefined
          ? 0
          : shifted(
              (shift: number): IAutoMovieMotionHumanPosture =>
                weighed(tipped(standing, Math.min(limit, index * KNOT), shift)),
              HUMAN_BALANCE_RANGE,
              held,
            ),
    );
    // Between two steps the shift is carried in proportion, so it follows
    // the pitch continuously.
    function back(pitch: number): number {
      const knot: number = Math.min(limit, Math.max(0, pitch)) / KNOT;
      const below: number = Math.floor(knot);
      const u: number = knot - below;
      return u === 0
        ? steps[below]!
        : steps[below]! * (1 - u) + steps[below + 1]! * u;
    }
    const tip: IAutoMovieMotionHumanLeanInto.ILean["tip"] = (
      posture: IAutoMovieMotionHumanPosture,
      pitch: number,
    ): IAutoMovieMotionHumanPosture => tipped(posture, pitch, back(pitch));
    const pitch = (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      t?: number,
    ): number => {
      const wrist: IAutoMovieVector3 = props.wrist(posture, ratio, t);
      function beyond(degrees: number): number {
        const reach: IAutoMovieMotionHumanReach.ICheck = check(
          tip(posture, degrees),
          wrist,
        );
        return reach.distance - share * reach.length;
      }
      const upright: number = beyond(0);
      if (upright <= 0) return 0;

      // The distance does not always fall with the lean: a wrist above the
      // shoulder comes nearer for the first degrees and moves away after,
      // as the shoulder drops. So the lean is scanned upward for the first
      // pitch that reaches, and the least pitch lies between it and the
      // sample before; a reach that opens and closes inside one step of the
      // scan is not found.
      let low: number = 0;
      let high: number | undefined;
      let nearest: IPitchReach = {
        pitch: 0,
        beyond: upright,
      };
      for (let k: number = 1; k * SCAN < limit + SCAN; ++k) {
        const degrees: number = Math.min(limit, k * SCAN);
        const short: number = beyond(degrees);
        if (short <= 0) {
          high = degrees;
          break;
        }
        if (short < nearest.beyond) nearest = { pitch: degrees, beyond: short };
        low = degrees;
      }
      if (high === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: nearest.beyond,
          feasible: { kind: "range", minimum: null, maximum: 0, unit: "m" },
          reason: refuse(nearest.beyond, nearest.pitch),
          fix: "come nearer first (approach the target), or aim at a region within the arm's reach",
        });
      while (high - low > 0.01) {
        const middle: number = (low + high) / 2;
        if (beyond(middle) <= 0) high = middle;
        else low = middle;
      }
      return high;
    };
    function placed(
      leaned: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      return { ...leaned, root: lower(leaned).root };
    }
    return {
      pitch,
      tip,
      primitive: (
        clock: IAutoMovieMotionClock,
      ): IAutoMovieMotionHumanPrimitive => {
        const envelope: (t: number) => number = clock.envelope(
          ["start", "ready"],
          ["relax", "end"],
        );
        const stroke: (t: number) => number = clock.ratio(
          "strokeStart",
          "strokeEnd",
        );
        const upright: ReturnType<typeof prepareUprightStroke> =
          props.linearWrist === undefined
            ? undefined
            : prepareUprightStroke(props.linearWrist);
        return {
          channels: ["root", "trunk"],
          start: 0,
          end: clock.end,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
            _before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const ratio: number = stroke(t);
            const ready: IAutoMovieMotionHumanPosture | undefined =
              ratio >= 0 && ratio <= 1 ? upright?.(posture) : undefined;
            if (ready !== undefined) return ready;
            const weight: number = envelope(t);
            // An inactive lean still admits the original stroke endpoint.
            // An active lean follows the hand at the displayed second, even
            // while the eased progress is held at either endpoint.
            return placed(
              tip(
                posture,
                weight * pitch(posture, ratio, weight === 0 ? undefined : t),
              ),
            );
          },
        };
      },
    };

    function prepareUprightStroke(
      line: NonNullable<ILeanIntoProps["linearWrist"]>,
    ): IPreparedUpright | undefined {
      if (standing.rotation !== undefined) return undefined;
      const unleaned: IAutoMovieMotionHumanPosture = tip(standing, 0);
      const first: IAutoMovieVector3 = props.wrist(standing, 0);
      const last: IAutoMovieVector3 = props.wrist(standing, 1);
      const reach: IAutoMovieMotionHumanReach.ICheck = check(unleaned, first);
      const farthest: number = Math.max(
        reach.distance,
        AutoMovieEngineVector3.distance(last, reach.root),
      );
      const origin: IAutoMovieVector3 = { ...line.origin };
      const travel: number | undefined = line.travel;
      // The fixed shoulder's reach ball is convex, so it contains the affine
      // wrist's whole line if it contains both ends. Leave room for rounding
      // in the two scales, the point sum, the two differences and the norm.
      const allowance: number =
        128 * Number.EPSILON * Math.max(
          1,
          Math.abs(travel ?? 0),
          magnitude(origin),
          magnitude(first),
          magnitude(last),
          magnitude(reach.root),
        );
      if (!(farthest + allowance < share * reach.length)) return undefined;

      // The still base borrows its entry posture. Keep the admitted result
      // only while its inputs match, including edits made through that object.
      const rest: IAutoMovieMotionHumanPosture = placed(unleaned);
      const unchanged: ReturnType<typeof prepareSameStanding> =
        prepareSameStanding(
          body,
          left ? "leftUpperArm" : "rightUpperArm",
          standing,
        );
      return (posture: IAutoMovieMotionHumanPosture) =>
        samePoint(origin, line.origin) &&
        Object.is(travel, line.travel) &&
        unchanged(posture)
          ? { ...posture, pitch: rest.pitch, root: { ...rest.root } }
          : undefined;
    }
  };
}

/*
 * A displayed wrist can read its action second. A linear wrist additionally
 * declares a posture-independent world translation and its borrowed inputs.
 */
interface ILeanIntoProps extends IAutoMovieMotionHumanLeanInto.IProps {
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    t?: number,
  ) => IAutoMovieVector3;
  linearWrist?: {
    readonly origin: IAutoMovieVector3;
    readonly travel: number | undefined;
  };
}

/* Write the prepared unleaned posture while its fixed reach still applies. */
type IPreparedUpright = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture | undefined;

/* Prepare the values that zero-tip reach and foot lowering read. */
function prepareSameStanding(
  body: IAutoMovieMotionHumanLeanInto.IProps["body"],
  shoulder: "leftUpperArm" | "rightUpperArm",
  standing: IAutoMovieMotionHumanPosture,
): (posture: IAutoMovieMotionHumanPosture) => boolean {
  const { yaw, pitch, roll }: IAutoMovieMotionHumanPosture = standing;
  const root: IAutoMovieVector3 = { ...standing.root };
  const left: IAutoMovieVector3 | undefined = plant(standing.limbs.leftLeg);
  const right: IAutoMovieVector3 | undefined = plant(standing.limbs.rightLeg);
  const leftPoint: IAutoMovieVector3 | undefined =
    left === undefined ? undefined : { ...left };
  const rightPoint: IAutoMovieVector3 | undefined =
    right === undefined ? undefined : { ...right };
  const bones = new Set<AutoMovieHumanoidBone>(["hips"]);
  for (
    let bone: AutoMovieHumanoidBone | null | undefined = shoulder;
    bone !== null && bone !== undefined;
    bone = body.bones[AutoMovieEngineBoneIndex[bone]]?.parent
  )
    bones.add(bone);
  const joints = [...bones].map((bone) => {
    const angle = standing.joints[bone];
    return { bone, angle: angle === undefined ? undefined : [...angle] };
  });
  return (posture: IAutoMovieMotionHumanPosture): boolean =>
    posture === standing &&
    posture.rotation === undefined &&
    Object.is(posture.yaw, yaw) &&
    Object.is(posture.pitch, pitch) &&
    Object.is(posture.roll, roll) &&
    samePoint(root, posture.root) &&
    samePoint(leftPoint, plant(posture.limbs.leftLeg)) &&
    samePoint(rightPoint, plant(posture.limbs.rightLeg)) &&
    joints.every(({ bone, angle }): boolean => {
      const current = posture.joints[bone];
      return angle === undefined || current === undefined
        ? angle === current
        : Object.is(angle[0], current[0]) &&
            Object.is(angle[1], current[1]) &&
            Object.is(angle[2], current[2]);
    });
}

function plant(
  goal: IAutoMovieHumanLimbGoal | undefined,
): IAutoMovieVector3 | undefined {
  return goal?.planted && goal.on === undefined ? goal.point : undefined;
}

function samePoint(
  a: IAutoMovieVector3 | undefined,
  b: IAutoMovieVector3 | undefined,
): boolean {
  return a === undefined || b === undefined
    ? a === b
    : Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}

function magnitude(point: IAutoMovieVector3): number {
  return Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
}

/*
 * A trunk pitch, degrees, and how far it leaves the arm short, metres.
 */
interface IPitchReach {
  pitch: number;
  beyond: number;
}
