import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { palmExtent } from "../ball-sport/plan-ball-sport/palmExtent";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareHumanHandDirection } from "../hand-kinematics/prepareHumanHandDirection";
import { prepareFacing as humanHandPrepareFacing } from "../hand-placement/human-hand/prepareFacing";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import { prepareHumanFrameWorld } from "../reference-frames/prepareHumanFrameWorld";
import { preparePlaceHumanTargetGrid } from "../target-grid/preparePlaceHumanTargetGrid";
import { CHEER_PUMP } from "./CHEER_PUMP";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";
import { STOP_PLACE } from "./STOP_PLACE";
import { WAVE_PLACE } from "./WAVE_PLACE";
import { bump as gestureSignalBump } from "./gesture-signal/bump";
import { prepareOscillation } from "./gesture-signal/prepareOscillation";
import { PRAYER } from "./gesture-stroke-upright/PRAYER";
import type { PutOffsetKey } from "./gesture-stroke-upright/PutOffsetKey";
import { prepareGestureCurl } from "./prepareGestureCurl";
import { prepareGesturePoint } from "./prepareGesturePoint";
import { prepareGestureTouch } from "./prepareGestureTouch";

/**
 * A hand's goal for an upright body, in its heading frame
 * (`gestureStroke.hand`): where each gesture's hand surface goes, turned which
 * way and in which shape, at a share of its stroke.
 *
 * @param kind The gesture.
 * @param body The body.
 * @param side The hand.
 * @param cycles The stroke's repetitions over its progress.
 * @param region The region a face touch follows.
 * @returns For the stroke's progress, 0 to 1, and the stroke input (its base
 * posture, the extent and the variation of a named place), the hand's goal.
 * @throws {Error} For a gesture that moves no hand.
 */
