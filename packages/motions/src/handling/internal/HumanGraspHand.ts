import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import type { HumanGrasp } from "./HumanGrasp";
import { HumanGraspReach } from "./HumanGraspReach";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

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
export namespace HumanGraspHand {
  /*
   * Prepare a body's hand geometry for wrist goals on changing targets.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The wrist goal, world metres and rest-relative rotation, for a
   * target and a tilt in degrees (0 when absent).
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    target: HumanGrasp.IFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist {
    const fixed: IHand = geometry(body, side);
    return (
      target: HumanGrasp.IFrame,
      tilt: number = 0,
    ): IAutoMovieMotionHumanHand.IWrist => {
      const turn: IAutoMovieQuaternion = fixed.align({
        normal: target.approach,
        forward: target.axis,
      });
      const rotation: IAutoMovieQuaternion = tilted(
        AutoMovieEngineQuaternion.fromAxisAngle(target.approach, tilt),
        turn,
      );
      return cleared(fixed, target, placed(fixed.palm, near(target), rotation));
    };
  }

  /*
   * Prepare a body's hand and one authored target for wrist goals at turns
   * about the target's wrapped axis and tilts about its approach.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter authored: The authored target, fixed through the search.
   * Returns: The wrist goal for a turn and a tilt, degrees; the same as
   * `prepare` on the target turned by `HumanGraspReach.around`.
   */
  export function turns(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    authored: HumanGrasp.IFrame,
  ): (turn: number, tilt: number) => IAutoMovieMotionHumanHand.IWrist {
    const fixed: IHand = geometry(body, side);
    let previous: ITurnsPrevious | undefined;
    return (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist => {
      if (previous === undefined || !Object.is(previous.turn, turn)) {
        const target: HumanGrasp.IFrame = HumanGraspReach.around(
          authored,
          turn,
        );
        const alignment: IAutoMovieQuaternion = fixed.align({
          normal: target.approach,
          forward: target.axis,
        });
        previous = {
          turn,
          target,
          alignment,
          tilt: AutoMovieEngineQuaternion.prepareAxisAngle(target.approach),
          point: near(target),
        };
      }
      return cleared(
        fixed,
        previous.target,
        placed(
          fixed.palm,
          previous.point,
          tilted(previous.tilt(tilt), previous.alignment),
        ),
      );
    };
  }

  /*
   * The tilt about the approach that lays a wrapped part along the power
   * grip's own diagonal across the palm, degrees, signed as `prepare` takes
   * it. In a power grip the handle lies obliquely across the palm, clamped by
   * the hypothenar eminence on the ulnar side and buttressed by the thenar on
   * the radial side, toward the web between the thumb and the index finger
   * (Napier 1956, J Bone Joint Surg 38-B:902; Young 2003, J Anat 202:165).
   * Neither gives an angle, so it is read from the body's own hand: the
   * hypothenar's centre over the fifth metacarpal, midway from the wrist joint
   * to the little finger's knuckle, and the web midway between the thumb's and
   * the index finger's knuckles, the line between them laid on the palm's
   * plane. The tilt carries the grip's forward, along which an untilted grasp
   * lays the wrapped axis, onto that line, its sign the one whose tilted grasp
   * lays a wrapped axis along the line on this hand.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: The tilt, degrees.
   */
  export function oblique(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): number {
    const rest: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, { skeleton: body.skeleton.id, root: null, joints: [] });
    const hand: IAutoMovieResolvedBone = rest.get(`${side}Hand`)!;
    const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hand.worldRotation,
    );
    function local(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(
          rest.get(bone)!.worldPosition,
          hand.worldPosition,
        ),
      );
    }
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
      body,
      side,
      "grip",
      "flat",
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      grip.normal,
    );
    function onPalm(direction: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.addScaled(
          direction,
          normal,
          -AutoMovieEngineVector3.dot(direction, normal),
        ),
      );
    }
    // The wrist joint is the hand bone's origin.
    const hypothenar: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      local(`${side}LittleProximal`),
      0.5,
    );
    const web: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      local(`${side}ThumbProximal`),
      local(`${side}IndexProximal`),
      0.5,
    );
    const line: IAutoMovieVector3 = onPalm(
      AutoMovieEngineVector3.subtract(web, hypothenar),
    );
    const angle: number =
      (Math.acos(
        Math.min(
          1,
          Math.abs(AutoMovieEngineVector3.dot(line, onPalm(grip.forward))),
        ),
      ) *
        180) /
      Math.PI;
    // How nearly a grasp tilted by `tilt` lays the reference's wrapped axis
    // along the line, read in the hand's own frame.
    const laid: (target: HumanGrasp.IFrame, tilt?: number) => IAutoMovieMotionHumanHand.IWrist =
      prepare(body, side);
    function along(tilt: number): number {
      const wrist: IAutoMovieMotionHumanHand.IWrist = laid(REFERENCE, tilt);
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(wrist.rotation, hand.worldRotation),
        ),
        REFERENCE.axis,
      );
      return Math.abs(AutoMovieEngineVector3.dot(onPalm(axis), line));
    }
    return along(angle) >= along(-angle) ? angle : -angle;
  }
}

