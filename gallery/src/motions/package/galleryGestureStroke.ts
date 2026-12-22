import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGesture,
  AutoMovieMotionHumanGestureTemplates,
} from "@automovie/motions";

import { FIST_PUMP } from "../../scenes/data/FIST_PUMP";

type Stroke = IAutoMovieMotionHumanGesture.IStroke;

/** A gallery gesture and what a scene changes in it. The gallery states every other number. */
export interface IGalleryGesture {
  kind: IAutoMovieMotionHumanGestureStroke.Kind;

  /** The hand of a one-hand gesture. The right one when absent. */
  hand?: AutoMovieHumanSide;

  /** What a `point` aims at. A place ahead of the chest when absent. */
  target?: IAutoMovieMotionTarget;

  /** The region a `touchFace` reaches. The forehead when absent. */
  region?: IAutoMovieMotionHumanGestureStroke.FaceRegion;

  /** The repetitions. The gallery's count of the gesture when absent. */
  count?: number;

  /** The place and the drop of a `fistPump`. `FIST_PUMP` when absent. */
  pump?: IAutoMovieMotionHumanGesture.IParamsPump;

  /** Seconds the stroke is held. 0.35 when absent. */
  hold?: number;

  /** Degrees of a `bow`. 30 when absent. */
  depth?: number;

  /** Degrees a `stopPalm` turns its hand. None when absent. */
  turn?: number;

  /** An emblem in place of the gesture's own shape. */
  shape?: Extract<
    IAutoMovieMotionHumanHandShape.Emblem,
    | "thumbUp"
    | "ok"
    | "victory"
    | "crossed"
    | "count1"
    | "count2"
    | "count3"
    | "count4"
    | "count5"
    | "snap"
    | "quotes"
  >;
}

/**
 * Pure declarative gesture stroke builder for Gallery scenes and inventory presets.
 * States the gallery's own places, angles and seconds and leaves the phases and
 * operands to `AutoMovieMotionHumanGesture.prepareStroke`.
 */
