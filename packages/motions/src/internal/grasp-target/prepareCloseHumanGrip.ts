import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareHumanGripPhalanges } from "../../internal/body-kinematics/prepareHumanGripPhalanges";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { HUMAN_GRIP_CLOSING } from "../../internal/grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripChain } from "../../internal/grasp/prepareHumanGripChain";
import { prepareHumanGripRestOverlap } from "../../internal/grasp/prepareHumanGripRestOverlap";
import { prepareHumanGripBones } from "../../internal/pickup/prepareHumanGripBones";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * Close a hand's digits on an object. On a box thinner than the digits'
 * phalanges (a phone's case), a palm grip's digits close behind its face away
 * from the palm (`prepareFarFaces`). A thumb that would close from inside the
 * object closes from its base opened instead (`prepareClearThumb`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter kind: The grip kind.
 * Returns: The reader of the closed finger angles of that hand and each closing
 * digit's final gap, metres, at the hand's planned world frame (its wrist joint
 * and its rotation from rest), the object's colliders in the world at the grasp,
 * the digit angles the closure starts from, clinical degrees, the rest hand's
 * when absent, and another hand's phalanges in the world at the grasp, which no
 * digit closes into, none when absent.
 */
export function prepareCloseHumanGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
): (
  hand: IAutoMovieMotionHumanHand.IWrist,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  from?: IAutoMovieMotionHumanPosture["joints"],
  others?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieMotionHumanGrip.ICloseResult {
  const left: boolean = side === "left";
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const neutral: IAutoMovieResolvedBones = preparePoseBones(body, [
    left ? "leftHand" : "rightHand",
    ...WRAPPING.flatMap(
      (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
        bonesOf(digit).slice(0, 2),
    ),
  ])({
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  });
  const rest: IAutoMovieResolvedBone =
    neutral[
      left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!;
  const rows: readonly IRow[] = prepareRows(body, side, kind, neutral);
  // A slab held against the palm keeps the digits behind its far face; a
  // pinch or a hook takes a plate between digits on both its faces, so its
  // far face is where a digit closes (a shoe's heel counter pinched across
  // its wall). The grips that hold an object against the palm are the power
  // grip and the two-hand hold, each hand of which grips as a power grip.
  const faces: ReturnType<typeof prepareFarFaces> | undefined =
    kind === "power" || kind === "two-hand"
      ? prepareFarFaces(
          rest.worldPosition,
          AutoMovieEngineVector3.add(
            rest.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              rest.worldRotation,
              humanHandPrepareOffset(body, side, "palm", "relaxed")().point,
            ),
          ),
          Math.max(
            ...rows.flatMap((row: IRow): number[] => [...row.chain.radii]),
          ),
          body.measure.hand,
        )
      : undefined;
  // A power grip on a bar wraps the bar along its line across the palm
  // (`prepareWrapped`). A thumb that would start inside the part, in any grip,
  // starts from its base opened instead (`prepareClearThumb`), as a grasp
  // planner opens the hand before it closes it (GraspIt! `83a6d4c`,
  // `src/DBase/graspit_db_planner.cpp`, `testGraspDynamic`): a pinch taken
  // from above a flat part, its palm down, rests the thumb below the
  // fingers' pads.
  const palmPoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rest.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      rest.worldRotation,
      humanHandPrepareOffset(body, side, "palm", "flat")().point,
    ),
  );
  const start: (
    moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieMotionHumanPosture["joints"] =
    kind === "power" || kind === "two-hand"
      ? prepareBarStart(body, side, rest)
      : (
          _moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
          from: IAutoMovieMotionHumanPosture["joints"],
        ): IAutoMovieMotionHumanPosture["joints"] => from;
  const barWrap: boolean = kind === "power" || kind === "two-hand";
  return (
    hand: IAutoMovieMotionHumanHand.IWrist,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"] = {},
    others: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [],
  ): IAutoMovieMotionHumanGrip.ICloseResult => {
    // Carry the object into the rest hand's frame: rest = R0 R^-1 (world - W) + P0.
    const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rest.worldRotation,
      AutoMovieEngineQuaternion.inverse(hand.rotation),
    );
    const carried: (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ) => IAutoMovieCurlChainUntilContact.ICollider = (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider => ({
      shape: c.shape,
      frame: {
        position: AutoMovieEngineVector3.add(
          rest.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            carry,
            AutoMovieEngineVector3.subtract(c.frame.position, hand.point),
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(carry, c.frame.rotation),
        ),
      },
    });
    const moved: IAutoMovieCurlChainUntilContact.ICollider[] =
      colliders.map(carried);
    const othersCarried: IAutoMovieCurlChainUntilContact.ICollider[] =
      others.map(carried);
    // Another hand's phalanges are carried into this rest hand's frame as the
    // object is, so no digit closes into them.
    const fixed: IAutoMovieCurlChainUntilContact.ICollider[] = [
      ...moved,
      ...(faces === undefined ? [] : faces(moved)),
      ...othersCarried,
    ];
    const barColliders: IAutoMovieCurlChainUntilContact.ICollider[] = barWrap
      ? findPalmBars(palmPoint, moved)
      : [];
    const barFixed: IAutoMovieCurlChainUntilContact.ICollider[] | undefined =
      barColliders.length > 0 && barColliders.length < moved.length
        ? [...barColliders, ...othersCarried]
        : undefined;
    // Each digit curls in closing order against the object and every digit
    // already closed, its phalanges at the body's own radii, so no finger
    // folds through a neighbour (a ring finger through the middle finger's
    // base, a tucked finger through a closed one).
    let joints: IAutoMovieMotionHumanPosture["joints"] = start(moved, from);
    const gaps: [IAutoMovieMotionHumanGrip.Digit, number][] = [];
    const hasBar: boolean = barColliders.length > 0;
    for (const row of rows) {
      const result: IAutoMovieCurlChainUntilContact.IResult = row.close(
        joints,
        fixed,
        barFixed,
        hasBar,
      );
      joints = written(joints, result.pose);
      if (row.grips) gaps.push([row.digit, result.chains[0]!.gap]);
    }
    return { joints: { ...joints }, gaps: Object.fromEntries(gaps) };
  };
}

/**
 * The digits of a grip kind in the order they curl: the closing ones first, then
 * the tucked ones, whose gaps are no grip's. A grip kind leaves the tucked digits
 * idle, curled after the closing digits until each phalanx meets the object or
 * the digit closes into the palm: a pinch's ring and little fingers left straight
 * reach past the small item into the surface it rests on (a die pinched from a
 * bench put them 26 mm into the bench), so they fold out of the way within the
 * hand.
 */
function prepareRows(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
  neutral: IAutoMovieResolvedBones,
): IRow[] {
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const chainOf: ReturnType<typeof prepareHumanGripChain> =
    prepareHumanGripChain(body, side);
  const closing: readonly IAutoMovieMotionHumanGrip.Digit[] =
    HUMAN_GRIP_CLOSING[kind];
  const digits: readonly IAutoMovieMotionHumanGrip.Digit[] =
    kind === "precision" ? [...closing, "Ring", "Little"] : closing;
  const chained: readonly IChained[] = digits.map(
    (digit: IAutoMovieMotionHumanGrip.Digit): IChained => ({
      digit,
      bones: bonesOf(digit),
      chain: chainOf(digit),
    }),
  );
  return chained.map(({ digit, chain }: IChained, place: number): IRow => {
    const before: readonly IChained[] = chained.slice(0, place);
    const last: IChained | undefined = before.at(-1);
    const previous: IAutoMovieCurlChainUntilContact.IChain | undefined =
      last !== undefined && last.digit === neighbourOf(digit)
        ? last.chain
        : undefined;
    const overlap: IAutoMovieCurlChainUntilContact.IRestOverlap | undefined =
      previous === undefined
        ? undefined
        : prepareHumanGripRestOverlap(chain, previous)(neutral);
    const phalanges: ReturnType<typeof prepareHumanGripPhalanges> =
      prepareHumanGripPhalanges(
        body,
        before.flatMap((one: IChained): AutoMovieHumanoidBone[] => one.bones),
        previous?.bones[0],
        overlap,
      );
    const curl: Curl = prepareCurl(body, chain);
    const missed: Missed =
      digit === "Thumb"
        ? prepareOpened(body, side)
        : kind === "hook" && overlap !== undefined
          ? prepareSpreadHook(body, overlap.bone)
          : (
              _joints: IAutoMovieMotionHumanPosture["joints"],
              _colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
              original: IAutoMovieCurlChainUntilContact.IResult,
            ): IAutoMovieCurlChainUntilContact.IResult => original;
    return {
      digit,
      chain,
      grips: place < closing.length,
      close: (
        joints: IAutoMovieMotionHumanPosture["joints"],
        fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
        barFixed?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
        hasBar?: boolean,
      ): IAutoMovieCurlChainUntilContact.IResult => {
        const priorPhalanges: readonly IAutoMovieCurlChainUntilContact.ICollider[] =
          phalanges(joints);
        let colliders: IAutoMovieCurlChainUntilContact.ICollider[] = [
          ...fixed,
          ...priorPhalanges,
        ];
        let result: IAutoMovieCurlChainUntilContact.IResult = curl(
          joints,
          colliders,
        );
        if (result.chains[0]!.gap < 0)
          result = missed(joints, colliders, result, curl);
        // When a non-handle part (such as a shield board or boss) intersects
        // the open straight finger before MCP/PIP can flex around a grip bar,
        // curl against the palm-seated grip bar(s) first and then validate the
        // curled digit against all colliders. If the curled digit clears the
        // full object, adopt it directly. If non-handle geometry (e.g. a
        // buckler boss) still clips the curled fist, keep the bar-wrapped
        // finger angles for visual grip quality while preserving the true
        // negative full-object gap so grip-choice search still rejects
        // embedded carton/rail orientations.
        let reportedGap: number | undefined;
        if (barFixed !== undefined) {
          const flexions: readonly number[] = result.chains[0]!.flexion;
          const blockedByBody: boolean =
            result.chains[0]!.gap < 0 ||
            (digit !== "Thumb" &&
              chain.bones.length >= 3 &&
              (flexions[1] ?? 0) < 15 &&
              (flexions[2] ?? 0) < 15);
          if (blockedByBody) {
            const barColliders: IAutoMovieCurlChainUntilContact.ICollider[] = [
              ...barFixed,
              ...priorPhalanges,
            ];
            let onBar: IAutoMovieCurlChainUntilContact.IResult = curl(
              joints,
              barColliders,
            );
            if (onBar.chains[0]!.gap < 0)
              onBar = missed(joints, barColliders, onBar, curl);
            if (onBar.chains[0]!.gap >= 0) {
              const verified: IAutoMovieCurlChainUntilContact.IResult = curl(
                written(joints, onBar.pose),
                colliders,
              );
              if (verified.chains[0]!.gap >= 0) {
                result = verified;
              } else {
                reportedGap = result.chains[0]!.gap;
                result = onBar;
                colliders = barColliders;
              }
            }
          }
        }
        // On thin cylindrical shafts/hilts, sequential MCP->PIP->DIP curling
        // can brush the straight distal tip during PIP flexion and freeze DIP
        // near 0 deg. Re-curl with a natural flexor-profundus DIP pre-bend
        // (Landsmeer 1963 / Kamper et al. 2003, DIP ~ 0.65 * PIP) reusing the
        // same prior-digit colliders so the distal phalanx wraps around the
        // shaft without penetration or extra pose reads.
        if (hasBar === true && digit !== "Thumb" && chain.bones.length >= 3) {
          const flexions: readonly number[] = result.chains[0]!.flexion;
          const pipFlex: number = flexions[1] ?? 0;
          const dipFlex: number = flexions[2] ?? 0;
          if (pipFlex >= 35 && dipFlex < 20) {
            const dipBone: AutoMovieHumanoidBone = chain.bones[2]!;
            const priorDip: readonly [number, number, number] =
              joints[dipBone] ?? [0, 0, 0];
            const targetDip: number = Math.min(55, Math.round(0.65 * pipFlex));
            if (targetDip > dipFlex + 5) {
              const seeded: IAutoMovieMotionHumanPosture["joints"] = {
                ...joints,
                [dipBone]: [targetDip, priorDip[1], priorDip[2]],
              };
              const wrapped: IAutoMovieCurlChainUntilContact.IResult = curl(
                seeded,
                colliders,
              );
              if (
                wrapped.chains[0]!.gap >= 0 &&
                (wrapped.chains[0]!.flexion[2] ?? 0) > dipFlex + 5
              ) {
                result = wrapped;
              }
            }
          }
        }
        if (reportedGap !== undefined) {
          const primary = result.chains[0]!;
          return {
            ...result,
            chains: [{ ...primary, gap: reportedGap }, ...result.chains.slice(1)],
          };
        }
        return result;
      },
    };
  });
}

/**
 * The finger beside a finger toward the thumb, none for the index and the thumb.
 */
function neighbourOf(
  digit: IAutoMovieMotionHumanGrip.Digit,
): IAutoMovieMotionHumanGrip.Digit | undefined {
  switch (digit) {
    case "Middle":
      return "Index";
    case "Ring":
      return "Middle";
    case "Little":
      return "Ring";
    case "Index":
    case "Thumb":
      return undefined;
  }
}

/**
 * One digit's curl from given digit angles against given colliders.
 */
function prepareCurl(
  body: IAutoMovieMotionHumanBody,
  chain: IAutoMovieCurlChainUntilContact.IChain,
): Curl {
  const skeleton: string = body.skeleton.id;
  const curl: ReturnType<
    typeof AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    skeleton: body.skeleton,
    chains: [chain],
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
    topology: body.topology,
    resolution: body.poseResolution,
  });
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.IResult =>
    curl(
      {
        skeleton,
        root: null,
        joints: (
          Object.entries(joints) as [
            AutoMovieHumanoidBone,
            readonly [number, number, number],
          ][]
        ).map(
          ([bone, a]): IAutoMovieJointPose => ({
            bone,
            flexion: a[0],
            abduction: a[1],
            twist: a[2],
          }),
        ),
      },
      colliders,
    );
}

