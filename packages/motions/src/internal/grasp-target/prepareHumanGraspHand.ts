import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { IHumanGraspFrame } from "../../internal/grasp/IHumanGraspFrame";
import type { HumanHandAxis } from "../../internal/hand-kinematics/HumanHandAxis";
import {
  prepareHumanHandAlignment,
} from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/*
 * The wrist goal that lays a hand's grip socket on a grasp target: the grip
 * frame aligned with the target's approach and wrapped axis, tilted about the
 * approach, and the palm laid half the grasped width back from the grip point,
 * so a thick part is not entered.
 *
 * A part of some width is a round bar to the fingers that close on it: a
 * cylinder of half its width about its wrapped axis. Where the fingers' own
 * phalanges, straight as a closure starts them, would already lie inside that
 * bar, as a thin bar laid on a short hand's palm puts it across the
 * knuckles, the hand is set back along the approach by the least that clears
 * every finger phalanx's capsule from it (`clearance`), so the fingers wrap
 * the bar from its surface and never close inside it.
 */

/**
 * Prepare a body's hand geometry for wrist goals on changing targets.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter form: A sphere meets the open palm before the fingers wrap.
 * Returns: The wrist goal, world metres and rest-relative rotation, for a
 * target and a tilt in degrees (0 when absent).
 */
export function prepareHumanGraspHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  form: "flat" | "relaxed" = "relaxed",
): (
  target: IHumanGraspFrame,
  tilt?: number,
) => IAutoMovieMotionHumanHand.IWrist {
  const { palm, align, phalanges }: IHumanGraspHandGeometry =
    humanGraspHandGeometry(body, side, form);
  return (
    target: IHumanGraspFrame,
    tilt: number = 0,
  ): IAutoMovieMotionHumanHand.IWrist => {
    // The alignment turned by the tilt about the approach.
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(target.approach)(tilt),
        align({ normal: target.approach, forward: target.axis }),
      ),
    );
    // The wrist that puts the palm's point on the grasped part's near surface,
    // half the width back from the grip point along the approach, set back by
    // what clears every straight finger phalanx from the grasped bar.
    const wrist: IAutoMovieMotionHumanHand.IWrist = {
      point: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(
          target.point,
          AutoMovieEngineVector3.scale(target.approach, target.width / 2),
        ),
        AutoMovieEngineQuaternion.rotateVector(rotation, palm),
      ),
      rotation,
    };
    const back: number = humanGraspHandClearance(phalanges, target, wrist);
    return back === 0
      ? wrist
      : {
          point: AutoMovieEngineVector3.addScaled(
            wrist.point,
            target.approach,
            -back,
          ),
          rotation,
        };
  };
}

/**
 * A hand's body-local grasp geometry.
 */
interface IHumanGraspHandGeometry {
  /**
   * The palm socket the fingers wrap around, in wrist-local metres.
   */
  palm: IAutoMovieVector3;

  /**
   * The grip frame's alignment onto world directions.
   */
  align: (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ) => IAutoMovieQuaternion;

  /**
   * The four fingers' phalanx capsules, straight as a closure starts them:
   * each core segment's ends as offsets from the wrist joint in the rest
   * frame, which a hand's rotation from rest carries into the world.
   */
  phalanges: readonly IHumanGraspHandPhalanx[];
}

/**
 * One phalanx's capsule: its core segment's ends from the wrist joint, rest
 * frame, metres, and its radius.
 */
interface IHumanGraspHandPhalanx {
  a: IAutoMovieVector3;
  b: IAutoMovieVector3;
  radius: number;
}

/**
 * Read the grip frame, palm socket and the approaching straight phalanges.
 */
function humanGraspHandGeometry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  form: "flat" | "relaxed",
): IHumanGraspHandGeometry {
  const grip: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "grip",
    "flat",
  )();
  // A wrapped handle bears inside the palm, clear of the heel that
  // supports a flat hand on a plane.
  const palm: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "palm",
    form,
  )().point;
  return {
    palm,
    align: prepareHumanHandAlignment(grip),
    phalanges: humanGraspHandPhalanges(body, side),
  };
}

