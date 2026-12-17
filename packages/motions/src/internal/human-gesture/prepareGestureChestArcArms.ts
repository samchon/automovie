import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHingedArmSwivel,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import {
  prepareFingeredHumanArmClearance,
  preparePosedHumanArmClearance,
} from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmCarryTrajectoryArms } from "../arm-clearance/prepareHumanArmCarryTrajectoryArms";
import { HUMAN_ARM_PLAYED_FINGERS } from "../arm-contact-playback/HUMAN_ARM_PLAYED_FINGERS";
import { prepareHumanArmPlayed } from "../arm-contact-playback/prepareHumanArmPlayed";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanArmTargetGoal } from "../arm-targeting/prepareHumanArmTargetGoal";
import { prepareHumanArmChainBlend } from "../arm-trajectory/prepareHumanArmChainBlend";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareWithin } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareArm as prepareArmTangle } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { IHandRead as IGestureHandsHandRead } from "../gesture-vocabulary/phrases/gesture-hands/IHandRead";
import { readHumanDigitBones } from "../hand-kinematics/readHumanDigitBones";
import type { IGesturePlanningScope } from "./IGesturePlanningScope";
import type { IMovingGestureArm } from "./IMovingGestureArm";
import { prepareOscillation } from "./gesture-signal/prepareOscillation";

/**
 * Analytic spine-clearing front-arc arm trajectories for symmetric two-hand
 * chest gestures (`clap`, `palmsTogether`, `rubHands`) on a free-standing base.
 *
 * Solves only the 1–3 stroke anchor poses per arm via closed-form two-bone IK
 * (continued along one swivel branch), builds cleared approach and retraction
 * arcs via `prepareHumanArmCarryTrajectoryArms`, and certifies full-body
 * self-tangle depth (`<= HUMAN_ARM_TRAJECTORY_DEPTH - REFINEMENT`) across the
 * full gesture span. Returns `undefined` when ineligible or uncertified so the
 * caller falls back to the general trajectory planner.
 *
 * @param scope The gesture planning scope.
 * @param prepare Stroke start instant, seconds.
 * @param retractAt Retraction start instant, seconds.
 * @param duration Gesture duration, seconds.
 * @param rising Approach ratio in [0, 1].
 * @param falling Retraction ratio in [0, 1].
 * @param stroking Stroke progress in [0, 1].
 * @returns Both arms' played trajectories in `scope.moving` order, or
 * `undefined` to fall back to the general arm planner.
 */