/**
 * Digit angles with a pose's written over them.
 */
function written(
  joints: IAutoMovieMotionHumanPosture["joints"],
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture["joints"] {
  return {
    ...joints,
    ...Object.fromEntries(
      pose.joints.map(
        (
          j: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, [number, number, number]] => [
          j.bone,
          [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0],
        ],
      ),
    ),
  };
}

/**
 * The stops beyond each thin slab's far face that the closing digits curl
 * against (`prepareCloseHumanGrip`). A digit wrapping the side of a box thinner
 * than its own phalanx lies with that phalanx's capsule straddling the box's
 * mid-plane, so the capsule reaches past the face away from the palm by its
 * radius less half the thickness (a phone's case and the screen beyond it).
 * The digits of a hand holding a slab against its palm stay on its back and
 * sides, behind the far face: a region beyond that face stops every phalanx
 * where its capsule first meets the face's plane. The far face is the one
 * farther from the wrist. The region is a hand's length thick and reaches
 * a hand's length past the slab's other faces, since no digit reaches farther
 * from the wrist.
 * A slab is a plate: thin across one axis alone. A box no broader than a
 * phalanx across a second axis too (a die, a stick) has no back for the digits
 * to stay on; they pinch or wrap it across its sides, so it gets no stop.
 * A slab is held against the palm only where the palm's centre lies over its
 * broad face, inside the face's outline along its thin axis. Another wall of
 * the object beside the held part (a shoe's heel wall below the pull loop the
 * hand wraps) is no slab the hand holds, and a stop behind it would stand in
 * the digits' path around the held part.
 * Parameter wrist: The rest hand's wrist joint.
 * Parameter palm: The rest hand's palm centre.
 * Parameter radius: The thickest closing phalanx's radius, metres.
 * Parameter hand: The hand's length, metres.
 * Returns: The reader, at the object's colliders in the rest hand's frame, of one
 * stop per box thinner than the phalanx's diameter across exactly one axis
 * whose broad face the palm's centre lies over.
 */
function prepareFarFaces(
  wrist: IAutoMovieVector3,
  palm: IAutoMovieVector3,
  radius: number,
  hand: number,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const thickness: number = hand / 2;
  return (
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.ICollider[] =>
    colliders.flatMap(
      (
        collider: IAutoMovieCurlChainUntilContact.ICollider,
      ): IAutoMovieCurlChainUntilContact.ICollider[] => {
        const shape: IAutoMoviePhysicalShape = collider.shape;
        if (shape.kind !== "box") return [];
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
            collider.frame.rotation,
            shape.transform.rotation,
          );
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          collider.frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            collider.frame.rotation,
            shape.transform.position,
          ),
        );
        // The box's thinnest axis, in its own frame.
        const half: IAutoMovieVector3 = shape.halfExtents;
        const thinX: boolean = half.x <= half.y && half.x <= half.z;
        const thinY: boolean = !thinX && half.y <= half.z;
        const thinZ: boolean = !thinX && !thinY;
        const across: number =
          (half.x < radius ? 1 : 0) +
          (half.y < radius ? 1 : 0) +
          (half.z < radius ? 1 : 0);
        if (across !== 1) return [];
        // The palm's centre in the box's own frame: over the broad face when
        // it lies within the face's outline across both broad axes.
        const over: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(rotation),
          AutoMovieEngineVector3.subtract(palm, centre),
        );
        if (
          (!thinX && Math.abs(over.x) > half.x) ||
          (!thinY && Math.abs(over.y) > half.y) ||
          (!thinZ && Math.abs(over.z) > half.z)
        )
          return [];
        const unit: IAutoMovieVector3 = {
          x: thinX ? 1 : 0,
          y: thinY ? 1 : 0,
          z: thinZ ? 1 : 0,
        };
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rotation,
          unit,
        );
        const far: number =
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(centre, wrist),
            axis,
          ) >= 0
            ? 1
            : -1;
        return [
          {
            shape: {
              ...shape,
              id: `${shape.id}:far`,
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              halfExtents: {
                x: thinX ? thickness : half.x + hand,
                y: thinY ? thickness : half.y + hand,
                z: thinZ ? thickness : half.z + hand,
              },
            },
            frame: {
              position: AutoMovieEngineVector3.add(
                centre,
                AutoMovieEngineVector3.scale(
                  axis,
                  far * ((thinX ? half.x : thinY ? half.y : half.z) + thickness),
                ),
              ),
              rotation,
            },
          },
        ];
      },
    );
}

