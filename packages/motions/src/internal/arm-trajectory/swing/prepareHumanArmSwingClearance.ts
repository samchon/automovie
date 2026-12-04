import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuditTangle,
} from "../../../audit/internal/AutoMovieMotionHumanAuditTangle";
import {
  prepareStandStance,
} from "../../../compose/locomotion/prepareStandStance";
import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_SWING_SPAN } from "./HUMAN_ARM_SWING_SPAN";
import { HumanArmClearance } from "../../../posture/internal/HumanArmClearance";
import type { HumanArmSwingAngles } from "../../../posture/internal/HumanArmSwingAngles";
import type {
  HumanArmSwingBaseline as Baseline,
} from "./HumanArmSwingBaseline";
import type { HumanArmSwingEntered } from "../../../posture/internal/HumanArmSwingEntered";
import type { IPrepareHumanArmRoomRead } from "../solver/IPrepareHumanArmRoomRead";
import type {
  IPreparedHumanArmSwingClearance as IPreparedSwingClearance,
} from "./IPreparedHumanArmSwingClearance";
import { humanArmSwingAbduction as abduction } from "../../../posture/internal/humanArmSwingAbduction";
import { humanArmSwingPrecision } from "./humanArmSwingPrecision";
import { prepareHumanArmOvershoot } from "../../../posture/internal/prepareHumanArmOvershoot";
import { prepareHumanArmRoom } from "../solver/prepareHumanArmRoom";
import { prepareHumanColliderPlacement } from "../../../posture/internal/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
 * The exact pose search, or a final-arm certificate in a stride-maximum
 * reduction.
 */
export function prepareHumanArmSwingClearance(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  cap: number = HUMAN_ARM_SWING_SPAN,
): IPreparedSwingClearance {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posing: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const standingBones: IAutoMovieResolvedBones = posing(
    resolve(
      prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, body.relaxed),
    ).pose,
  );
  const standing: IPrepareHumanArmRoomRead = {
    bones: standingBones,
    placed: placement(standingBones),
  };
  const precision: number = humanArmSwingPrecision(body);
  // A half turn spans the possible abduction from a hanging arm.
  const limit: number = Math.min(cap, 180);
  const arms: readonly ISwungArm[] = sides.map(
    (side: AutoMovieHumanSide): ISwungArm => {
      const left: boolean = side === "left";
      const quiet: IAutoMovieMotionHumanArmClearance.IBaseline = stance(
        body,
        side,
        standing,
      );
      return {
        left,
        upper: left ? "leftUpperArm" : "rightUpperArm",
        quiet,
        read: prepareReadArm(side),
        posed: HumanArmClearance.preparePosed(side),
        roomed: prepareHumanArmRoom(body, side),
      };
    },
  );
  return {
    baseline: (entered) => arms.map((arm): Baseline => deeper(arm, entered)),
    write,
  };

  function write(
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
    maxima?: Readonly<Record<AutoMovieHumanSide, number>>,
    hinted?: HumanArmSwingAngles,
    held?: readonly Baseline[],
    entered?: HumanArmSwingEntered,
    at?: number,
  ): IAutoMovieMotionHumanPosture {
    let pose: IAutoMoviePose = resolved ?? resolve(posture).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (let index: number = 0; index < arms.length; index++) {
      const side: ISwungArm = arms[index]!;
      const { left, upper, read, posed, roomed }: ISwungArm = side;
      if ((left ? posture.limbs.leftArm : posture.limbs.rightArm) !== undefined)
        continue;
      const arm: IAutoMovieMotionHumanArmClearance.IArm = read(pose);
      // A later arm measures its room against the earlier arm's exact pose.
      // Only the last arm can discard a phase that cannot raise its running maximum.
      const maximum: number | undefined =
        index + 1 === arms.length
          ? left
            ? maxima?.left
            : maxima?.right
          : undefined;
      const original: number = abduction(posture.joints[upper]);
      const span: number =
        at === undefined
          ? limit
          : Math.max(
              0,
              Math.min(
                limit,
                (body.projection.values(
                  upper,
                  arm.upper[0],
                  arm.upper[1] + limit,
                  arm.upper[2],
                ).abduction ?? 0) - arm.upper[1],
              ),
            );
      function wins(added: number): boolean {
        return (
          maximum === undefined || arm.upper[1] + added - original > maximum
        );
      }
      const canWin: boolean = wins(span);
      if (at === undefined && !canWin) continue;

      // The least added abduction that keeps the arm's room within its
      // stance baseline, by bisection: the least moves continuously as the
      // swing does, where a local search could jump between frames.
      function out(a: number): IAutoMovieMotionHumanArmClearance.IArm {
        return {
          ...arm,
          upper: [arm.upper[0], arm.upper[1] + a, arm.upper[2]],
        };
      }

      // Every candidate turns this arm alone, so the rest of the body is
      // posed and placed once for the search (`prepareHumanArmRoom`), which
      // reads each candidate's room as `HumanArmClearance.prepareRoom` does.
      const bones: IAutoMovieResolvedBones = posing(pose);
      const room: ReturnType<ReturnType<typeof prepareHumanArmRoom>> = roomed(
        pose,
        [],
        held?.[index] ?? deeper(side, entered),
        { bones, placed: placement(bones) },
        HUMAN_ARM_SWING_TOLERANCE,
      );

      // The least added abduction that clears the arm, by the engine's
      // bisection to the body's precision: the room is not smooth (a forearm
      // leaves one shape as it meets another), so only whether a turn clears
      // is read, which bisection needs and an interpolating search would
      // misread.
      function short(a: number): boolean {
        return room(out(a), a === 0) > HUMAN_ARM_SWING_TOLERANCE;
      }
      const needsRoom: boolean = short(0);
      const capped: boolean = needsRoom && (span === 0 || short(span));
      if (at !== undefined && capped)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "clearance.armSwing",
          value: cap,
          reason: `at ${at.toFixed(3)} s the ${upper} cannot clear within ${cap} degrees of added abduction`,
          fix: "allow more abduction or change the gait's arm angles",
        });
      if (!canWin) continue;
      const added: number = !needsRoom
        ? 0
        : capped
          ? span
          : maximum === undefined || maximum === 0
            ? hintedAngle(
                short,
                left ? hinted?.left : hinted?.right,
                precision,
                span,
              )
            : winningAngle(short, wins, precision, span);
      const clear: IAutoMovieMotionHumanArmClearance.IArm = out(added);
      joints[upper] = clear.upper;
      // The next arm reads the pose this arm was written into.
      if (index + 1 < arms.length) pose = posed(pose, clear);
    }
    return { ...posture, joints };
  }
}