export function prepareGestureStrokeUpright(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  cycles: number,
  region: IAutoMovieMotionHumanGestureStroke.FaceRegion = "forehead",
): (
  u: number,
  input: IGestureStrokeInput,
) => IAutoMovieMotionHumanGestureStroke.IHand {
  if (kind === "touchFace" || kind === "pushGlasses" || kind === "scratchHead") {
    const touch: ReturnType<typeof prepareGestureTouch> =
      prepareGestureTouch(kind, body, side, cycles, region);
    return (
      u: number,
      input: IGestureStrokeInput,
    ): IAutoMovieMotionHumanGestureStroke.IHand =>
      touch(input, u);
  }
  if (kind === "point") {
    const point: ReturnType<typeof prepareGesturePoint> = prepareGesturePoint(
      body,
      side,
    );
    return (
      _u: number,
      input: IGestureStrokeInput,
    ): IAutoMovieMotionHumanGestureStroke.IHand =>
      point(input);
  }
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const sign: number = side === "left" ? 1 : -1;
  const L: number = m.upperArm + m.forearm;
  // With the shoulders at rest the palm turns beside the thigh and waist.
  // Clear both the thigh and lower-arm spine margin on palmsUp and shrug
  // (including a shrug's approach and return while the shoulders are low).
  const palmOffset: number =
    kind === "palmsUp" || kind === "shrug" ? sign * m.handBreadth * 0.75 : 0;
  // Each heel can project past its palm socket. Share the allowed skin
  // depth across the meeting plane before fitting either arm.
  const offsetFromPlane: number =
    kind === "clap" || kind === "rubHands" || kind === "palmsTogether"
      ? Math.max(0, palmExtent(body, side) - HUMAN_ARM_TRAJECTORY_DEPTH / 2) / L
      : 0;
  const oscillation: ReturnType<typeof prepareOscillation> | undefined =
    kind === "wave" || kind === "fistPump" || kind === "cheer" || kind === "rubHands"
      ? prepareOscillation(cycles)
      : undefined;
  const curl: ReturnType<typeof prepareGestureCurl> | undefined =
    kind === "beckon" ? prepareGestureCurl(kind, cycles) : undefined;
  const turn: number = 2 * Math.PI * cycles;
  const facing: ReturnType<typeof humanHandPrepareFacing> | undefined = prepareFacing();
  function prepareFacing(): ReturnType<typeof humanHandPrepareFacing> | undefined {
    switch (kind) {
      case "raiseHand":
      case "cheer":
      case "stopPalm":
        return humanHandPrepareFacing(side, { fingers: "up", palm: "forward" });
      case "fistPump":
        return humanHandPrepareFacing(side, { fingers: "up", palm: "in" });
      case "palmsUp":
      case "shrug":
        return humanHandPrepareFacing(side, {
          fingers: { between: ["forward", "out"], share: 0.25 },
          palm: "up",
        });
      case "beckon":
        return humanHandPrepareFacing(side, { fingers: "forward", palm: "up" });
      case "clap":
      case "rubHands":
      case "palmsTogether":
        return humanHandPrepareFacing(side, {
          fingers: {
            explicit: PRAYER,
            source: "provisional: everyday-gesture-clap",
          },
          palm: "in",
        });
      case "wave":
      case "thumbsDown":
      case "point":
      case "touchFace":
      case "pushGlasses":
      case "scratchHead":
      case "nod":
      case "shakeHead":
      case "bow":
      case "chinLift":
      case "squareShoulders":
      case "slump":
        return undefined;
    }
  }
  const grid: ReturnType<typeof preparePlaceHumanTargetGrid> =
    preparePlaceHumanTargetGrid(body, side);
  const rotation: ReturnType<typeof prepareRotation> | undefined =
    kind === "wave" || kind === "thumbsDown"
      ? prepareRotation(side)
      : undefined;
  const forwardAt: ReturnType<ReturnType<typeof prepareHumanHandDirection>> | undefined =
    kind === "wave" ? prepareHumanHandDirection(side)("forward") : undefined;
  return (
    u: number,
    input: IGestureStrokeInput,
  ): IAutoMovieMotionHumanGestureStroke.IHand => {
    const frame: IAutoMovieMotionHumanFrame = {
      origin: input.base.root,
      yaw: input.base.yaw,
    };
    const yaw: number = (frame.yaw * Math.PI) / 180;
    const world: ReturnType<typeof prepareHumanFrameWorld> =
      prepareHumanFrameWorld(Math.cos(yaw), Math.sin(yaw));
    function at(x: number, y: number, z: number): IAutoMovieVector3 {
      return world(frame.origin, { x, y, z });
    }
    function dir(x: number, y: number, z: number): IAutoMovieVector3 {
      return world({ x: 0, y: 0, z: 0 }, { x, y, z });
    }
  // A place of the air by its names, in the performer's own frame: the
  // shares times the stature, the half shoulder width and the arm, ahead
  // of the root, which a lowered posture carries down with it. `reach`
  // scales the distance ahead. `named` is the place without its nudge: when
  // given and the repeat varies, the named place's offset is added, so the
  // offset is one value through the stroke whatever the nudge does.
    function put(
    place: IAutoMovieMotionHumanTargetGrid.Place,
    reach: number = 1,
    named?: IAutoMovieMotionHumanTargetGrid.Place,
  ): IAutoMovieVector3 {
      const shares: IAutoMovieMotionHumanTarget.IDefault = grid(place);
      const base: IAutoMovieMotionHumanTarget.IDefault | undefined =
      named === undefined || input.vary === undefined ? undefined : grid(named);
      const varied: IAutoMovieMotionHumanTarget.IDefault | undefined =
      base === undefined ? undefined : input.vary!(base);
      function offset(key: PutOffsetKey): number {
        return base === undefined || varied === undefined
          ? 0
          : (varied[key] ?? 0) - (base[key] ?? 0);
      }
      return at(
        ((shares.lateral ?? 0) + offset("lateral")) * m.shoulderHalfWidth + palmOffset,
        (shares.height + offset("height")) * m.stature,
        (shares.range + offset("range")) * L * reach,
      );
    }
    const wave: number = oscillation?.(u) ?? 0;
    const e: number = input.extent;
    switch (kind) {
      case "wave": {
      // The swing is drawn in the waving hand's own frame, inward first
      // for either hand, so a left wave is the mirror of a right one; the
      // fingers lean with the hand the way it swings.
        const swing: number = 0.06 * e * wave;
        const tilt: number = Math.atan2(swing * L, m.forearm);
        return {
          surface: "palm",
          shape: "flat",
          point: put({ at: WAVE_PLACE, nudge: { out: -swing } }, 1, WAVE_PLACE),
          rotation: rotation!({
            fingers: dir(-sign * Math.sin(tilt), Math.cos(tilt), 0),
            palm: forwardAt!(frame.yaw),
          }),
          out: 0.3,
        };
      }
      case "raiseHand":
      case "cheer": {
      // A raised hand is over the head whatever its extent: the least
      // extent lifts the hand surface one hand's length over the crown, so
      // the wrist stays above it, and the full extent lifts it overhead or
      // there, whichever is higher. A smaller raise bends the elbow; it
      // never lowers the hand past the head. A cheer pumps the fist up on
      // each beat.
        const top: IAutoMovieMotionHumanTarget.IDefault = grid({
          height: "overhead",
          lateral: "shoulder",
          distance: "close",
        });
        const low: number = (m.stature + m.hand) / m.stature;
        const pump: number =
          kind === "cheer"
            ? (CHEER_PUMP * e * Math.max(0, wave) * L) / m.stature
            : 0;
        return {
          surface: kind === "cheer" ? "fist" : "palm",
          shape: kind === "cheer" ? "fist" : "flat",
          point: put({
            type: "explicit",
            explicit: {
              ...top,
              height:
                low + Math.max(0, top.height - low) * Math.min(1, e) + pump,
            },
            source: "the raised hand over the crown",
          }),
          rotation: facing!(frame.yaw),
          out: 0.2,
        };
      }
      case "fistPump": {
      // The fist held at the authored place, the knuckles up and the palm
      // in; the trough of each cycle drops it the authored share of the arm
      // and the crest brings it back, so each pump rises to the held place.
        const pump: IAutoMovieMotionHumanGesture.IParamsPump = input.pump!;
        const held: IAutoMovieVector3 = put(pump.place);
        return {
          surface: "fist",
          shape: "fist",
          point: {
            ...held,
            y: held.y - pump.drop * L * e * Math.max(0, -wave),
          },
          rotation: facing!(frame.yaw),
          out: 0,
        };
      }
      case "stopPalm":
        return {
          surface: "palm",
          shape: "flat",
          point: put(
            { at: STOP_PLACE, nudge: { forward: 0.05 * gestureSignalBump(u) } },
            Math.min(1, e),
            STOP_PLACE,
          ),
          rotation: facing!(frame.yaw),
          out: 0,
        };
      case "thumbsDown":
      // The fist ahead of the chest, the palm outward, so the thumb's side
      // is down. Under a hanging elbow that is half a turn of the forearm;
      // with the elbow out at the shoulder's height the arm itself gives a
      // quarter of it and the forearm turns the other quarter. A straight
      // thumb leans toward the knuckles (55 degrees from the thumb side's
      // own direction on the polygon man), so the knuckles are tipped 45
      // degrees down for the thumb to point down, the forearm sloping
      // down from the raised elbow with them.
        return {
          surface: "fist",
          shape: "fist",
          point: put(
            { height: "chest", lateral: "shoulder", distance: "mid" },
            Math.min(1, e),
          ),
          rotation: rotation!({
            fingers: dir(0, -Math.SQRT1_2, Math.SQRT1_2),
            palm: dir(sign, 0, 0),
          }),
          out: 0,
          elbow: { out: 0.9, up: 0, forward: 0.3 },
        };
      case "palmsUp":
      case "shrug":
        return {
          surface: "palm",
          shape: "flat",
          point: put({
            at: { height: "waist", lateral: "shoulder", distance: "near" },
            nudge: {
              out: 0.15 * e,
              up: 0.03 * e * gestureSignalBump(u),
              forward: 0.15,
            },
          }),
          rotation: facing!(frame.yaw),
          out: 0.2,
        };
      case "beckon":
        return {
          surface: "palm",
          shape: "flat",
          point: put({
            at: { height: "chest", lateral: "inside", distance: "mid" },
            nudge: { up: -0.05, forward: -0.05 },
          }),
          rotation: facing!(frame.yaw),
          out: 0,
          curl: curl!(u, e),
        };
      case "clap":
      case "rubHands":
      case "palmsTogether": {
      // The palms meet ahead of the chest, the fingers up and forward; a
      // clap parts them, a rub slides them opposite ways along the
      // fingers, and palms together stay as they meet.
        const apart: number =
        kind === "clap" ? 0.09 * e * (0.5 + 0.5 * Math.cos(turn * u)) : 0;
        const slide: number = kind === "rubHands" ? sign * 0.03 * e * wave : 0;
        return {
          surface: "palm",
          shape: "flat",
          point: put({
            at: { height: "chest", lateral: "centre", distance: "near" },
            nudge: {
              out: offsetFromPlane + apart,
              up: -0.05 + PRAYER.up * slide,
              forward: 0.21 + PRAYER.forward * slide,
            },
          }),
          rotation: facing!(frame.yaw),
          out: 0.35,
        };
      }
      case "nod":
      case "shakeHead":
      case "bow":
      case "chinLift":
      case "squareShoulders":
      case "slump":
        throw new Error(`The gesture ${kind} moves no hand`);
    }
  };
}