/** A hook starts with the least change in knuckle abduction that permits
 * closure against the same contacts. Its trial spacing matches the curl's
 * one-degree flexion scan, including both ROM endpoints.
 */
function prepareSpreadHook(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): Missed {
  const range: IRange | null =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
    )?.abduction ?? null;
  if (range === null)
    return (
      _joints: IAutoMovieMotionHumanPosture["joints"],
      _colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
      original: IAutoMovieCurlChainUntilContact.IResult,
    ): IAutoMovieCurlChainUntilContact.IResult => original;
  const { min, max }: IRange = range;
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    original: IAutoMovieCurlChainUntilContact.IResult,
    curl: Curl,
  ): IAutoMovieCurlChainUntilContact.IResult => {
    const [flexion, abduction, twist] = joints[bone] ?? [0, 0, 0];
    for (let step: number = 1; ; ++step) {
      const above: number = Math.min(max, abduction + step);
      const below: number = Math.max(min, abduction - step);
      for (const trial of [above, below]) {
        if (trial === abduction || Math.abs(trial - abduction) <= step - 1)
          continue;
        const result: IAutoMovieCurlChainUntilContact.IResult = curl(
          { ...joints, [bone]: [flexion, trial, twist] },
          colliders,
        );
        if (result.chains[0]!.gap >= 0) return result;
      }
      if (above === max && below === min) return original;
    }
  };
}

