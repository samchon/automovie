import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreKinematicsChains,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreSkeletonPose,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
import { prepareHumanGripFrames } from "../../internal/body-kinematics/prepareHumanGripFrames";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { HUMAN_GRIP_CLOSING } from "../../internal/grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripChain } from "../../internal/grasp/prepareHumanGripChain";
import { prepareHumanGripRestOverlap } from "../../internal/grasp/prepareHumanGripRestOverlap";
import { prepareHumanGripBones } from "../../internal/pickup/prepareHumanGripBones";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "../grasp/HUMAN_GRIP_CANDIDATES_CONTACT";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareCuppedFinger } from "./prepareCuppedFinger";
import { prepareThumbOpposition } from "./prepareThumbOpposition";

/**
 * Close a hand's digits on an object. On a box thinner than the digits'
 * phalanges (a phone's case), a palm grip's digits close behind its face away
 * from the palm (`prepareFarFaces`). A palm grip's fingers wrap a bar the palm
 * lies on square to its line (`prepareWrapped`) and spread round a ball it
 * cups (`prepareCupped`). A thumb that would close from inside the object
 * closes from its base opened instead (`prepareClearThumb`). Each closing
 * digit's gap is its gap to the object alone (`prepareObjectGap`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter kind: The grip kind.
 * Parameter target: The object, a selected handle requiring every finger
 * to seat, or another performer's hand.
 * Returns: The reader of the closed finger angles of that hand and each closing
 * digit's final gap to the object, metres, at the hand's planned world frame
 * (its wrist joint and its rotation from rest), the object's colliders in the
 * world at the grasp, the digit angles the closure starts from, clinical
 * degrees, the rest hand's when absent, and another hand's phalanges in the
 * world at the grasp, which no digit closes into, none when absent.
 */