export function prepareGestureChestArcArms(
  scope: IGesturePlanningScope,
  prepare: number,
  retractAt: number,
  duration: number,
  rising: (t: number) => number,
  falling: (t: number) => number,
  stroking: (t: number) => number,
): readonly IAutoMovieMotionHumanArmTrajectory.Played[] | undefined {
  const { body, p, cycles, sides, moving, input, base, context, direct, layered } = scope;
  if (
    sides.length !== 2 ||
    moving.length !== 2 ||
    (p.kind !== "clap" &&
      p.kind !== "palmsTogether" &&
      p.kind !== "rubHands") ||
    context.carrier !== undefined ||
    base.observe !== undefined ||
    layered ||
    direct.length > 0 ||
    scope.aim !== undefined ||
    prepare <= 1e-9 ||
    duration <= retractAt + 1e-9
  )
    return undefined;

  const leftIndex: number = moving[0]!.side === "left" ? 0 : 1;
  const rightIndex: number = 1 - leftIndex;
  const leftArm: IMovingGestureArm = moving[leftIndex]!;
  const rightArm: IMovingGestureArm = moving[rightIndex]!;
  const kind: "clap" | "palmsTogether" | "rubHands" = p.kind;

  // For `rubHands`, pick stroke shares where the windowed oscillation reaches
  // exact +1 and -1; if an unusual cycle count prevents exact peaks, fall back.
  let rubOsc: ((u: number) => number) | undefined;
  let rubPosU: number = 0;
  let rubNegU: number = 0;
  if (kind === "rubHands") {
    rubOsc = prepareOscillation(cycles);
    const half: number = Math.floor(cycles / 2);
    const candidates: readonly number[] = [
      (half + 0.25) / cycles,
      0.25 / cycles,
      (cycles - 0.75) / cycles,
    ];
    const negCandidates: readonly number[] = [
      (half + 0.75) / cycles,
      0.75 / cycles,
      (cycles - 0.25) / cycles,
    ];
    const posFound: number | undefined = candidates.find(
      (u: number): boolean => u > 0 && u < 1 && Math.abs(rubOsc!(u) - 1) < 1e-9,
    );
    const negFound: number | undefined = negCandidates.find(
      (u: number): boolean => u > 0 && u < 1 && Math.abs(rubOsc!(u) + 1) < 1e-9,
    );
    if (posFound === undefined || negFound === undefined) return undefined;
    rubPosU = posFound;
    rubNegU = negFound;
  }

  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const readyBase: IAutoMovieMotionHumanPosture = base.posture(prepare);
  const strippedBase: IAutoMovieMotionHumanPosture = stripBothArms(readyBase);
  const basePose: IAutoMoviePose = resolve(strippedBase).pose;

  // Build goals and shaped fingers at the opening posture.
  const goalOfLeft: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, "left");
  const goalOfRight: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, "right");
  const fitLeft: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    "leftArm",
    "ordinary",
  );
  const fitRight: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    "rightArm",
    "ordinary",
  );
  const readLeftAngles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles("left");
  const readRightAngles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles("right");
  const poseLeftArm: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance("left");
  const poseRightArm: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance("right");
  const fingerLeft: ReturnType<typeof prepareFingeredHumanArmClearance> =
    prepareFingeredHumanArmClearance("left");
  const fingerRight: ReturnType<typeof prepareFingeredHumanArmClearance> =
    prepareFingeredHumanArmClearance("right");

  function handGoalsAt(u: number): {
    left: IAutoMovieHumanLimbGoal;
    right: IAutoMovieHumanLimbGoal;
    leftDigits: IAutoMovieMotionHumanPosture["joints"];
    rightDigits: IAutoMovieMotionHumanPosture["joints"];
  } {
    const leftJoints: IAutoMovieMotionHumanPosture["joints"] = {
      ...readyBase.joints,
    };
    const rightJoints: IAutoMovieMotionHumanPosture["joints"] = {
      ...readyBase.joints,
    };
    const lh: IGestureHandsHandRead = leftArm.hand.hand(
      readyBase,
      leftArm.stroke(u, input(readyBase, "left")),
      1,
      leftJoints,
    );
    const rh: IGestureHandsHandRead = rightArm.hand.hand(
      readyBase,
      rightArm.stroke(u, input(readyBase, "right")),
      1,
      rightJoints,
    );
    return {
      left: goalOfLeft(lh.request),
      right: goalOfRight(rh.request),
      leftDigits: extractDigits("left", leftJoints),
      rightDigits: extractDigits("right", rightJoints),
    };
  }

  interface IAnchor {
    left: IAutoMovieMotionHumanArmClearance.IArm;
    right: IAutoMovieMotionHumanArmClearance.IArm;
    leftSeed: IAutoMovieSwivelNear | undefined;
    rightSeed: IAutoMovieSwivelNear | undefined;
    pose: IAutoMoviePose;
    leftGoal: IAutoMovieHumanLimbGoal;
    rightGoal: IAutoMovieHumanLimbGoal;
    leftDigits: IAutoMovieMotionHumanPosture["joints"];
    rightDigits: IAutoMovieMotionHumanPosture["joints"];
  }

  function fitAnchor(
    u: number,
    prevLeftSeed?: IAutoMovieSwivelNear,
    prevRightSeed?: IAutoMovieSwivelNear,
    prevLeftArm?: IAutoMovieMotionHumanArmClearance.IArm,
    prevRightArm?: IAutoMovieMotionHumanArmClearance.IArm,
  ): IAnchor | undefined {
    const goals = handGoalsAt(u);
    let seedPose: IAutoMoviePose = fingerRight(
      fingerLeft(basePose, goals.leftDigits),
      goals.rightDigits,
    );
    if (prevLeftArm !== undefined)
      seedPose = poseLeftArm(seedPose, prevLeftArm);
    if (prevRightArm !== undefined)
      seedPose = poseRightArm(seedPose, prevRightArm);
    const lFit = fitLeft(
      seedPose,
      goals.left,
      ["left", "right"],
      undefined,
      prevLeftSeed,
    );
    if (!lFit.success) return undefined;
    const rFit = fitRight(
      lFit.value.pose,
      goals.right,
      ["left", "right"],
      undefined,
      prevRightSeed,
    );
    if (!rFit.success) return undefined;
    const lSeed: IAutoMovieSwivelNear | undefined =
      lFit.value.seed !== undefined && lFit.value.seed !== null
        ? {
            ...lFit.value.seed,
            tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          }
        : prevLeftSeed;
    const rSeed: IAutoMovieSwivelNear | undefined =
      rFit.value.seed !== undefined && rFit.value.seed !== null
        ? {
            ...rFit.value.seed,
            tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          }
        : prevRightSeed;
    return {
      left: readLeftAngles(rFit.value.pose),
      right: readRightAngles(rFit.value.pose),
      leftSeed: lSeed,
      rightSeed: rSeed,
      pose: rFit.value.pose,
      leftGoal: goals.left,
      rightGoal: goals.right,
      leftDigits: goals.leftDigits,
      rightDigits: goals.rightDigits,
    };
  }

  const blendLeft: ReturnType<typeof prepareHumanArmChainBlend> =
    prepareHumanArmChainBlend(body, "left");
  const blendRight: ReturnType<typeof prepareHumanArmChainBlend> =
    prepareHumanArmChainBlend(body, "right");

  let strokeLeft: (u: number) => IAutoMovieMotionHumanArmClearance.IArm;
  let strokeRight: (u: number) => IAutoMovieMotionHumanArmClearance.IArm;
  let startAnchor: IAnchor;
  let endAnchor: IAnchor;

  if (kind === "palmsTogether") {
    const anchor: IAnchor | undefined = fitAnchor(0);
    if (anchor === undefined) return undefined;
    startAnchor = anchor;
    endAnchor = anchor;
    strokeLeft = (): IAutoMovieMotionHumanArmClearance.IArm => anchor.left;
    strokeRight = (): IAutoMovieMotionHumanArmClearance.IArm => anchor.right;
  } else if (kind === "clap") {
    const open: IAnchor | undefined = fitAnchor(0);
    if (open === undefined) return undefined;
    const mid: IAnchor | undefined = fitAnchor(
      0.25 / cycles,
      open.leftSeed,
      open.rightSeed,
      open.left,
      open.right,
    );
    if (mid === undefined) return undefined;
    const closed: IAnchor | undefined = fitAnchor(
      0.5 / cycles,
      mid.leftSeed,
      mid.rightSeed,
      mid.left,
      mid.right,
    );
    if (closed === undefined) return undefined;
    startAnchor = open;
    endAnchor = open;
    const leftClosedToMid = blendLeft(closed.left, mid.left);
    const leftMidToOpen = blendLeft(mid.left, open.left);
    const rightClosedToMid = blendRight(closed.right, mid.right);
    const rightMidToOpen = blendRight(mid.right, open.right);
    const turn: number = 2 * Math.PI * cycles;
    strokeLeft = (u: number): IAutoMovieMotionHumanArmClearance.IArm => {
      const s: number = 0.5 + 0.5 * Math.cos(turn * u);
      return s <= 0.5 ? leftClosedToMid(2 * s) : leftMidToOpen(2 * s - 1);
    };
    strokeRight = (u: number): IAutoMovieMotionHumanArmClearance.IArm => {
      const s: number = 0.5 + 0.5 * Math.cos(turn * u);
      return s <= 0.5 ? rightClosedToMid(2 * s) : rightMidToOpen(2 * s - 1);
    };
  } else {
    const mid: IAnchor | undefined = fitAnchor(0);
    if (mid === undefined) return undefined;
    const pos: IAnchor | undefined = fitAnchor(
      rubPosU,
      mid.leftSeed,
      mid.rightSeed,
      mid.left,
      mid.right,
    );
    if (pos === undefined) return undefined;
    const neg: IAnchor | undefined = fitAnchor(
      rubNegU,
      mid.leftSeed,
      mid.rightSeed,
      mid.left,
      mid.right,
    );
    if (neg === undefined) return undefined;
    startAnchor = mid;
    endAnchor = mid;
    const leftMidToPos = blendLeft(mid.left, pos.left);
    const leftMidToNeg = blendLeft(mid.left, neg.left);
    const rightMidToPos = blendRight(mid.right, pos.right);
    const rightMidToNeg = blendRight(mid.right, neg.right);
    const osc: (u: number) => number = rubOsc!;
    strokeLeft = (u: number): IAutoMovieMotionHumanArmClearance.IArm => {
      const w: number = osc(u);
      return w >= 0 ? leftMidToPos(w) : leftMidToNeg(-w);
    };
    strokeRight = (u: number): IAutoMovieMotionHumanArmClearance.IArm => {
      const w: number = osc(u);
      return w >= 0 ? rightMidToPos(w) : rightMidToNeg(-w);
    };
  }

  // Prepare arm tangle readers once; used both to fast-screen plain blends
  // before falling back to clearing and to certify the whole trajectory.
  const maxDepth: number = AutoMovieCoreFilmTolerance.SELF - 2e-4;
  const poseBonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
  );
  const placeColliders: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const leftSegments: AutoMovieHumanoidBone[] = [];
  const leftObstacles: AutoMovieHumanoidBone[] = [];
  const rightSegments: AutoMovieHumanoidBone[] = [];
  const rightObstacles: AutoMovieHumanoidBone[] = [];
  for (let k: number = 0; k < body.tangle.parts.length; ++k) {
    const bone: AutoMovieHumanoidBone = body.tangle.parts[k]!.bone;
    if (body.tangle.arms.left[k]!) leftSegments.push(bone);
    else leftObstacles.push(bone);
    if (body.tangle.arms.right[k]!) rightSegments.push(bone);
    else rightObstacles.push(bone);
  }
  const tangleLeft: ReturnType<typeof prepareArmTangle> = prepareArmTangle(
    body,
    "left",
    { segments: leftSegments, obstacles: leftObstacles, allowance: maxDepth },
  );
  const tangleRight: ReturnType<typeof prepareArmTangle> = prepareArmTangle(
    body,
    "right",
    { segments: rightSegments, obstacles: rightObstacles, allowance: maxDepth },
  );
  // Exact convex-hull check on forearm/hand pairs (only ~50 pairs vs all 600)
  // so face-crossing spine/forearm tangles are caught identically to display audit.
  const partCount: number = body.tangle.parts.length;
  const withinForearms: ReturnType<typeof prepareWithin> = prepareWithin(
    body.tangle,
    [],
    (index: number): boolean => {
      const a: AutoMovieHumanoidBone =
        body.tangle.parts[Math.floor(index / partCount)]!.bone;
      const b: AutoMovieHumanoidBone = body.tangle.parts[index % partCount]!.bone;
      return (
        a === "leftLowerArm" ||
        a === "rightLowerArm" ||
        a === "leftHand" ||
        a === "rightHand" ||
        b === "leftLowerArm" ||
        b === "rightLowerArm" ||
        b === "leftHand" ||
        b === "rightHand"
      );
    },
  );

  // Smooth digit blends matching `gestureHandsPrepare` and `motionHumanArmPlannedReads`.
  const leftShapedDigits: IAutoMovieMotionHumanPosture["joints"] =
    startAnchor.leftDigits;
  const rightShapedDigits: IAutoMovieMotionHumanPosture["joints"] =
    startAnchor.rightDigits;
  const endBase: IAutoMovieMotionHumanPosture = base.posture(duration);
  const leftEndRestJoints: IAutoMovieMotionHumanPosture["joints"] = {
    ...endBase.joints,
  };
  const rightEndRestJoints: IAutoMovieMotionHumanPosture["joints"] = {
    ...endBase.joints,
  };
  leftArm.hand.fingers({ shape: leftArm.shape, curl: 0 }, 0, leftEndRestJoints);
  rightArm.hand.fingers(
    { shape: rightArm.shape, curl: 0 },
    0,
    rightEndRestJoints,
  );
  const leftBeginDigits: IAutoMovieMotionHumanPosture["joints"] =
    leftArm.begin.fingers !== undefined &&
    Object.keys(leftArm.begin.fingers).length > 0
      ? leftArm.begin.fingers
      : extractDigits("left", leftEndRestJoints);
  const rightBeginDigits: IAutoMovieMotionHumanPosture["joints"] =
    rightArm.begin.fingers !== undefined &&
    Object.keys(rightArm.begin.fingers).length > 0
      ? rightArm.begin.fingers
      : extractDigits("right", rightEndRestJoints);
  const leftRestDigits: IAutoMovieMotionHumanPosture["joints"] =
    extractDigits("left", leftEndRestJoints);
  const rightRestDigits: IAutoMovieMotionHumanPosture["joints"] =
    extractDigits("right", rightEndRestJoints);

  const leftApproachDigits = prepareHumanArmPlayed(
    [0, 1],
    [leftBeginDigits, leftShapedDigits],
  );
  const rightApproachDigits = prepareHumanArmPlayed(
    [0, 1],
    [rightBeginDigits, rightShapedDigits],
  );
  const leftRetractDigits = prepareHumanArmPlayed(
    [0, 1],
    [leftRestDigits, leftShapedDigits],
  );
  const rightRetractDigits = prepareHumanArmPlayed(
    [0, 1],
    [rightRestDigits, rightShapedDigits],
  );

  function pairClear(
    l: IAutoMovieMotionHumanArmClearance.IArm,
    r: IAutoMovieMotionHumanArmClearance.IArm,
    lDigits: IAutoMovieMotionHumanPosture["joints"],
    rDigits: IAutoMovieMotionHumanPosture["joints"],
  ): boolean {
    const posed: IAutoMoviePose = fingerRight(
      fingerLeft(poseRightArm(poseLeftArm(basePose, l), r), lDigits),
      rDigits,
    );
    const bones: IAutoMovieResolvedBones = poseBonesOf(posed);
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = placeColliders(
      bones,
    );
    if (
      tangleLeft(bones, placed, (deg: number): boolean => deg > 0) > 0 ||
      tangleRight(bones, placed, (deg: number): boolean => deg > 0) > 0
    )
      return false;
    for (const { pair } of withinForearms(placed, []))
      if (pair !== undefined && pair.depth > maxDepth) return false;
    return true;
  }

  // Spine-clearing approach (`[0, prepare]`) and retraction (`[retractAt, duration]`).
  // Try the direct joint-space blend first; only invoke iterative clearing when
  // a transit knot tangles. When entry and rest arms match and `startAnchor === endAnchor`,
  // retract reuses the certified approach arc directly.
  let carryArms: ReturnType<typeof prepareHumanArmCarryTrajectoryArms> | undefined;
  function buildTransport(
    fromLeft: IAutoMovieMotionHumanArmClearance.IArm,
    fromRight: IAutoMovieMotionHumanArmClearance.IArm,
    anchor: IAnchor,
    lDigitsAt: (r: number) => IAutoMovieMotionHumanPosture["joints"],
    rDigitsAt: (r: number) => IAutoMovieMotionHumanPosture["joints"],
  ): {
    left: (r: number) => IAutoMovieMotionHumanArmClearance.IArm;
    right: (r: number) => IAutoMovieMotionHumanArmClearance.IArm;
  } {
    const plainLeft = blendLeft(fromLeft, anchor.left);
    const plainRight = blendRight(fromRight, anchor.right);
    let plainClear: boolean = true;
    for (const r of [0.25, 0.5, 0.75]) {
      if (!pairClear(plainLeft(r), plainRight(r), lDigitsAt(r), rDigitsAt(r))) {
        plainClear = false;
        break;
      }
    }
    if (plainClear) return { left: plainLeft, right: plainRight };
    carryArms ??=
      prepareHumanArmCarryTrajectoryArms(body, ["left", "right"], true);
    const cleared = carryArms(
      { left: fromLeft, right: fromRight },
      anchor.pose,
      anchor.pose,
      { leftArm: anchor.leftGoal, rightArm: anchor.rightGoal },
    );
    return { left: cleared.left!, right: cleared.right! };
  }

  const approach = buildTransport(
    leftArm.begin,
    rightArm.begin,
    startAnchor,
    leftApproachDigits,
    rightApproachDigits,
  );
  const reuseApproach: boolean =
    startAnchor === endAnchor &&
    sameArm(leftArm.begin, leftArm.rest) &&
    sameArm(rightArm.begin, rightArm.rest);
  const retract = reuseApproach
    ? approach
    : buildTransport(
        leftArm.rest,
        rightArm.rest,
        endAnchor,
        leftRetractDigits,
        rightRetractDigits,
      );
  const approachLeft = approach.left;
  const approachRight = approach.right;
  const retractLeft = retract.left;
  const retractRight = retract.right;

  function playLeft(t: number): IAutoMovieMotionHumanArmTrajectory.IPlayed {
    if (t < prepare) {
      const r: number = rising(t);
      return { ...approachLeft(r), digits: leftApproachDigits(r) };
    }
    if (t <= retractAt)
      return { ...strokeLeft(stroking(t)), digits: leftShapedDigits };
    const r: number = 1 - falling(t);
    return { ...retractLeft(r), digits: leftRetractDigits(r) };
  }

  function playRight(t: number): IAutoMovieMotionHumanArmTrajectory.IPlayed {
    if (t < prepare) {
      const r: number = rising(t);
      return { ...approachRight(r), digits: rightApproachDigits(r) };
    }
    if (t <= retractAt)
      return { ...strokeRight(stroking(t)), digits: rightShapedDigits };
    const r: number = 1 - falling(t);
    return { ...retractRight(r), digits: rightRetractDigits(r) };
  }

  // Certify stroke extremes and cleared transit knots against the display-audit
  // arm pairs with margin below `AutoMovieCoreFilmTolerance.SELF` (10 mm).
  const strokeSpan: number = retractAt - prepare;
  const retractSpan: number = duration - retractAt;
  const samples: readonly number[] = [
    prepare * 0.25,
    prepare * 0.5,
    prepare * 0.75,
    prepare,
    prepare + strokeSpan * (0.25 / cycles),
    prepare + strokeSpan * (0.5 / cycles),
    prepare + strokeSpan * (0.75 / cycles),
    ...(kind === "rubHands"
      ? [prepare + strokeSpan * rubPosU, prepare + strokeSpan * rubNegU]
      : []),
    prepare + strokeSpan * 0.5,
    retractAt,
    ...(reuseApproach
      ? []
      : [
          retractAt + retractSpan * 0.25,
          retractAt + retractSpan * 0.5,
          retractAt + retractSpan * 0.75,
        ]),
  ];
  for (const t of samples) {
    const l: IAutoMovieMotionHumanArmTrajectory.IPlayed = playLeft(t);
    const r: IAutoMovieMotionHumanArmTrajectory.IPlayed = playRight(t);
    if (!pairClear(l, r, l.digits, r.digits)) return undefined;
  }

  const ordered: IAutoMovieMotionHumanArmTrajectory.Played[] = new Array(2);
  ordered[leftIndex] = playLeft;
  ordered[rightIndex] = playRight;
  return ordered;
}