/**
 * A power grip's start: the angles wrapped about the bar the palm lies on
 * (`prepareWrapped`), the given ones where it lies on none.
 */
function prepareBarStart(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
): (
  moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const line: ReturnType<typeof prepareBarLine> = prepareBarLine(
    AutoMovieEngineVector3.add(
      rest.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        rest.worldRotation,
        humanHandPrepareOffset(body, side, "palm", "flat")().point,
      ),
    ),
  );
  let wrapped: ReturnType<typeof prepareWrapped> | undefined;
  return (
    moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const bar: IAutoMovieVector3 | undefined = line(moved);
    return bar === undefined
      ? from
      : (wrapped ??= prepareWrapped(body, side, rest))(bar, from);
  };
}

function findPalmBars(
  socket: IAutoMovieVector3,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
): IAutoMovieCurlChainUntilContact.ICollider[] {
  const bars: IAutoMovieCurlChainUntilContact.ICollider[] = [];
  for (const collider of colliders) {
    const { shape, frame } = collider;
    if (shape.kind !== "capsule") continue;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      shape.transform.rotation,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      { x: 0, y: 1, z: 0 },
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        shape.transform.position,
      ),
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      socket,
      centre,
    );
    const along: number = Math.max(
      -shape.halfLength,
      Math.min(shape.halfLength, AutoMovieEngineVector3.dot(offset, axis)),
    );
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.addScaled(offset, axis, -along),
    );
    if (distance <= 2.5 * shape.radius) bars.push(collider);
  }
  return bars;
}

