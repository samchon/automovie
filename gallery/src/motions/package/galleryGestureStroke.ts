import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGesture,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanReach,
  type AutoMovieMotionHumanChainCore,
} from "@automovie/motions";

import { FIST_PUMP } from "../../scenes/data/FIST_PUMP";

type Instant = IAutoMovieMotionHumanGesture.Instant;
type Phase = IAutoMovieMotionHumanGesture.Phase;
type Stroke = IAutoMovieMotionHumanGesture.IStroke;
type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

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
 * Maps high-level gesture parameters to compiler-owned phases and reach/pose/hand operands.
 */
export function galleryGestureStroke(params: IGalleryGesture): Stroke {
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const sign: number = side === "left" ? 1 : -1;
  const hold: number = params.hold ?? 0.35;
  const count: number = params.count ?? defaultCount(params.kind);

  if (params.kind === "palmsTogether") {
    const chestSite: IAutoMovieMotionFrameTarget = {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      y: { metres: -0.05 },
      z: { shares: { forearm: 0.7 } },
    };
    return AutoMovieMotionHumanGesture.prepareStroke({
      kind: "palmsTogether",
      site: chestSite,
      hold,
      approach: 0.35,
      retract: 0.35,
    });
  }

  const shapeOps: IAutoMovieMotionHumanOperand<Instant>[] =
    params.shape === undefined
      ? []
      : twoHanded(params.kind)
        ? [
            emblemSequence("left", params.shape),
            emblemSequence("right", params.shape),
          ]
        : [emblemSequence(side, params.shape)];

  switch (params.kind) {
    case "point": {
      const target: IAutoMovieMotionFrameTarget =
        params.target !== undefined
          ? AutoMovieMotionHumanFrame.of({ target: params.target })
          : {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              z: { metres: 2.5 },
            };
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          AutoMovieMotionHumanReach.point<Instant>({
            side,
            target,
            times: { point: "strokeStart", relax: "end" },
          }),
          ...shapeOps,
        ],
      };
    }
    case "touchFace":
    case "pushGlasses":
    case "scratchHead": {
      const region: AutoMovieHumanoidRegion =
        params.kind === "pushGlasses"
          ? "noseBridge"
          : params.kind === "scratchHead"
            ? side === "left"
              ? "templeLeft"
              : "templeRight"
            : (params.region ?? "forehead");
      return {
        clock: clock(0.35, 0.45, hold, 0.35),
        operations: [
          AutoMovieMotionHumanReach.face<Instant>({
            side,
            region,
            contact: "touch",
            start: "strokeStart",
            end: "retract",
          }),
          ...shapeOps,
        ],
      };
    }
    case "nod":
      return {
        clock: clock(0.2, 0.35 * count, hold, 0.2),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: { head: [14, 0, 0] },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    case "shakeHead":
      return {
        clock: clock(0.2, 0.35 * count, hold, 0.2),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: { head: [0, 0, 16] },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    case "chinLift":
      return {
        clock: clock(0.2, 0.35, hold, 0.25),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: { head: [-15, 0, 0] },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    case "bow": {
      const depth = params.depth ?? 30;
      return {
        clock: clock(0.4, 0.3, hold, 0.45),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: { spine: [depth * 0.55, 0, 0], chest: [depth * 0.45, 0, 0] },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    }
    case "slump":
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: { chest: [14, 0, 0], head: [10, 0, 0] },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    case "squareShoulders":
      return {
        clock: clock(0.3, 0.3, hold, 0.3),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: {
              chest: [-8, 0, 0],
              leftShoulder: [0, -6, 0],
              rightShoulder: [0, -6, 0],
            },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
        ],
      };
    case "shrug":
      return {
        clock: clock(0.3, 0.35, hold, 0.35),
        operations: [
          AutoMovieMotionHumanPose.add<Instant>({
            angles: {
              leftShoulder: [0, 12, 0],
              rightShoulder: [0, 12, 0],
            },
            start: "start",
            end: "end",
            rise: { start: "start", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          }),
          bothPalms(
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: 1.4 } },
              y: { metres: -0.2 },
              z: { shares: { forearm: 0.85 } },
            },
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: -1.4 } },
              y: { metres: -0.2 },
              z: { shares: { forearm: 0.85 } },
            },
          ),
          ...shapeOps,
        ],
      };
    case "palmsUp":
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          bothPalms(
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: 1.1 } },
              y: { metres: -0.22 },
              z: { shares: { forearm: 0.9 } },
            },
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: -1.1 } },
              y: { metres: -0.22 },
              z: { shares: { forearm: 0.9 } },
            },
          ),
          ...shapeOps,
        ],
      };
    case "clap":
    case "rubHands": {
      const meetSite: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: { type: "link", link: "chest" },
        axes: "heading",
        y: { metres: -0.08 },
        z: { shares: { forearm: 0.85 } },
      };
      return {
        clock: clock(0.3, 0.3 * count, hold, 0.3),
        operations: [
          AutoMovieMotionHumanReach.meet<Instant>({
            contact: "palms",
            site: meetSite,
            times: { contact: "strokeStart", release: "retract", back: "end" },
          }),
          ...shapeOps,
        ],
      };
    }
    case "cheer":
      return {
        clock: clock(0.35, 0.35 * count, hold, 0.35),
        operations: [
          bothPalms(
            {
              type: "proportional",
              of: { type: "site", site: "crown" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: 1.4 } },
              y: { metres: 0.12 },
              z: { metres: 0.12 },
            },
            {
              type: "proportional",
              of: { type: "site", site: "crown" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: -1.4 } },
              y: { metres: 0.12 },
              z: { metres: 0.12 },
            },
            params.shape === undefined ? "fist" : "palm",
          ),
          ...(params.shape === undefined
            ? [
                AutoMovieMotionHumanHand.shape<Instant>({
                  side: "left",
                  shape: "fist",
                  start: "strokeStart",
                  end: "retract",
                }),
                AutoMovieMotionHumanHand.shape<Instant>({
                  side: "right",
                  shape: "fist",
                  start: "strokeStart",
                  end: "retract",
                }),
              ]
            : shapeOps),
        ],
      };
    case "raiseHand":
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          oneHand(
            side,
            {
              type: "proportional",
              of: { type: "site", site: "crown" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: sign * 1.0 } },
              y: { metres: 0.18 },
              z: { metres: 0.12 },
            },
            "palm",
          ),
          ...shapeOps,
        ],
      };
    case "wave": {
      const a: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: { type: "site", site: "crown" },
        axes: "heading",
        x: { shares: { shoulderHalfWidth: sign * 1.4 } },
        y: { metres: -0.05 },
        z: { shares: { forearm: 0.65 } },
      };
      const b: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: { type: "site", site: "crown" },
        axes: "heading",
        x: { shares: { shoulderHalfWidth: sign * 1.9 } },
        y: { metres: -0.05 },
        z: { shares: { forearm: 0.65 } },
      };
      return {
        clock: clock(0.35, 0.32 * count, hold, 0.35),
        operations: [oneHandStroke(side, a, b, count, "palm"), ...shapeOps],
      };
    }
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
      return shapeOps.length === 0
        ? base
        : {
            clock: base.clock,
            operations: [
              ...base.operations.filter((op) => op.type !== "handShape"),
              ...shapeOps,
            ],
          };
    }
    case "beckon": {
      const outTarget: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: { type: "link", link: "chest" },
        axes: "heading",
        x: { shares: { shoulderHalfWidth: sign * 0.9 } },
        y: { metres: 0.02 },
        z: { shares: { forearm: 1.0 } },
      };
      const inTarget: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: { type: "link", link: "chest" },
        axes: "heading",
        x: { shares: { shoulderHalfWidth: sign * 0.9 } },
        y: { metres: 0.06 },
        z: { shares: { forearm: 0.72 } },
      };
      return {
        clock: clock(0.3, 0.32 * count, hold, 0.3),
        operations: [oneHandStroke(side, outTarget, inTarget, count, "palm"), ...shapeOps],
      };
    }
    case "thumbsDown":
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          oneHand(
            side,
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: sign * 0.8 } },
              y: { metres: 0.0 },
              z: { shares: { forearm: 1.05 } },
              pitch: 180,
            },
            "fist",
          ),
          ...(params.shape === undefined
            ? [
                AutoMovieMotionHumanHand.shape<Instant>({
                  side,
                  shape: "fist",
                  start: "strokeStart",
                  end: "retract",
                }),
              ]
            : shapeOps),
        ],
      };
    case "stopPalm":
      return {
        clock: clock(0.35, 0.3, hold, 0.35),
        operations: [
          oneHand(
            side,
            {
              type: "proportional",
              of: { type: "link", link: "chest" },
              axes: "heading",
              x: { shares: { shoulderHalfWidth: sign * 0.9 } },
              y: { metres: 0.08 },
              z: { shares: { forearm: 1.15 } },
              ...(params.turn === undefined ? {} : { yaw: params.turn }),
            },
            "palm",
          ),
          ...shapeOps,
        ],
      };
  }
}

