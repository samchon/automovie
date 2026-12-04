import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkSurface } from "../../compose/internal/IHumanTrunkSurface";
import { prepareHumanTouchEffectorPad } from "../../internal/touch-placement/prepareHumanTouchEffectorPad";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { gestureSignal } from "./gestureSignal";
import type { gestureStroke } from "./gestureStroke";

/*
 * The hand goals of a gesture that need the posed trunk: pointing along the
 * eye's line and touching the body's own face.
 *
 * - `point`: the index fingertip on the line from the eye on the pointing side to
 *   the target, as people point (Henriques and Crawford 2002, J Neurophysiol
 *   87:1677, found the fingertip placed on the line from the dominant eye; the
 *   side's eye is the provisional choice), at the distance where the arm
 *   reaches with `0.95` of its length (`POINT_REACH`), the fingers along the
 *   line and the palm down.
 * - `touchFace`: the index fingertip, hand flat, on a face region with the palm
 *   toward the face and the fingers up, held, the elbow out by 0.15 of the
 *   upper arm; `pushGlasses` slides it 12 mm up the nose bridge; `scratchHead`
 *   rubs it 15 mm on the head's side four times a second (provisional).
 */
export namespace gestureTouch {
  /*
   * The pointing goal: the fingertip on the eye-to-target line at the arm's
   * reach.
   * Parameter body: The body supplying rig, measure and contact geometry.
   * Parameter side: The hand.
   * Returns: For the instant's inputs, the goal.
   * Without a target.
   */
  export function preparePoint(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (input: gestureStroke.IInput) => IAutoMovieMotionHumanGestureStroke.IHand {
    // A pointing hand's reach and its eye and shoulder reader.
    const reach: number = pointingReach(body, side);
    const resolve: ReturnType<typeof prepareHumanTrunkResolve> =
      prepareHumanTrunkResolve(body, POINT_FRAMES[side]);
    const eyeAt: number = EYE[side];
    const shoulderAt: number = SHOULDER[side];
    const rotation: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation(side);
    return (
      input: gestureStroke.IInput,
    ): IAutoMovieMotionHumanGestureStroke.IHand => {
      if (input.target === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target",
          value: undefined,
          reason: "Pointing needs a target",
          fix: "give the point gesture a target",
        });
      const bones: IAutoMovieResolvedBones = resolve(input.base);
      const eye: IAutoMovieVector3 = bones[eyeAt]!.worldPosition;
      const shoulder: IAutoMovieVector3 = bones[shoulderAt]!.worldPosition;
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(input.target, eye),
      );

      // The point on the line at the reach from the shoulder: |eye + s d - shoulder| = reach.
      const w: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        eye,
        shoulder,
      );
      const b: number = AutoMovieEngineVector3.dot(w, line);
      const c: number = AutoMovieEngineVector3.dot(w, w) - reach * reach;
      const s: number = -b + Math.sqrt(Math.max(0, b * b - c));
      const distance: number = Math.min(
        s,
        AutoMovieEngineVector3.distance(input.target, eye),
      );
      const palm: IAutoMovieVector3 =
        Math.abs(line.y) > STEEP
          ? prepareHumanFramePoint({
              origin: { x: 0, y: 0, z: 0 },
              yaw: input.base.yaw,
            })({ x: 0, y: 0, z: -Math.sign(line.y) })
          : { x: 0, y: -1, z: 0 };
      return {
        surface: "indexTip",
        shape: "point",
        point: AutoMovieEngineVector3.addScaled(eye, line, distance),
        rotation: rotation({ fingers: line, palm }),
        out: 0,
      };
    };
  }

  /*
   * A self-touch goal: the fingertip on a face region, palm toward the face,
   * fingers up.
   * Parameter kind: The self-touch gesture.
   * Parameter body: The body whose profile defines the fingertip.
   * Parameter side: The hand.
   * Parameter cycles: Stroke cycles.
   * Returns: For the instant's inputs and the stroke share in [0, 1], the goal.
   */
  export function prepareTouch(
    kind: TouchKind,
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    cycles: number,
  ): (
    input: gestureStroke.IInput,
    u: number,
  ) => IAutoMovieMotionHumanGestureStroke.IHand {
    // The fingertip's landmark-to-skin padding, metres.
    const pad: number = padding(body, side);
    const rubbing: ReturnType<typeof gestureSignal.prepareOscillation> =
      gestureSignal.prepareOscillation(cycles);
    const rising: ReturnType<typeof gestureSignal.prepareRise> =
      gestureSignal.prepareRise();
    const rotation: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation(side);
    return (
      input: gestureStroke.IInput,
      u: number,
    ): IAutoMovieMotionHumanGestureStroke.IHand => {
      const region: AutoMovieHumanoidRegion = regionOf(
        kind,
        side,
        input.region,
      );
      const surface: IHumanTrunkSurface = prepareHumanTrunkRegion({
        body,
        region,
      })(input.base);
      const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          { x: 0, y: 1, z: 0 },
          AutoMovieEngineVector3.scale(surface.normal, surface.normal.y),
        ),
      );
      const slide: number =
        kind === "pushGlasses"
          ? 0.012 * rising(u)
          : kind === "scratchHead"
            ? 0.015 * rubbing(u)
            : 0;
      return {
        surface: "indexTip",
        shape: "flat",
        point: AutoMovieEngineVector3.addScaled(
          AutoMovieEngineVector3.addScaled(surface.point, surface.normal, pad),
          up,
          slide,
        ),
        rotation: rotation({
          fingers: up,
          palm: AutoMovieEngineVector3.scale(surface.normal, -1),
        }),
        out: TOUCH_OUT,
      };
    };
  }

  /*
   * Distance from the material fingertip landmark to its own collision surface.
   * Parameter body: The body whose profile defines the fingertip.
   * Parameter side: The touching hand.
   * Returns: The landmark-to-skin padding, metres.
   */
  export function padding(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): number {
    return prepareHumanTouchEffectorPad(body, side)({
      surface: "indexTip",
      shape: "flat",
    });
  }
}