function prepareBarLine(
  socket: IAutoMovieVector3,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieVector3 | undefined {
  return (
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieVector3 | undefined => {
    let nearest: number = Infinity;
    let line: IAutoMovieVector3 | undefined;
    for (const { shape, frame } of colliders) {
      if (shape.kind !== "capsule") continue;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        shape.transform.rotation,
      );
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        { x: 0, y: 1, z: 0 },
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          shape.transform.position,
        ),
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        socket,
        centre,
      );
      const along: number = Math.max(
        -shape.halfLength,
        Math.min(shape.halfLength, AutoMovieEngineVector3.dot(offset, axis)),
      );
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.addScaled(offset, axis, -along),
      );
      if (distance <= 2 * shape.radius && distance < nearest) {
        nearest = distance;
        line = axis;
      }
    }
    return line;
  };
}

/**
 * The start a power grip closes from on a bar: each finger's knuckle abducted
 * so the finger flexes in the plane square to the bar's line across the palm,
 * as the fingers of a hand wrapping a handle laid diagonally across its palm
 * deviate toward the little finger's side to wrap it (Napier 1956, J Bone
 * Joint Surg 38-B:902). The abduction is the signed turn, about the palm's
 * normal, from the finger's direction at the start to the bar's
 * perpendicular nearest it, the turn's sense on the knuckle read from one
 * degree of abduction, within the knuckle's range.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter rest: The rest hand bone, whose frame the line is given in.
 * Returns: The reader, at the bar's line, unit, in the rest hand's frame, and the
 * digit angles the closure would start from, of those angles with each finger's
 * knuckle abducted.
 */