/**
 * The four fingers' phalanx capsules on the rest hand, from its wrist joint.
 * A phalanx whose profile declares no capsule adds none: the closure refuses
 * such a body itself.
 */
function humanGraspHandPhalanges(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHumanGraspHandPhalanx[] {
  const fingers: readonly AutoMovieHumanDigit[] =
    side === "left"
      ? ["leftIndex", "leftMiddle", "leftRing", "leftLittle"]
      : ["rightIndex", "rightMiddle", "rightRing", "rightLittle"];
  const bones: AutoMovieHumanoidBone[] = fingers.flatMap(
    (digit: AutoMovieHumanDigit): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(digit),
  );
  const wrist: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  const rest: IAutoMovieResolvedBones = preparePoseBones(body, [
    wrist,
    ...bones,
  ])({ skeleton: body.skeleton.id, root: null, joints: [] });
  const origin: IAutoMovieVector3 =
    rest[AutoMovieEngineBoneIndex[wrist]]!.worldPosition;
  const out: IHumanGraspHandPhalanx[] = [];
  for (const bone of bones) {
    const shape: IAutoMoviePhysicalShape | undefined = body.profile.segments
      .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === bone)
      ?.shapes.find(
        (s: IAutoMoviePhysicalShape): boolean => s.kind === "capsule",
      );
    const placed: IAutoMovieResolvedBone | undefined =
      rest[AutoMovieEngineBoneIndex[bone]];
    if (shape === undefined || shape.kind !== "capsule" || placed === undefined)
      continue;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      placed.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        placed.worldRotation,
        shape.transform.position,
      ),
    );
    const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        placed.worldRotation,
        shape.transform.rotation,
      ),
      { x: 0, y: shape.halfLength, z: 0 },
    );
    out.push({
      a: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(centre, half),
        origin,
      ),
      b: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(centre, half),
        origin,
      ),
      radius: shape.radius,
    });
  }
  return out;
}

/**
 * The least distance, metres, the hand must move back along the approach so
 * every finger phalanx's capsule clears the bar: the cylinder of half the
 * target's width about its wrapped axis through its point. 0 for a part of no
 * width, a flat surface the fingers lie on.
 *
 * In the plane square to the bar's axis, the bar is a point and each capsule
 * a stadium (its core segment widened by its radius plus the bar's); setting
 * the hand back moves the bar's point along the approach's projection by the
 * distance, and the distances that leave the point inside one stadium form an
 * interval, the union of two discs' and one band's, each a quadratic's or a
 * linear inequality's roots. The least distance outside every interval is
 * found by stepping past each interval that holds the current distance, in a
 * fixed order, until none holds it.
 */
function humanGraspHandClearance(
  phalanges: readonly IHumanGraspHandPhalanx[],
  target: IHumanGraspFrame,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): number {
  if (target.width <= 0) return 0;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(target.axis);
  function across(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      v,
      axis,
      -AutoMovieEngineVector3.dot(v, axis),
    );
  }
  // The bar's point relative to the hand moves along `u` per metre set back.
  const u: IAutoMovieVector3 = across(target.approach);
  if (AutoMovieEngineVector3.dot(u, u) < HUMAN_GRASP_HAND_PARALLEL) return 0;
  const bar: number = target.width / 2;
  const inside: IInside = prepareHumanGraspHandInside(u);
  const spans: ISpan[] = [];
  for (const phalanx of phalanges) {
    // The capsule's ends relative to the bar's axis, in the plane across it.
    const a: IAutoMovieVector3 = across(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, phalanx.a),
        ),
        target.point,
      ),
    );
    const b: IAutoMovieVector3 = across(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, phalanx.b),
        ),
        target.point,
      ),
    );
    const span: ISpan | undefined = inside(a, b, phalanx.radius + bar);
    if (span !== undefined) spans.push(span);
  }
  let back: number = 0;
  for (let moved: boolean = true; moved; ) {
    moved = false;
    for (const { low, high } of spans)
      if (back > low && back < high) {
        back = high;
        moved = true;
      }
  }
  return back;
}