/*
 * The alternatives of `TouchKind`'s site.
 */
type TouchKind = "touchFace" | "pushGlasses" | "scratchHead";

/*
 * A pointing hand reads its eye and shoulder, without evaluating other limbs.
 */
const POINT_FRAMES: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]>
> = {
  left: ["leftEye", "leftUpperArm"],
  right: ["rightEye", "rightUpperArm"],
};

/*
 * A hand's eye bone, by the side.
 */
const EYE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftEye,
  right: AutoMovieEngineBoneIndex.rightEye,
};

/*
 * A hand's shoulder bone, by the side.
 */
const SHOULDER: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperArm,
  right: AutoMovieEngineBoneIndex.rightUpperArm,
};

/*
 * The pointing reach from the shoulder to the fingertip: `POINT_REACH` of the
 * arm plus the point shape's index-tip offset from the wrist.
 */
function pointingReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const tip: number = AutoMovieEngineVector3.length(
    HumanHand.prepareOffset(body, side, "indexTip", "point")().point,
  );
  return POINT_REACH * (body.measure.upperArm + body.measure.forearm) + tip;
}

/*
 * The share of the arm (upper arm and forearm) a pointing arm extends to:
 * nearly straight, as people point at a distant target with an almost fully
 * extended arm (Herbort and Kunde 2016, J Exp Psychol Hum Percept Perform
 * 42:78, Exp. 1, Fig. 3); the study gives no extension in numbers, so the share
 * is short of straight only by what keeps the elbow off its end stop.
 */
const POINT_REACH: number = 0.95;

/*
 * The vertical component of a pointing line past which palm down has no meaning
 * and the palm turns back or forward instead (provisional: about 64 degrees
 * from the horizontal).
 */
const STEEP: number = 0.9;

/*
 * The outward elbow hint of a hand touching the face, a share of the upper arm
 * (provisional: read from no measured source).
 */
const TOUCH_OUT: number = 0.15;

/*
 * The face region a self-touch kind touches: the nose bridge for `pushGlasses`,
 * the hand's temple for `scratchHead`, the asked one otherwise.
 */
function regionOf(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  side: AutoMovieHumanSide,
  asked: AutoMovieHumanoidRegion,
): AutoMovieHumanoidRegion {
  return kind === "pushGlasses"
    ? "noseBridge"
    : kind === "scratchHead"
      ? side === "left"
        ? "templeLeft"
        : "templeRight"
      : asked;
}