function prepareWrapped(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
): (
  line: IAutoMovieVector3,
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      rest.worldRotation,
      humanHandPrepareOffset(body, side, "grip", "flat")().normal,
    ),
  );
  const onPalm: ReturnType<typeof prepareOnPalm> = prepareOnPalm(normal);
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const index: Knuckle = prepareKnuckle(body, normal, onPalm, bonesOf("Index"));
  const middle: Knuckle = prepareKnuckle(
    body,
    normal,
    onPalm,
    bonesOf("Middle"),
  );
  const ring: Knuckle = prepareKnuckle(body, normal, onPalm, bonesOf("Ring"));
  const little: Knuckle = prepareKnuckle(
    body,
    normal,
    onPalm,
    bonesOf("Little"),
  );
  const left: boolean = side === "left";
  return (
    line: IAutoMovieVector3,
    from: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const square: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(normal, onPalm(line)),
    );
    return left
      ? {
          ...from,
          leftIndexProximal: index(square, from.leftIndexProximal),
          leftMiddleProximal: middle(square, from.leftMiddleProximal),
          leftRingProximal: ring(square, from.leftRingProximal),
          leftLittleProximal: little(square, from.leftLittleProximal),
        }
      : {
          ...from,
          rightIndexProximal: index(square, from.rightIndexProximal),
          rightMiddleProximal: middle(square, from.rightMiddleProximal),
          rightRingProximal: ring(square, from.rightRingProximal),
          rightLittleProximal: little(square, from.rightLittleProximal),
        };
  };
}