/**
 * Strip left and right arm limb goals from a posture.
 */
function stripBothArms(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const { leftArm: _l, rightArm: _r, ...limbs } = posture.limbs;
  return { ...posture, limbs };
}

/**
 * Digit bone names for each hand.
 */
const HAND_DIGIT_BONES: Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]> = {
  left: HUMAN_ARM_PLAYED_FINGERS.flatMap(
    (name: string): AutoMovieHumanoidBone[] => readHumanDigitBones("left", name),
  ),
  right: HUMAN_ARM_PLAYED_FINGERS.flatMap(
    (name: string): AutoMovieHumanoidBone[] =>
      readHumanDigitBones("right", name),
  ),
};

/**
 * Copy only one hand's digit joints from a posture joint table.
 */
function extractDigits(
  side: AutoMovieHumanSide,
  joints: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of HAND_DIGIT_BONES[side]) {
    const angles = joints[bone];
    if (angles !== undefined) out[bone] = angles;
  }
  return out;
}

/**
 * Exact equality of two arm joint triples (excluding finger maps).
 */
function sameArm(
  a: IAutoMovieMotionHumanArmClearance.IArm,
  b: IAutoMovieMotionHumanArmClearance.IArm,
): boolean {
  return (
    Object.is(a.upper[0], b.upper[0]) &&
    Object.is(a.upper[1], b.upper[1]) &&
    Object.is(a.upper[2], b.upper[2]) &&
    Object.is(a.lower[0], b.lower[0]) &&
    Object.is(a.lower[1], b.lower[1]) &&
    Object.is(a.lower[2], b.lower[2]) &&
    Object.is(a.hand[0], b.hand[0]) &&
    Object.is(a.hand[1], b.hand[1]) &&
    Object.is(a.hand[2], b.hand[2])
  );
}