/*
 * A reference grasp target, any frame serving: `HumanGraspHand.oblique` reads
 * on it which sign of tilt lays a wrapped axis along the palm's diagonal.
 */
const REFERENCE: HumanGrasp.IFrame = {
  point: { x: 0, y: 0, z: 0 },
  approach: { x: 0, y: 0, z: 1 },
  axis: { x: 1, y: 0, z: 0 },
  width: 0,
};

/*
 * The record of `ITurnsPrevious`'s site.
 */
type ITurnsPrevious = {
  turn: number;
  target: HumanGrasp.IFrame;
  alignment: IAutoMovieQuaternion;
  tilt: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>;
  point: IAutoMovieVector3;
};

/*
 * A hand's body-local grasp geometry.
 */
interface IHand {
  /*
   * The flat palm's wrist-local point, metres.
   */
  palm: IAutoMovieVector3;

  /*
   * The grip frame's alignment onto world directions.
   */
  align: ReturnType<typeof alignHumanHandSurface.prepare>;

  /*
   * The four fingers' phalanx capsules, straight as a closure starts them:
   * each core segment's ends as offsets from the wrist joint in the rest
   * frame, which a hand's rotation from rest carries into the world.
   */
  phalanges: readonly IPhalanx[];
}

/*
 * One phalanx's capsule: its core segment's ends from the wrist joint, rest
 * frame, metres, and its radius.
 */
interface IPhalanx {
  a: IAutoMovieVector3;
  b: IAutoMovieVector3;
  radius: number;
}

/*
 * The fingers whose phalanges a grasped bar must clear: the four that wrap it.
 */
const FINGERS: readonly ["Index", "Middle", "Ring", "Little"] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/*
 * Read a hand's flat grip frame, palm point and straight finger phalanges.
 */
function geometry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHand {
  const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    side,
    "grip",
    "flat",
  );
  const palm: IAutoMovieVector3 = HumanHand.offset(
    body,
    side,
    "palm",
    "flat",
  ).point;
  return {
    palm,
    align: alignHumanHandSurface.prepare(grip),
    phalanges: phalangesOf(body, side),
  };
}

/*
 * The four fingers' phalanx capsules on the rest hand, from its wrist joint.
 * A phalanx whose profile declares no capsule adds none: the closure refuses
 * such a body itself.
 */
function phalangesOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IPhalanx[] {
  const bones: AutoMovieHumanoidBone[] = FINGERS.flatMap(
    (digit: "Index" | "Middle" | "Ring" | "Little"): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`),
  );
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const rest: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(
      body,
      { skeleton: body.skeleton.id, root: null, joints: [] },
      undefined,
      new Set<AutoMovieHumanoidBone>([wrist, ...bones]),
    );
  const origin: IAutoMovieVector3 = rest.get(wrist)!.worldPosition;
  const out: IPhalanx[] = [];
  for (const bone of bones) {
    const shape: IAutoMoviePhysicalShape | undefined = body.profile.segments
      .find((s: IAutoMoviePhysicalSegment): boolean => s.bone === bone)
      ?.shapes.find((s: IAutoMoviePhysicalShape): boolean => s.kind === "capsule");
    const placed: IAutoMovieResolvedBone | undefined = rest.get(bone);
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

/*
 * A wrist goal set back along the target's approach by its `clearance`, so
 * no straight finger phalanx lies inside the grasped bar.
 */
function cleared(
  hand: IHand,
  target: HumanGrasp.IFrame,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): IAutoMovieMotionHumanHand.IWrist {
  const back: number = clearance(hand.phalanges, target, wrist);
  return back === 0
    ? wrist
    : {
        point: AutoMovieEngineVector3.addScaled(wrist.point, target.approach, -back),
        rotation: wrist.rotation,
      };
}

/*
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
function clearance(
  phalanges: readonly IPhalanx[],
  target: HumanGrasp.IFrame,
  wrist: IAutoMovieMotionHumanHand.IWrist,
): number {
  if (!(target.width > 0)) return 0;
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
  if (AutoMovieEngineVector3.dot(u, u) < PARALLEL) return 0;
  const bar: number = target.width / 2;
  const spans: (readonly [number, number])[] = [];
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
    const span: readonly [number, number] | undefined = inside(
      u,
      a,
      b,
      phalanx.radius + bar,
    );
    if (span !== undefined) spans.push(span);
  }
  let back: number = 0;
  for (let moved: boolean = true; moved; ) {
    moved = false;
    for (const [from, to] of spans)
      if (back > from && back < to) {
        back = to;
        moved = true;
      }
  }
  return back;
}

/*
 * The open interval of distances `t` at which the point `u t` lies within
 * `reach` of the segment from `a` to `b`, all in one plane; undefined where it
 * never does. Relative to the moving point the segment is fixed, so the set is
 * a stadium crossed by a line: the union of the two end discs' intervals and
 * the band's, where the point projects inside the segment within `reach` of
 * its line.
 */
function inside(
  u: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  reach: number,
): readonly [number, number] | undefined {
  const parts: (readonly [number, number])[] = [];
  const uu: number = AutoMovieEngineVector3.dot(u, u);
  // |u t - c|^2 < reach^2.
  function disc(c: IAutoMovieVector3): void {
    const half: number = AutoMovieEngineVector3.dot(u, c) / uu;
    const rest: number =
      half * half - (AutoMovieEngineVector3.dot(c, c) - reach * reach) / uu;
    if (rest > 0) parts.push([half - Math.sqrt(rest), half + Math.sqrt(rest)]);
  }
  disc(a);
  disc(b);
  const edge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const length: number = AutoMovieEngineVector3.length(edge);
  if (length > 0) {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(edge, 1 / length);
    // Perpendicular offset w t - c from the segment's line, within reach.
    const w: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      u,
      along,
      -AutoMovieEngineVector3.dot(u, along),
    );
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      a,
      along,
      -AutoMovieEngineVector3.dot(a, along),
    );
    const ww: number = AutoMovieEngineVector3.dot(w, w);
    let band: readonly [number, number] | undefined;
    if (ww < PARALLEL)
      band =
        AutoMovieEngineVector3.dot(c, c) < reach * reach
          ? [-Infinity, Infinity]
          : undefined;
    else {
      const half: number = AutoMovieEngineVector3.dot(w, c) / ww;
      const rest: number =
        half * half - (AutoMovieEngineVector3.dot(c, c) - reach * reach) / ww;
      if (rest > 0) band = [half - Math.sqrt(rest), half + Math.sqrt(rest)];
    }
    // The projection (u t - a) . along within [0, length].
    const ua: number = AutoMovieEngineVector3.dot(u, along);
    const aa: number = AutoMovieEngineVector3.dot(a, along);
    let lie: readonly [number, number] | undefined;
    if (Math.abs(ua) < PARALLEL) lie = aa <= 0 && -aa <= length ? [-Infinity, Infinity] : undefined;
    else {
      const t0: number = aa / ua;
      const t1: number = (aa + length) / ua;
      lie = [Math.min(t0, t1), Math.max(t0, t1)];
    }
    if (band !== undefined && lie !== undefined) {
      const from: number = Math.max(band[0], lie[0]);
      const to: number = Math.min(band[1], lie[1]);
      if (from < to) parts.push([from, to]);
    }
  }
  if (parts.length === 0) return undefined;
  return [
    Math.min(...parts.map((p: readonly [number, number]): number => p[0])),
    Math.max(...parts.map((p: readonly [number, number]): number => p[1])),
  ];
}

/*
 * The squared length below which a direction has no component across another.
 */
const PARALLEL: number = 1e-12;

/*
 * The grasped part's near surface: half the width back from the grip point
 * along the approach.
 */
function near(target: HumanGrasp.IFrame): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    target.point,
    AutoMovieEngineVector3.scale(target.approach, target.width / 2),
  );
}

/*
 * The alignment turned by the tilt about the approach, normalized.
 */
function tilted(
  around: IAutoMovieQuaternion,
  turn: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(AutoMovieEngineQuaternion.multiply(around, turn));
}

/*
 * The wrist that puts the palm's point on the near surface at a rotation.
 */
function placed(
  palm: IAutoMovieVector3,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanHand.IWrist {
  return {
    point: AutoMovieEngineVector3.subtract(point, AutoMovieEngineQuaternion.rotateVector(rotation, palm)),
    rotation,
  };
}