/**
 * A direction laid on the palm, unit.
 */
function prepareOnPalm(
  normal: IAutoMovieVector3,
): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        direction,
        normal,
        -AutoMovieEngineVector3.dot(direction, normal),
      ),
    );
}

/**
 * One finger's knuckle abducted until the finger lies square to the bar.
 */
function prepareKnuckle(
  body: IAutoMovieMotionHumanBody,
  normal: IAutoMovieVector3,
  onPalm: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  bones: readonly AutoMovieHumanoidBone[],
): Knuckle {
  const skeleton: string = body.skeleton.id;
  const proximal: AutoMovieHumanoidBone = bones[0]!;
  const intermediate: AutoMovieHumanoidBone = bones[1]!;
  const proximalPlace: number = AutoMovieEngineBoneIndex[proximal];
  const intermediatePlace: number = AutoMovieEngineBoneIndex[intermediate];
  const bound = AutoMovieEngineSkeletonPose.prepareNeutralChildDirection(
    body.poseResolution,
    proximal,
    intermediate,
  );
  let posed: IHumanPoseBones | undefined;
  const range: IRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      proximal,
      body.bones[proximalPlace]?.constraint ?? null,
    )?.abduction;
  function direction(
    at: readonly [number, number, number],
    abduction: number,
  ): IAutoMovieVector3 {
    const placed: IAutoMovieResolvedBones = (posed ??= preparePoseBones(body, [
      proximal,
      intermediate,
    ]))({
      skeleton,
      root: null,
      joints: [
        {
          bone: proximal,
          flexion: at[0],
          abduction,
          twist: at[2],
        },
      ],
    });
    return onPalm(
      AutoMovieEngineVector3.subtract(
        placed[intermediatePlace]!.worldPosition,
        placed[proximalPlace]!.worldPosition,
      ),
    );
  }
  // The signed angle from one palm direction to another about the normal.
  function turn(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (
      (Math.atan2(
        AutoMovieEngineVector3.dot(normal, AutoMovieEngineVector3.cross(a, b)),
        AutoMovieEngineVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  }
  const read: typeof direction = bound === undefined
    ? direction
    : (at, abduction) =>
        onPalm(bound({ flexion: at[0], abduction, twist: at[2] }));
  return (
    square: IAutoMovieVector3,
    at: readonly [number, number, number] = [0, 0, 0],
  ): [number, number, number] => {
    let finger: IAutoMovieVector3 = read(at, at[1]);
    let facing: number = AutoMovieEngineVector3.dot(finger, square);
    // One degree of abduction turns the finger this sense about the normal.
    let observed: number = turn(finger, read(at, at[1] + 1));
    const ambiguity: number = 8 * Number.EPSILON;
    if (bound !== undefined && !(Math.abs(facing) > ambiguity && Math.abs(observed) > ambiguity)) {
      finger = direction(at, at[1]);
      facing = AutoMovieEngineVector3.dot(finger, square);
      observed = turn(finger, direction(at, at[1] + 1));
    }
    const toward: IAutoMovieVector3 =
      facing >= 0 ? square : AutoMovieEngineVector3.scale(square, -1);
    const sense: number = Math.sign(observed) || 1;
    const asked: number = at[1] + sense * turn(finger, toward);
    return [
      at[0],
      range === null || range === undefined
        ? asked
        : Math.min(range.max, Math.max(range.min, asked)),
      at[2],
    ];
  };
}

/**
 * A thumb's closure from its base opened (`prepareClearThumb`).
 */
function prepareOpened(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): Missed {
  const clear: ReturnType<typeof prepareClearThumb> = prepareClearThumb(
    body,
    side,
  );
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    _original: IAutoMovieCurlChainUntilContact.IResult,
    curl: Curl,
  ): IAutoMovieCurlChainUntilContact.IResult => curl(clear(joints), colliders);
}

/**
 * A closure's start with the thumb's base opened: its carpometacarpal joint
 * at the end of its range that carries the thumb back from the palm
 * (retroposition, the low end of its flexion), so a thumb whose start lies
 * inside the object begins clear of it and closes over the fingers.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader, at the digit angles the closure would start from, of those
 * angles with the thumb's base opened.
 */
function prepareClearThumb(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const left: boolean = side === "left";
  const base: AutoMovieHumanoidBone = left
    ? "leftThumbMetacarpal"
    : "rightThumbMetacarpal";
  const flexion: IRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      base,
      body.bones[
        left
          ? AutoMovieEngineBoneIndex.leftThumbMetacarpal
          : AutoMovieEngineBoneIndex.rightThumbMetacarpal
      ]?.constraint ?? null,
    )?.flexion;
  const least: number | undefined = flexion?.min;
  function opened(
    at: readonly [number, number, number] = [0, 0, 0],
  ): [number, number, number] {
    return [least ?? at[0], at[1], at[2]];
  }
  return left
    ? (
        from: IAutoMovieMotionHumanPosture["joints"],
      ): IAutoMovieMotionHumanPosture["joints"] => ({
        ...from,
        leftThumbMetacarpal: opened(from.leftThumbMetacarpal),
      })
    : (
        from: IAutoMovieMotionHumanPosture["joints"],
      ): IAutoMovieMotionHumanPosture["joints"] => ({
        ...from,
        rightThumbMetacarpal: opened(from.rightThumbMetacarpal),
      });
}