export function galleryGestureStroke(params: IGalleryGesture): Stroke {
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const sign: number = side === "left" ? 1 : -1;
  const hold: number = params.hold ?? 0.35;
  const count: number = params.count ?? defaultCount(params.kind);
  const shape = params.shape === undefined ? {} : { shape: params.shape };
  const approach = (seconds: number) => ({ approach: seconds, retract: seconds });

  switch (params.kind) {
    case "palmsTogether":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "palmsTogether",
        site: chest(0, -0.05, 0.7),
        hold,
        ...approach(0.35),
      });
    case "point":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "point",
        side,
        target:
          params.target !== undefined
            ? AutoMovieMotionHumanFrame.of({ target: params.target })
            : {
                type: "proportional",
                of: { type: "link", link: "chest" },
                axes: "heading",
                z: { metres: 2.5 },
              },
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "touchFace":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "touchFace",
        side,
        region: params.region ?? "forehead",
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "pushGlasses":
    case "scratchHead":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: params.kind,
        side,
        count,
        cycle: 0.45,
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "nod":
      return AutoMovieMotionHumanGesture.prepareStroke({
        ...AutoMovieMotionHumanGestureTemplates.NODS.affirmative, kind: "nod", count, hold,
      });
    case "shakeHead":
      return AutoMovieMotionHumanGesture.prepareStroke({
        ...AutoMovieMotionHumanGestureTemplates.HEAD_SHAKES.plain, kind: "shakeHead", side, count, hold,
      });
    case "chinLift":
      return AutoMovieMotionHumanGesture.prepareStroke({
        ...AutoMovieMotionHumanGestureTemplates.CHIN_LIFTS.greeting, kind: "chinLift", hold,
      });
    case "bow":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "bow",
        depth: params.depth ?? 30,
        approach: 0.4,
        retract: 0.45,
        hold,
      });
    case "slump":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "slump",
        angles: { chest: [14, 0, 0], head: [10, 0, 0] },
        approach: 0.35,
        hold,
      });
    case "squareShoulders":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "squareShoulders",
        angles: { chest: [-8, 0, 0], leftShoulder: [0, -6, 0], rightShoulder: [0, -6, 0] },
        approach: 0.3,
        hold,
      });
    case "shrug":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "shrug",
        angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] },
        left: chest(1.4, -0.2, 0.85),
        right: chest(-1.4, -0.2, 0.85),
        hold,
        approach: 0.3,
        retract: 0.35,
        ...shape,
      });
    case "palmsUp":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "palmsUp",
        left: chest(1.1, -0.22, 0.9),
        right: chest(-1.1, -0.22, 0.9),
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "clap":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "clap",
        site: chest(0, -0.08, 0.85),
        apart: 0.08,
        count,
        cycle: 0.3,
        hold,
        ...approach(0.3),
        ...shape,
      });
    case "rubHands":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "rubHands",
        site: chest(0, -0.08, 0.85),
        slide: 0.03,
        count,
        cycle: 0.3,
        hold,
        ...approach(0.3),
        ...shape,
      });
    case "cheer":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "cheer",
        from: { left: crown(1.4, 0.12, 0.12), right: crown(-1.4, 0.12, 0.12) },
        to: { left: crown(1.4, 0.02, 0.12), right: crown(-1.4, 0.02, 0.12) },
        count,
        cycle: 0.35,
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "raiseHand":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "raiseHand",
        side,
        at: crown(sign * 1.0, 0.18, 0.12),
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "wave":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "wave",
        side,
        from: waveEnd(sign * 1.4),
        to: waveEnd(sign * 1.9),
        count,
        cycle: 0.32,
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "fistPump": {
      const base = AutoMovieMotionHumanGesture.prepareStroke({
        kind: "fistPump",
        side,
        count,
        hold,
        pump: params.pump ?? FIST_PUMP,
        cycle: 0.35,
        approach: 0.3,
        retract: 0.3,
      });
      const emblem = params.shape;
      if (emblem === undefined) return base;
      const replaced = AutoMovieMotionHumanGesture.emblemPose({
        side,
        emblem,
        at: chest(sign * 0.8, 0, 1),
        hold,
      });
      return {
        clock: base.clock,
        operations: [
          ...base.operations.filter((op) => op.type !== "handShape"),
          ...replaced.operations.filter((op) => op.type === "handSequence"),
        ],
      };
    }
    case "beckon":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "beckon",
        side,
        from: chest(sign * 0.9, 0.02, 1.0),
        to: chest(sign * 0.9, 0.06, 0.72),
        count,
        cycle: 0.32,
        hold,
        ...approach(0.3),
        ...shape,
      });
    case "thumbsDown":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "thumbsDown",
        side,
        at: { ...chest(sign * 0.8, 0, 1.05), pitch: 180 },
        hold,
        ...approach(0.35),
        ...shape,
      });
    case "stopPalm":
      return AutoMovieMotionHumanGesture.prepareStroke({
        kind: "stopPalm",
        side,
        at: { ...chest(sign * 0.9, 0.08, 1.15), ...(params.turn === undefined ? {} : { yaw: params.turn }) },
        hold,
        ...approach(0.35),
        ...shape,
      });
  }
}

/** Play a gallery gesture preset through `AutoMovieMotionHumanEveryday.gesture`. */
export function galleryGesturePreset(params: IGalleryGesture): IAutoMovieMotionHumanPlay {
  return AutoMovieMotionHumanEveryday.gesture(galleryGestureStroke(params));
}

/** A place ahead of the chest: shoulder half-widths aside, metres up, forearms ahead. */
function chest(aside: number, up: number, ahead: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    ...(aside === 0 ? {} : { x: { shares: { shoulderHalfWidth: aside } } }),
    y: { metres: up },
    z: { shares: { forearm: ahead } },
  };
}

/** A place about the crown: shoulder half-widths aside, metres up and ahead. */
function crown(aside: number, up: number, ahead: number): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: "crown" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: aside } },
    y: { metres: up },
    z: { metres: ahead },
  };
}

/** One end of a wave beside the head. */
function waveEnd(aside: number): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: "crown" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: aside } },
    y: { metres: -0.05 },
    z: { shares: { forearm: 0.65 } },
  };
}

function defaultCount(kind: IGalleryGesture["kind"]): number {
  switch (kind) {
    case "wave":
      return 3;
    case "nod":
    case "shakeHead":
    case "beckon":
      return 2;
    case "clap":
      return 4;
    case "bow":
    case "cheer":
    case "chinLift":
    case "fistPump":
    case "palmsTogether":
    case "palmsUp":
    case "point":
    case "pushGlasses":
    case "raiseHand":
    case "rubHands":
    case "scratchHead":
    case "shrug":
    case "slump":
    case "squareShoulders":
    case "stopPalm":
    case "thumbsDown":
    case "touchFace":
      return 1;
  }
}