/** Play a gallery gesture preset through `AutoMovieMotionHumanEveryday.gesture`. */
export function galleryGesturePreset(params: IGalleryGesture): Play {
  return AutoMovieMotionHumanEveryday.gesture(galleryGestureStroke(params));
}

const CURLED: readonly [number, number, number] = [85, 95, 90];
const OPEN: readonly [number, number, number] = [0, 0, 0];
const THUMB_FOLDED: readonly [number, number, number] = [0, 40, 50];

/** Authored per-digit clinical angles for each emblem hand posture. */
function emblemDigits(
  emblem: NonNullable<IGalleryGesture["shape"]>,
): readonly IAutoMovieMotionHumanHandSequencePose[] {
  const pose = (
    digit: IAutoMovieMotionHumanHandSequencePose["digit"],
    flexion: readonly [number, number, number],
    spread?: number,
  ): IAutoMovieMotionHumanHandSequencePose =>
    spread === undefined ? { type: "pose", digit, flexion } : { type: "pose", digit, flexion, spread };
  switch (emblem) {
    case "thumbUp":
      return [
        pose("thumb", OPEN),
        pose("index", CURLED),
        pose("middle", CURLED),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "ok":
      return [
        pose("thumb", [25, 45, 45]),
        pose("index", [50, 65, 45]),
        pose("middle", OPEN),
        pose("ring", OPEN),
        pose("little", OPEN),
      ];
    case "victory":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN, 10),
        pose("middle", OPEN, -10),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "crossed":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN, -6),
        pose("middle", OPEN, 6),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "count1":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN),
        pose("middle", CURLED),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "count2":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN, 6),
        pose("middle", OPEN, -6),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "count3":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN, 6),
        pose("middle", OPEN),
        pose("ring", OPEN, -6),
        pose("little", CURLED),
      ];
    case "count4":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", OPEN, 6),
        pose("middle", OPEN),
        pose("ring", OPEN),
        pose("little", OPEN, -6),
      ];
    case "count5":
      return [
        pose("thumb", OPEN),
        pose("index", OPEN, 8),
        pose("middle", OPEN),
        pose("ring", OPEN),
        pose("little", OPEN, -8),
      ];
    case "snap":
      return [
        pose("thumb", [25, 35, 35]),
        pose("index", CURLED),
        pose("middle", [55, 65, 35]),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
    case "quotes":
      return [
        pose("thumb", THUMB_FOLDED),
        pose("index", [30, 70, 50]),
        pose("middle", [30, 70, 50]),
        pose("ring", CURLED),
        pose("little", CURLED),
      ];
  }
}