/*
 * The room over its baseline a clearing leaves, degrees (provisional: a
 * twentieth of a degree, a quarter of a millimetre at the elbow).
 */
const HUMAN_ARM_SWING_TOLERANCE: number = 0.05;


/* An arm handed on lying deeper may stay as deep as it entered. */
function deeper({ left, quiet }: ISwungArm, entered?: HumanArmSwingEntered): Baseline {
  const handed: Baseline | undefined = left ? entered?.left : entered?.right;
  return handed === undefined
    ? quiet
    : {
        forearm: Math.max(quiet.forearm, handed.forearm),
        segments: Math.max(quiet.segments, handed.segments),
      };
}

/*
 * What every clearing reads of one arm.
 */
interface ISwungArm {
  /*
   * Whether it is the left.
   */
  left: boolean;

  /*
   * Its upper arm.
   */
  upper: "leftUpperArm" | "rightUpperArm";

  /*
   * The room the quiet stance lacks.
   */
  quiet: Baseline;

  /*
   * Its joint angles in a pose.
   */
  read: ReturnType<typeof prepareReadArm>;

  /*
   * A pose with its joints replaced.
   */
  posed: ReturnType<typeof HumanArmClearance.preparePosed>;

  /*
   * Its room in a pose.
   */
  roomed: ReturnType<typeof prepareHumanArmRoom>;
}

/*
 * Verify the nearest prepared bracket in the live displayed pose.
 */
function hintedAngle(
  short: (degrees: number) => boolean,
  hint: number | undefined,
  precision: number,
  span: number,
): number {
  if (hint !== undefined && hint > 0) {
    const unit: number = span / 2 ** Math.max(0, Math.ceil(Math.log2(span / precision)));
    const high: number = Math.min(
      span,
      Math.max(unit, Math.round(hint / unit) * unit),
    );
    if (!short(high) && short(high - unit)) return high;
  }
  return AutoMovieEngineMath.bracketedBisection(short, 0, span, precision);
}

/*
 * Follow the original finite-angle bisection until its certified clear upper
 * endpoint cannot increase the stride maximum. Every remaining candidate lies
 * below that endpoint, including for a nonmonotone room.
 */
function winningAngle(
  short: (angle: number) => boolean,
  wins: (angle: number) => boolean,
  precision: number,
  span: number,
): number {
  if (precision <= 0)
    return AutoMovieEngineMath.bracketedBisection(short, 0, span, precision);
  let lo: number = 0;
  let hi: number = span;
  while (hi - lo > precision && wins(hi)) {
    const middle: number = (lo + hi) / 2;
    if (middle <= lo || middle >= hi) break;
    if (short(middle)) lo = middle;
    else hi = middle;
  }
  return hi;
}

/*
 * An arm's room in the body's quiet stance, degrees.
 */
function stance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  { bones, placed }: IPrepareHumanArmRoomRead,
): IAutoMovieMotionHumanArmClearance.IBaseline {
  const left: boolean = side === "left";
  const lower: number =
    AutoMovieEngineBoneIndex[left ? "leftLowerArm" : "rightLowerArm"];
  const hand: number =
    AutoMovieEngineBoneIndex[left ? "leftHand" : "rightHand"];
  return {
    forearm: prepareHumanArmOvershoot(body, side, [], false)(
      HumanArmClearance.prepareObstacles(body, [left ? "right" : "left"])(
        bones,
        placed,
      ),
    )(bones[lower]!.worldPosition, bones[hand]!.worldPosition),
    segments: AutoMovieMotionHumanAuditTangle.prepareArm(body, side)(
      bones,
      placed,
    ),
  };
}

/*
 * An arm's joint angles in a pose, its first matching records.
 */
function prepareReadArm(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmClearance.IArm {
  const left: boolean = side === "left";
  const upperName: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerName: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handName: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanArmClearance.IArm => {
    let upper: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let hand: IAutoMovieJointPose | undefined;
    for (const joint of pose.joints) {
      const bone: AutoMovieHumanoidBone = joint.bone;
      if (bone === upperName && upper === undefined) upper = joint;
      if (bone === lowerName && lower === undefined) lower = joint;
      if (bone === handName && hand === undefined) hand = joint;
      if (upper !== undefined && lower !== undefined && hand !== undefined)
        break;
    }
    return {
      upper: [upper?.flexion ?? 0, upper?.abduction ?? 0, upper?.twist ?? 0],
      lower: [lower?.flexion ?? 0, lower?.abduction ?? 0, lower?.twist ?? 0],
      hand: [hand?.flexion ?? 0, hand?.abduction ?? 0, hand?.twist ?? 0],
    };
  };
}