/** An open interval of distances. */
interface ISpan {
  low: number;
  high: number;
}

/** Where the moving point lies within `reach` of the segment `a` to `b`. */
type IInside = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  reach: number,
) => ISpan | undefined;

/**
 * Prepare the open interval of distances `t` at which the point `u t` lies
 * within `reach` of the segment from `a` to `b`, all in one plane; undefined
 * where it never does. Relative to the moving point the segment is fixed, so
 * the set is a stadium crossed by a line: the union of the two end discs'
 * intervals and the band's, where the point projects inside the segment within
 * `reach` of its line.
 */
function prepareHumanGraspHandInside(u: IAutoMovieVector3): IInside {
  const uu: number = AutoMovieEngineVector3.dot(u, u);
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    reach: number,
  ): ISpan | undefined => {
    const square: number = reach * reach;
    return united(
      united(crossed(u, uu, a, square), crossed(u, uu, b, square)),
      banded(u, a, b, square),
    );
  };
}

/**
 * Where |u t - c|^2 < square, with `uu` the square of `u`.
 */
function crossed(
  u: IAutoMovieVector3,
  uu: number,
  c: IAutoMovieVector3,
  square: number,
): ISpan | undefined {
  const half: number = AutoMovieEngineVector3.dot(u, c) / uu;
  const rest: number =
    half * half - (AutoMovieEngineVector3.dot(c, c) - square) / uu;
  if (rest <= 0) return undefined;
  const root: number = Math.sqrt(rest);
  return { low: half - root, high: half + root };
}

/**
 * Where the point `u t` projects inside the segment within reach of its line.
 */
function banded(
  u: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  square: number,
): ISpan | undefined {
  const edge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const length: number = AutoMovieEngineVector3.length(edge);
  if (length <= 0) return undefined;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    edge,
    1 / length,
  );
  const ua: number = AutoMovieEngineVector3.dot(u, along);
  const aa: number = AutoMovieEngineVector3.dot(a, along);
  // Perpendicular offset w t - c from the segment's line, within reach.
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(u, along, -ua);
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(a, along, -aa);
  const ww: number = AutoMovieEngineVector3.dot(w, w);
  const band: ISpan | undefined =
    ww < HUMAN_GRASP_HAND_PARALLEL
      ? AutoMovieEngineVector3.dot(c, c) < square
        ? { low: -Infinity, high: Infinity }
        : undefined
      : crossed(w, ww, c, square);
  if (band === undefined) return undefined;
  // The projection (u t - a) . along within [0, length].
  let lie: ISpan;
  if (Math.abs(ua) < HUMAN_GRASP_HAND_PARALLEL) {
    if (aa > 0 || -aa > length) return undefined;
    lie = { low: -Infinity, high: Infinity };
  } else {
    const first: number = aa / ua;
    const second: number = (aa + length) / ua;
    lie = { low: Math.min(first, second), high: Math.max(first, second) };
  }
  const low: number = Math.max(band.low, lie.low);
  const high: number = Math.min(band.high, lie.high);
  return low < high ? { low, high } : undefined;
}

/**
 * The interval over both, or the one there is.
 */
function united(
  a: ISpan | undefined,
  b: ISpan | undefined,
): ISpan | undefined {
  return a === undefined
    ? b
    : b === undefined
      ? a
      : { low: Math.min(a.low, b.low), high: Math.max(a.high, b.high) };
}

/**
 * The squared length below which a direction has no component across another.
 */
const HUMAN_GRASP_HAND_PARALLEL: number = 1e-12;