/**
 * The fingers a power grip wraps a bar with, whose knuckles `prepareWrapped`
 * turns.
 */
const WRAPPING: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/**
 * A digit of the grip with its phalanges and its chain.
 */
interface IChained {
  digit: IAutoMovieMotionHumanGrip.Digit;
  bones: AutoMovieHumanoidBone[];
  chain: IAutoMovieCurlChainUntilContact.IChain;
}

/**
 * A digit in closing order: its chain, whether its gap is the grip's, and its
 * closure from the angles so far against the colliders of the object, the stops
 * and the other hand.
 */
interface IRow {
  digit: IAutoMovieMotionHumanGrip.Digit;
  chain: IAutoMovieCurlChainUntilContact.IChain;
  grips: boolean;
  close: (
    joints: IAutoMovieMotionHumanPosture["joints"],
    fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    barFixed?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    hasBar?: boolean,
  ) => IAutoMovieCurlChainUntilContact.IResult;
}

/**
 * A joint axis's range, degrees.
 */
interface IRange {
  min: number;
  max: number;
}

/**
 * One digit's curl from given angles against given colliders.
 */
type Curl = (
  joints: IAutoMovieMotionHumanPosture["joints"],
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieCurlChainUntilContact.IResult;

/**
 * A digit's closure after a curl that started inside an obstacle.
 */
type Missed = (
  joints: IAutoMovieMotionHumanPosture["joints"],
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  original: IAutoMovieCurlChainUntilContact.IResult,
  curl: Curl,
) => IAutoMovieCurlChainUntilContact.IResult;

/**
 * One finger's knuckle angles at the bar's perpendicular on the palm.
 */
type Knuckle = (
  square: IAutoMovieVector3,
  at?: readonly [number, number, number],
) => [number, number, number];