export function prepareCloseHumanGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
  target: "object" | "handle" | "partner" = "object",
): (
  hand: IAutoMovieMotionHumanHand.IWrist,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  from?: IAutoMovieMotionHumanPosture["joints"],
  others?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  purpose?: "contact" | "projection",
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
      left ? AutoMovieCoreBoneIndex.leftHand : AutoMovieCoreBoneIndex.rightHand
    ]!;
  const rows: readonly IRow[] = prepareRows(body, side, kind, neutral);
  // A partner's forearm can look like a bar. The digits must close on
  // the whole offered hand and forearm, preserving every measured gap.
  const barWrap: boolean =
    target !== "partner" && (kind === "power" || kind === "two-hand");
  // A slab held against the palm keeps the digits behind its far face; a
  // pinch or a hook takes a plate between digits on both its faces, so its
  // far face is where a digit closes (a shoe's heel counter pinched across
  // its wall). The grips that hold an object against the palm are the power
  // grip and the two-hand hold, each hand of which grips as a power grip.
  const faces: ReturnType<typeof prepareFarFaces> | undefined =
    barWrap
      ? prepareFarFaces(
          rest.worldPosition,
          AutoMovieCoreVector3.add(
            rest.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(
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
  // (`prepareWrapped`), and on a ball spreads round it (`prepareCupped`).
  // A thumb that would start inside the part, in any grip,
  // starts from its base opened instead (`prepareClearThumb`), as a grasp
  // planner opens the hand before it closes it (GraspIt! `83a6d4c`,
  // `src/DBase/graspit_db_planner.cpp`, `testGraspDynamic`): a pinch taken
  // from above a flat part, its palm down, rests the thumb below the
  // fingers' pads.
  const palmPoint: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    rest.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(
      rest.worldRotation,
      humanHandPrepareOffset(body, side, "palm", "flat")().point,
    ),
  );
  const start: (
    moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieMotionHumanPosture["joints"] =
    barWrap
      ? prepareWrapStart(body, side, rest, neutral)
      : (
          _moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
          from: IAutoMovieMotionHumanPosture["joints"],
        ): IAutoMovieMotionHumanPosture["joints"] => from;
  let oppose: ReturnType<typeof prepareThumbOpposition> | undefined;
  return (
    hand: IAutoMovieMotionHumanHand.IWrist,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"] = {},
    others: readonly IAutoMovieCurlChainUntilContact.ICollider[] = [],
    purpose: "contact" | "projection" = "contact",
  ): IAutoMovieMotionHumanGrip.ICloseResult => {
    // Carry the object into the rest hand's frame: rest = R0 R^-1 (world - W) + P0.
    const carry: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      rest.worldRotation,
      AutoMovieCoreQuaternion.inverse(hand.rotation),
    );
    const carried: (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ) => IAutoMovieCurlChainUntilContact.ICollider = (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ): IAutoMovieCurlChainUntilContact.ICollider => ({
      shape: c.shape,
      ...(c.clearance === undefined ? {} : { clearance: c.clearance }),
      frame: {
        position: AutoMovieCoreVector3.add(
          rest.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(
            carry,
            AutoMovieCoreVector3.subtract(c.frame.position, hand.point),
          ),
        ),
        rotation: AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(carry, c.frame.rotation),
        ),
      },
    });
    const moved: IAutoMovieCurlChainUntilContact.ICollider[] =
      colliders.map(carried);
    // Curl stops in wrist space. Leave one joint-resolution arc at the
    // hand's extent so roundoff on the way back to world space cannot
    // decide which side of a partner's clearance boundary a pad lies on.
    // The world-space check keeps the full requested clearance.
    const othersCarried: IAutoMovieCurlChainUntilContact.ICollider[] =
      others.map((item) => carried(item.clearance === undefined || item.clearance <= 0
        ? item
        : {
            ...item,
            clearance: item.clearance + body.measure.hand * AutoMovieCoreRomTolerance * Math.PI / 180,
          }));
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
    const sphere: number | undefined = joints !== from && moved.length === 1 &&
      moved[0]!.shape.kind === "sphere" ? moved[0]!.shape.radius : undefined;
    const gaps: [IAutoMovieMotionHumanGrip.Digit, number][] = [];
    const inside: Partial<Record<IAutoMovieMotionHumanGrip.Digit, string>> = {};
    const hasBar: boolean = barColliders.length > 0;
    // A digit's gap is to the object alone (`prepareObjectGap`): one stopped
    // on a neighbour, a far stop or the other hand, or curled to its range's
    // end, has not met the object, however near those it lies.
    const solids: AutoMovieCorePhysics.SegmentDistance[] = moved.map(
      (
        c: IAutoMovieCurlChainUntilContact.ICollider,
      ): AutoMovieCorePhysics.SegmentDistance =>
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(c.shape)(
          c.frame,
        ),
    );
    // A curl writes only its own chain. Previous digits keep their frames
    // throughout this closure, including any retry against the bar alone.
    const prior: IAutoMovieCurlChainUntilContact.ICollider[] = [];
    let proximal: number = 0;
    rows.forEach((row: IRow, place: number): void => {
      // Only the immediately adjacent finger shares neutral tissue with
      // the curling one. Earlier neighbours lose that allowance.
      const neighbour = prior[proximal];
      if (row.overlap !== undefined && neighbour !== undefined)
        prior[proximal] = { ...neighbour, restOverlap: row.overlap };
      // A phalanx stops on whatever it first touches (the auto-grasp stopping
      // rule). A digit yet to close still moves every phalanx but its
      // knuckle, the root it turns about, so no closing digit folds through
      // that knuckle (a ring finger through the little finger's). The next
      // finger's knuckle keeps the neutral tissue it shares with this one.
      const waiting: IAutoMovieCurlChainUntilContact.ICollider[] = rows
        .slice(place + 1)
        .flatMap((later: IRow, at: number): IAutoMovieCurlChainUntilContact.ICollider[] => {
          const radius: number = later.chain.radii[0]! -
            (at === 0 && row.ahead !== undefined ? row.ahead.depth : 0);
          return radius > 0 ? [knuckleOf(later, radius)] : [];
        });
      const around: readonly IAutoMovieCurlChainUntilContact.ICollider[] =
        waiting.length === 0 ? fixed : [...fixed, ...waiting];
      const aroundBar: readonly IAutoMovieCurlChainUntilContact.ICollider[] | undefined =
        barFixed === undefined || waiting.length === 0
          ? barFixed
          : [...barFixed, ...waiting];
      const result: IAutoMovieCurlChainUntilContact.IResult = row.close(
        joints,
        around,
        prior,
        aroundBar,
        hasBar,
        sphere,
      );
      const before = joints;
      joints = written(joints, result.pose);
      if (row.placement === undefined) return;
      let frames: IAutoMovieResolvedBones = row.placement.frames(joints);
      if (row.gap !== undefined) {
        let gap = row.gap(frames, solids);
        // Squaring each finger to a diagonal bar can put the next finger
        // against its neighbour before it touches the bar. Try its natural
        // flexion plane with the same neighbour and every obstacle present.
        const base = row.chain.bones[0]!;
        const at = before[base];
        if (target === "handle" && hasBar && row.digit !== "Thumb" &&
            gap > AutoMovieCoreFilmTolerance.RIGID && at !== undefined && at[1] !== 0 &&
            row.chain.bones.every((bone) => from[bone] === undefined)) {
          const neutral: IAutoMovieMotionHumanPosture["joints"] = {
            ...before, [base]: [at[0], 0, at[2]],
          };
          const curled = row.close(neutral, around, prior, aroundBar, hasBar);
          if (curled.chains[0]!.gap >= 0) {
            const posed = written(neutral, curled.pose);
            const resolved = row.placement.frames(posed);
            const distance = row.gap(resolved, solids);
            if (distance >= 0 && distance <= AutoMovieCoreFilmTolerance.RIGID) {
              frames = resolved;
              joints = posed;
              gap = distance;
            }
          }
        }
        // A precision grip closes the thumb first and its pad must oppose the
        // finger pads (`AutoMovieGripKind`: "the thumb pad opposes the finger
        // pads, palm clear"), so no opposing digit is in place yet when the
        // thumb fails. A thumb that starts opened and still ends deeper in
        // any part than the candidate contact give
        // (`HUMAN_GRIP_CANDIDATES_CONTACT`), or misses the gripped bar, needs
        // the saddle joint's remaining turn before the wrist changes. For a
        // grip whose fingers close first, a side wall is an obstacle, never
        // evidence that the thumb reached the bar across the palm, so another
        // thumb start is needed only when the opposing fingers are already in
        // place and clear of the object. A cupped ball can be within the site
        // tolerance and still miss the opposing pad. Use the local
        // correction, keeping the wrist and every other digit fixed.
        const failed: boolean = hasBar
          ? gap < -HUMAN_GRIP_CANDIDATES_CONTACT || gap > AutoMovieCoreFilmTolerance.SITE
          : gap < -HUMAN_GRIP_CANDIDATES_CONTACT ||
            (sphere !== undefined &&
              gap <= AutoMovieCoreFilmTolerance.SITE &&
              gap > AutoMovieCoreVector3.length(row.chain.tip) * AutoMovieCoreRomTolerance * Math.PI / 180);
        const opposed: boolean = gaps.length === 0 ||
          (gaps.every(([, distance]) => distance >= 0) &&
            gaps.some(([, distance]) => distance <= AutoMovieCoreFilmTolerance.SITE));
        if (purpose === "contact" && row.digit === "Thumb" &&
            failed && opposed &&
            row.chain.bones.every((bone) => from[bone] === undefined)) {
          const surfaces = hasBar
            ? solids.filter((_, i) => barColliders.includes(moved[i]!))
            : solids;
          const contact = (oppose ??= prepareThumbOpposition(body, row.chain))((
            start,
            arc,
          ) => {
            const initial: IAutoMovieMotionHumanPosture["joints"] = {
              ...before,
              [start.bone]: [start.flexion ?? 0, start.abduction ?? 0, start.twist ?? 0],
            };
            const closed = row.close(initial, around, prior);
            if (closed.chains[0]!.gap < 0) return undefined;
            const posed = written(initial, closed.pose);
            const resolved = row.placement!.frames(posed);
            const distance = row.gap!(resolved, surfaces);
            if (distance > arc) return undefined;
            const actual = surfaces.length === solids.length ? distance : row.gap!(resolved, solids);
            return actual >= 0 ? { joints: posed, gap: actual } : undefined;
          }, sphere !== undefined);
          if (contact) {
            joints = contact.joints;
            gap = contact.gap;
          }
        }
        gaps.push([row.digit, gap]);
        // A digit inside the object names the shape it lies deepest in.
        if (gap < 0) {
          const final: IAutoMovieResolvedBones = row.placement.frames(joints);
          let deepest: number = Infinity;
          solids.forEach((solid: AutoMovieCorePhysics.SegmentDistance, index: number): void => {
            const depth: number = row.gap!(final, [solid]);
            if (depth < deepest) {
              deepest = depth;
              inside[row.digit] = moved[index]!.shape.id;
            }
          });
        }
      }
      if (place + 1 < rows.length) {
        if (row.overlap !== undefined && neighbour !== undefined)
          prior[proximal] = neighbour;
        proximal = prior.length;
        prior.push(...row.placement.capsules(frames));
      }
    });
    return {
      joints: { ...joints },
      gaps: Object.fromEntries(gaps),
      ...(Object.keys(inside).length === 0 ? {} : { inside }),
    };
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
  const chainOf: ReturnType<typeof prepareHumanGripChain> =
    prepareHumanGripChain(body, side);
  const closing: readonly IAutoMovieMotionHumanGrip.Digit[] =
    HUMAN_GRIP_CLOSING[kind];
  const digits: readonly IAutoMovieMotionHumanGrip.Digit[] =
    kind === "precision" ? [...closing, "Ring", "Little"] : closing;
  const chained: readonly IChained[] = digits.map(
    (digit: IAutoMovieMotionHumanGrip.Digit): IChained => ({
      digit,
      chain: chainOf(digit),
    }),
  );
  return chained.map(({ digit, chain }: IChained, place: number): IRow => {
    const last: IChained | undefined = chained[place - 1];
    const previous: IAutoMovieCurlChainUntilContact.IChain | undefined =
      last !== undefined && last.digit === neighbourOf(digit)
        ? last.chain
        : undefined;
    const overlap: IAutoMovieCurlChainUntilContact.IRestOverlap | undefined =
      previous === undefined
        ? undefined
        : prepareHumanGripRestOverlap(chain, previous)(neutral);
    const grips: boolean = place < closing.length;
    const next: IChained | undefined = chained[place + 1];
    const solid: ReturnType<typeof prepareHumanGripFrames> =
      prepareHumanGripFrames(body, chain.bones);
    const curl: Curl = prepareCurl(body, chain);
    let cup: ReturnType<typeof prepareCuppedFinger> | undefined;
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
      overlap,
      ahead:
        next === undefined || neighbourOf(next.digit) !== digit
          ? undefined
          : prepareHumanGripRestOverlap(chain, next.chain)(neutral),
      // The first digit to close never waits for another.
      knuckle: place === 0
        ? undefined
        : solid.frames({})[AutoMovieCoreBoneIndex[chain.bones[0]!]]!.worldPosition,
      // A tucked digit supplies only obstacles. The last tucked digit
      // has no consumer of its closed pose.
      placement: grips || place + 1 < chained.length ? solid : undefined,
      gap: grips ? prepareObjectGap(chain) : undefined,
      close: (
        joints: IAutoMovieMotionHumanPosture["joints"],
        fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
        priorPhalanges: readonly IAutoMovieCurlChainUntilContact.ICollider[],
        barFixed?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
        hasBar?: boolean,
        sphere?: number,
      ): IAutoMovieCurlChainUntilContact.IResult => {
        let colliders: IAutoMovieCurlChainUntilContact.ICollider[] = [
          ...fixed,
          ...priorPhalanges,
        ];
        const start = sphere === undefined || digit === "Thumb" ? joints
          : (cup ??= prepareCuppedFinger(body, chain))(joints, sphere);
        let result: IAutoMovieCurlChainUntilContact.IResult = curl(start, colliders);
        // A tangent seed may already be inside another finger or miss the
        // sphere on a short ray. Keep the open start available in either case.
        if (start !== joints && (result.chains[0]!.gap < 0 ||
            result.chains[0]!.gap > AutoMovieCoreFilmTolerance.REFINEMENT))
          result = curl(joints, colliders);
        if (result.chains[0]!.gap < 0)
          result = missed(joints, colliders, result, curl);
        // When a non-handle part (such as a shield board or boss) intersects
        // the open straight finger before MCP/PIP can flex around a grip bar,
        // curl against the palm-seated grip bar(s) first and then validate the
        // curled digit against all colliders. If the curled digit clears the
        // full object, adopt it directly. If non-handle geometry (e.g. a
        // buckler boss) still clips the curled fist, keep the bar-wrapped
        // finger angles for visual grip quality; the digit's gap, read on the
        // whole object at those angles (`prepareObjectGap`), stays negative,
        // so grip-choice search still rejects embedded carton/rail
        // orientations.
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
    typeof AutoMovieCoreKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieCoreKinematicsChains.prepareCurlChainUntilContact({
    skeleton: body.skeleton,
    chains: [chain],
    jointAxes: AutoMovieCoreHumanoidJointAxes,
    restFrames: AutoMovieCoreHumanoidRestFrame,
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
 * A digit's knuckle as a solid: the round root of its first phalanx's
 * capsule, at the joint, at a radius.
 */
function knuckleOf(
  row: IRow,
  radius: number,
): IAutoMovieCurlChainUntilContact.ICollider {
  return {
    shape: {
      id: `${row.chain.bones[0]!}:knuckle`,
      material: "skin",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      kind: "sphere",
      radius,
    },
    frame: {
      position: row.knuckle!,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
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
          AutoMovieCoreQuaternion.multiply(
            collider.frame.rotation,
            shape.transform.rotation,
          );
        const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          collider.frame.position,
          AutoMovieCoreQuaternion.rotateVector(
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
        const over: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(rotation),
          AutoMovieCoreVector3.subtract(palm, centre),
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
        const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          rotation,
          unit,
        );
        const far: number =
          AutoMovieCoreVector3.dot(
            AutoMovieCoreVector3.subtract(centre, wrist),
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
              position: AutoMovieCoreVector3.add(
                centre,
                AutoMovieCoreVector3.scale(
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
    AutoMovieCoreKinematics.getConstraint(
      bone,
      body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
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
    for (let step: number = 1;; ++step) {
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
 * (`prepareWrapped`), or spread round the ball it cups (`prepareCupped`), the
 * given ones where it lies on neither. Both turn the same four knuckles
 * (`prepareKnuckles`), bound once, at the first bar or ball.
 */
function prepareWrapStart(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
  neutral: IAutoMovieResolvedBones,
): (
  moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const socket: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    rest.worldPosition,
    AutoMovieCoreQuaternion.rotateVector(
      rest.worldRotation,
      humanHandPrepareOffset(body, side, "palm", "flat")().point,
    ),
  );
  const line: ReturnType<typeof prepareBarLine> = prepareBarLine(socket);
  const ball: ReturnType<typeof prepareBallCentre> = prepareBallCentre(socket);
  let knuckles: IKnuckles | undefined;
  let wrapped: ReturnType<typeof prepareWrapped> | undefined;
  let cupped: ReturnType<typeof prepareCupped> | undefined;
  return (
    moved: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    from: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const bar: IAutoMovieVector3 | undefined = line(moved);
    if (bar !== undefined)
      return (wrapped ??= prepareWrapped(
        (knuckles ??= prepareKnuckles(body, side, rest)),
      ))(bar, from);
    const centre: IAutoMovieVector3 | undefined = ball(moved);
    return centre === undefined
      ? from
      : (cupped ??= prepareCupped(
          (knuckles ??= prepareKnuckles(body, side, rest)),
          neutral,
        ))(centre, from);
  };
}

/**
 * The centre of the ball a power grip's palm cups: of the object's sphere
 * colliders, the one whose centre lies nearest the palm, when the palm lies
 * within the ball's diameter of its centre, as a bar is the one whose core
 * the palm lies within its diameter of (`prepareBarLine`). A grasp lays the
 * open palm on the ball's near surface (`prepareHumanGraspHand`), a radius
 * from its centre.
 * Parameter socket: The rest hand's flat palm point, in the rest hand's frame.
 * Returns: The reader, at the object's colliders in the same frame, of that
 * centre, none where the palm cups no ball.
 */
function prepareBallCentre(
  socket: IAutoMovieVector3,
): (
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieVector3 | undefined {
  return (
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieVector3 | undefined => {
    let nearest: number = Infinity;
    let found: IAutoMovieVector3 | undefined;
    for (const { shape, frame } of colliders) {
      if (shape.kind !== "sphere") continue;
      const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(
          frame.rotation,
          shape.transform.position,
        ),
      );
      const distance: number = AutoMovieCoreVector3.distance(socket, centre);
      if (distance <= 2 * shape.radius && distance < nearest) {
        nearest = distance;
        found = centre;
      }
    }
    return found;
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
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      shape.transform.rotation,
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      rotation,
      { x: 0, y: 1, z: 0 },
    );
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        shape.transform.position,
      ),
    );
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      socket,
      centre,
    );
    const along: number = Math.max(
      -shape.halfLength,
      Math.min(shape.halfLength, AutoMovieCoreVector3.dot(offset, axis)),
    );
    const distance: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.addScaled(offset, axis, -along),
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
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        frame.rotation,
        shape.transform.rotation,
      );
      const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        rotation,
        { x: 0, y: 1, z: 0 },
      );
      const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(
          frame.rotation,
          shape.transform.position,
        ),
      );
      const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        socket,
        centre,
      );
      const along: number = Math.max(
        -shape.halfLength,
        Math.min(shape.halfLength, AutoMovieCoreVector3.dot(offset, axis)),
      );
      const distance: number = AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.addScaled(offset, axis, -along),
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
 * Parameter knuckles: The hand's four knuckles.
 * Returns: The reader, at the bar's line, unit, in the rest hand's frame, and the
 * digit angles the closure would start from, of those angles with each finger's
 * knuckle abducted.
 */
function prepareWrapped(
  knuckles: IKnuckles,
): (
  line: IAutoMovieVector3,
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const { normal, onPalm, fingers }: IKnuckles = knuckles;
  return (
    line: IAutoMovieVector3,
    from: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const square: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(normal, onPalm(line)),
    );
    const turned: IAutoMovieMotionHumanPosture["joints"] = { ...from };
    for (const { bone, knuckle } of fingers)
      turned[bone] = knuckle.square(square, from[bone]);
    return turned;
  };
}

/**
 * The start a power grip closes from on a ball the palm cups: each finger's
 * knuckle abducted so the finger flexes in the plane through the ball's
 * centre, as the fingers of a hand holding a ball spread round it (the
 * power sphere, Cutkosky 1989, IEEE Trans Robot Autom 5(3):269), and as a
 * grasp planner sets a hand's spread before it closes the fingers until
 * contact (GraspIt! `83a6d4c`, `src/DBase/graspit_db_planner.cpp`,
 * `testGraspDynamic`). Each knuckle is abducted about its own axis until the
 * plane its finger flexes in holds the centre (`prepareKnuckle`), within its
 * range. A finger so turned curls along a great circle of the ball, the
 * nearest its phalanges come to the surface; a knuckle at its range's end
 * leaves the plane off the centre by the rest of the turn.
 * Parameter knuckles: The hand's four knuckles.
 * Parameter neutral: The rest hand's bones, the knuckles among them.
 * Returns: The reader, at the ball's centre in the rest hand's frame and the
 * digit angles the closure would start from, of those angles with each
 * finger's knuckle abducted.
 */
function prepareCupped(
  knuckles: IKnuckles,
  neutral: IAutoMovieResolvedBones,
): (
  centre: IAutoMovieVector3,
  from: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture["joints"] {
  const { fingers }: IKnuckles = knuckles;
  const joints: readonly IAutoMovieVector3[] = fingers.map(
    ({ bone }: IKnuckles["fingers"][number]): IAutoMovieVector3 =>
      neutral[AutoMovieCoreBoneIndex[bone]]!.worldPosition,
  );
  return (
    centre: IAutoMovieVector3,
    from: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const turned: IAutoMovieMotionHumanPosture["joints"] = { ...from };
    fingers.forEach(
      ({ bone, knuckle }: IKnuckles["fingers"][number], at: number): void => {
        turned[bone] = knuckle.through(
          AutoMovieCoreVector3.subtract(joints[at]!, centre),
          from[bone],
        );
      },
    );
    return turned;
  };
}

/**
 * The four fingers' knuckles of a hand (`prepareKnuckle`), with the palm's
 * normal and the projection onto the palm a bar's wrap reads directions by.
 */
function prepareKnuckles(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieResolvedBone,
): IKnuckles {
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(
      rest.worldRotation,
      humanHandPrepareOffset(body, side, "grip", "flat")().normal,
    ),
  );
  const onPalm: ReturnType<typeof prepareOnPalm> = prepareOnPalm(normal);
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  return {
    normal,
    onPalm,
    fingers: WRAPPING.map(
      (
        digit: IAutoMovieMotionHumanGrip.Digit,
      ): IKnuckles["fingers"][number] => {
        const bones: AutoMovieHumanoidBone[] = bonesOf(digit);
        return {
          bone: bones[0]!,
          knuckle: prepareKnuckle(body, normal, onPalm, bones),
        };
      },
    ),
  };
}

/**
 * A closing digit's gap to the object alone, metres: the least, over its
 * phalanges, of each one's distance to each of the object's colliders less its
 * radius, each phalanx the core segment the curl reads
 * (`AutoMovieCoreKinematicsChains.prepareCurlChainUntilContact`: a joint to the
 * next, the distal one to its tip), so a digit the curl stopped on the object
 * reads the curl's own gap. A digit stopped on another digit, a far face's stop
 * (`prepareFarFaces`) or the other hand, or curled to its range's end, reads
 * how far it still lies from the object.
 * Parameter chain: The digit's curl chain.
 * Returns: The reader, at the closed digit frames and the object's colliders'
 * segment distances in the rest hand's frame, of the gap; positive while
 * separated, infinite for an object of no colliders.
 */
function prepareObjectGap(
  chain: IAutoMovieCurlChainUntilContact.IChain,
): (
  resolved: IAutoMovieResolvedBones,
  solids: readonly AutoMovieCorePhysics.SegmentDistance[],
) => number {
  const places: readonly number[] = chain.bones.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieCoreBoneIndex[bone],
  );
  return (
    resolved: IAutoMovieResolvedBones,
    solids: readonly AutoMovieCorePhysics.SegmentDistance[],
  ): number => {
    let least: number = Infinity;
    places.forEach((place: number, at: number): void => {
      const from: IAutoMovieResolvedBone = resolved[place]!;
      const next: number | undefined = places[at + 1];
      const to: IAutoMovieVector3 =
        next === undefined
          ? AutoMovieCoreVector3.add(
              from.worldPosition,
              AutoMovieCoreQuaternion.rotateVector(
                from.worldRotation,
                chain.tip,
              ),
            )
          : resolved[next]!.worldPosition;
      const radius: number = chain.radii[at]!;
      for (const distance of solids)
        least = Math.min(least, distance(from.worldPosition, to) - radius);
    });
    return least;
  };
}

/**
 * A direction laid on the palm, unit.
 */
function prepareOnPalm(
  normal: IAutoMovieVector3,
): (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.addScaled(
        direction,
        normal,
        -AutoMovieCoreVector3.dot(direction, normal),
      ),
    );
}

/**
 * One finger's knuckle, abducted until the finger lies square to a bar
 * (`square`) or flexes through a ball's centre (`through`).
 *
 * The knuckle composes its twist, abduction and flexion in that order
 * (`AutoMovieCoreKinematics.prepareJointToQuaternion`), so at a given twist
 * the finger flexes about an axis that its abduction turns, square to it,
 * about another axis fixed in the hand. A bar the palm lies on is wrapped
 * square to its line on the palm, the turn read about the palm's normal. A
 * ball's centre lies a radius below the palm, where the plane the finger
 * flexes in, through its knuckle square to its flexion axis, leaves a plane
 * read off the palm (its normal and the finger's direction on it) by the
 * knuckle's own tilt, enough to pass beside the centre (on a baseball, by
 * 1.4 to 1.6 mm for the index finger and 6 to 7 mm for the ring finger). So
 * `through` reads both axes from the finger's direction at three abductions
 * and at three flexions a degree apart, whose chords cross along the axis
 * they turn about, in its sense. The plane holds the centre where the flexion
 * axis `f` lies square to the line `v` from the centre to the knuckle; turned
 * by an abduction θ about the abduction axis `a`, its part along that line is
 * `cos θ (f · v) + sin θ ((a × f) · v)`, whose root within a quarter turn is
 * the abduction, within the knuckle's range. A line within a contact site's
 * tolerance of the abduction axis (`AutoMovieCoreFilmTolerance.SITE`) puts
 * every such plane within it of the centre, and the knuckle keeps its
 * abduction.
 */
function prepareKnuckle(
  body: IAutoMovieMotionHumanBody,
  normal: IAutoMovieVector3,
  onPalm: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  bones: readonly AutoMovieHumanoidBone[],
): IKnuckle {
  const skeleton: string = body.skeleton.id;
  const proximal: AutoMovieHumanoidBone = bones[0]!;
  const intermediate: AutoMovieHumanoidBone = bones[1]!;
  const proximalPlace: number = AutoMovieCoreBoneIndex[proximal];
  const intermediatePlace: number = AutoMovieCoreBoneIndex[intermediate];
  const bound = AutoMovieCoreSkeletonPose.prepareNeutralChildDirection(
    body.poseResolution,
    proximal,
    intermediate,
  );
  let posed: IHumanPoseBones | undefined;
  const range: IRange | null | undefined =
    AutoMovieCoreKinematics.getConstraint(
      proximal,
      body.bones[proximalPlace]?.constraint ?? null,
    )?.abduction;
  // The finger's direction, from its knuckle to the next joint.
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
    return AutoMovieCoreVector3.subtract(
      placed[intermediatePlace]!.worldPosition,
      placed[proximalPlace]!.worldPosition,
    );
  }
  // The signed angle, degrees, from one direction to another about an axis
  // both lie across.
  function turn(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ): number {
    return (
      (Math.atan2(
        AutoMovieCoreVector3.dot(axis, AutoMovieCoreVector3.cross(a, b)),
        AutoMovieCoreVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  }
  function clamped(
    at: readonly [number, number, number],
    asked: number,
  ): [number, number, number] {
    return [
      at[0],
      range === null || range === undefined
        ? asked
        : Math.min(range.max, Math.max(range.min, asked)),
      at[2],
    ];
  }
  const raw: typeof direction = bound === undefined
    ? direction
    : (at, abduction) => bound({ flexion: at[0], abduction, twist: at[2] });
  return {
    square: (
      square: IAutoMovieVector3,
      at: readonly [number, number, number] = [0, 0, 0],
    ): [number, number, number] => {
      let finger: IAutoMovieVector3 = onPalm(raw(at, at[1]));
      let facing: number = AutoMovieCoreVector3.dot(finger, square);
      // One degree of abduction turns the finger this sense about the normal.
      let observed: number = turn(finger, onPalm(raw(at, at[1] + 1)), normal);
      const ambiguity: number = 8 * Number.EPSILON;
      if (
        bound !== undefined && !(Math.abs(facing) > ambiguity && Math.abs(observed) > ambiguity)
      ) {
        finger = onPalm(direction(at, at[1]));
        facing = AutoMovieCoreVector3.dot(finger, square);
        observed = turn(finger, onPalm(direction(at, at[1] + 1)), normal);
      }
      const toward: IAutoMovieVector3 =
        facing >= 0 ? square : AutoMovieCoreVector3.scale(square, -1);
      const sense: number = Math.sign(observed) || 1;
      return clamped(at, at[1] + sense * turn(finger, toward, normal));
    },
    through: (
      out: IAutoMovieVector3,
      at: readonly [number, number, number] = [0, 0, 0],
    ): [number, number, number] => {
      const finger: IAutoMovieVector3 = raw(at, at[1]);
      // The chords of a turn about an axis cross along it, in the turn's
      // sense, so a positive turn about the abduction axis is a positive
      // abduction.
      const axisOf = (
        before: IAutoMovieVector3,
        after: IAutoMovieVector3,
      ): IAutoMovieVector3 | undefined => {
        const swept: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
          AutoMovieCoreVector3.subtract(finger, before),
          AutoMovieCoreVector3.subtract(after, finger),
        );
        const length: number = AutoMovieCoreVector3.length(swept);
        return length > 0
          ? AutoMovieCoreVector3.scale(swept, 1 / length)
          : undefined;
      };
      const spread: IAutoMovieVector3 | undefined = axisOf(
        raw(at, at[1] - 1),
        raw(at, at[1] + 1),
      );
      const bend: IAutoMovieVector3 | undefined = axisOf(
        raw([at[0] - 1, at[1], at[2]], at[1]),
        raw([at[0] + 1, at[1], at[2]], at[1]),
      );
      const kept: [number, number, number] = [at[0], at[1], at[2]];
      if (spread === undefined || bend === undefined) return kept;
      const across: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        out,
        spread,
        -AutoMovieCoreVector3.dot(out, spread),
      );
      if (
        AutoMovieCoreVector3.length(across) <= AutoMovieCoreFilmTolerance.SITE
      )
        return kept;
      const facing: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.cross(spread, bend),
        out,
      );
      return facing === 0
        ? kept
        : clamped(
            at,
            at[1] +
              (Math.atan(-AutoMovieCoreVector3.dot(bend, out) / facing) * 180) /
                Math.PI,
          );
    },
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
    AutoMovieCoreKinematics.getConstraint(
      base,
      body.bones[
        left
          ? AutoMovieCoreBoneIndex.leftThumbMetacarpal
          : AutoMovieCoreBoneIndex.rightThumbMetacarpal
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
 * A hand's four knuckles, in the rest hand's frame: the palm's normal, the
 * projection onto the palm, and each finger's proximal bone with its knuckle.
 */
interface IKnuckles {
  normal: IAutoMovieVector3;
  onPalm: (direction: IAutoMovieVector3) => IAutoMovieVector3;
  fingers: readonly { bone: AutoMovieHumanoidBone; knuckle: IKnuckle }[];
}

/**
 * A digit of the grip with its phalanges and its chain.
 */
interface IChained {
  digit: IAutoMovieMotionHumanGrip.Digit;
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
  overlap: IAutoMovieCurlChainUntilContact.IRestOverlap | undefined;
  /** The neutral tissue it shares with the next finger, which closes after it. */
  ahead: IAutoMovieCurlChainUntilContact.IRestOverlap | undefined;
  /**
   * The joint its first phalanx turns about, in the rest hand's frame, which
   * no angle of its own moves; none for the digit that closes first.
   */
  knuckle: IAutoMovieVector3 | undefined;
  placement: ReturnType<typeof prepareHumanGripFrames> | undefined;
  gap: ReturnType<typeof prepareObjectGap> | undefined;
  close: (
    joints: IAutoMovieMotionHumanPosture["joints"],
    fixed: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    priorPhalanges: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    barFixed?: readonly IAutoMovieCurlChainUntilContact.ICollider[],
    hasBar?: boolean,
    sphere?: number,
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
 * One finger's knuckle angles, abducted from the given ones (the rest's when
 * absent).
 */
interface IKnuckle {
  /**
   * The angles that lay the finger along a bar's perpendicular on the palm,
   * unit, in the rest hand's frame.
   */
  square: (
    square: IAutoMovieVector3,
    at?: readonly [number, number, number],
  ) => [number, number, number];

  /**
   * The angles that flex the finger through a ball's centre, given by the
   * offset from it to the knuckle, in the rest hand's frame.
   */
  through: (
    out: IAutoMovieVector3,
    at?: readonly [number, number, number],
  ) => [number, number, number];
}