function emblemSequence(
  side: AutoMovieHumanSide,
  emblem: NonNullable<IGalleryGesture["shape"]>,
): IAutoMovieMotionHumanOperand<Instant> {
  const digits = emblemDigits(emblem);
  return AutoMovieMotionHumanHand.sequence<Instant>({
    side,
    start: "start",
    back: "end",
    keys: [
      { time: "strokeStart", digits, stop: true },
      { time: "retract", digits, stop: true },
    ],
  });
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

function twoHanded(kind: IGalleryGesture["kind"]): boolean {
  return (
    kind === "cheer" ||
    kind === "palmsUp" ||
    kind === "shrug" ||
    kind === "clap" ||
    kind === "rubHands" ||
    kind === "palmsTogether"
  );
}

function clock(
  prepare: number,
  stroke: number,
  hold: number,
  retract: number,
): IAutoMovieMotionHumanPhases.ISequence<Phase> {
  return {
    phases: [
      { name: "prepare", length: prepare, fixed: true, event: false },
      { name: "strokeStart", length: stroke, fixed: true },
      { name: "strokeEnd", length: hold, still: true, fixed: true },
      { name: "retract", length: retract, fixed: true },
    ],
  };
}

function oneHand(
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionFrameTarget,
  surface: "palm" | "fist",
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    back: "end",
    stages: [
      {
        type: "goal",
        start: "strokeStart",
        end: "retract",
        goal: { effector: { type: "hand", side, surface }, target, align: "frame" },
      },
    ],
  });
}

function oneHandStroke(
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionFrameTarget,
  to: IAutoMovieMotionFrameTarget,
  count: number,
  surface: "palm" | "fist",
): IAutoMovieMotionHumanOperand<Instant> {
  const goalA: IAutoMovieMotionHumanReach.IStage<Instant> = {
    type: "goal",
    start: "strokeStart",
    goal: { effector: { type: "hand", side, surface }, target: from, align: "frame" },
  };
  const stroke: IAutoMovieMotionHumanReach.IStage<Instant> = {
    type: "stroke",
    start: "strokeStart",
    end: "strokeEnd",
    count,
    stroke: {
      type: "between",
      from: { effector: { type: "hand", side, surface }, target: from, align: "frame" },
      to: { effector: { type: "hand", side, surface }, target: to, align: "frame" },
    },
  };
  const hold: IAutoMovieMotionHumanReach.IStage<Instant> = {
    type: "goal",
    start: "strokeEnd",
    end: "retract",
    goal: { effector: { type: "hand", side, surface }, target: from, align: "frame" },
  };
  return AutoMovieMotionHumanReach.arm<Instant>({
    side,
    back: "end",
    stages: [goalA, stroke, hold],
  });
}

function bothPalms(
  leftTarget: IAutoMovieMotionFrameTarget,
  rightTarget: IAutoMovieMotionFrameTarget,
  surface: "palm" | "fist" = "palm",
): IAutoMovieMotionHumanOperand<Instant> {
  return AutoMovieMotionHumanReach.both<Instant>({
    left: {
      side: "left",
      back: "end",
      stages: [
        {
          type: "goal",
          start: "strokeStart",
          end: "retract",
          goal: { effector: { type: "hand", side: "left", surface }, target: leftTarget, align: "frame" },
        },
      ],
    },
    right: {
      side: "right",
      back: "end",
      stages: [
        {
          type: "goal",
          start: "strokeStart",
          end: "retract",
          goal: { effector: { type: "hand", side: "right", surface }, target: rightTarget, align: "frame" },
        },
      ],
    },
  });
}
