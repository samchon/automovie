import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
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

type Instant = IAutoMovieMotionHumanGesture.Instant;
type Phase = IAutoMovieMotionHumanGesture.Phase;
type Stroke = IAutoMovieMotionHumanGesture.IStroke;
type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

/**
 * Pure declarative gesture stroke builder for Gallery scenes and inventory presets.
 * Maps high-level gesture parameters to compiler-owned phases and reach/pose/hand operands.
 */
export function galleryGestureStroke(
  params: IAutoMovieMotionHumanGesture.IParams,
): Stroke {
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const sign: number = side === "left" ? 1 : -1;
  const hold: number = params.hold ?? 0.35;
  const count: number = Math.max(1, Math.round(params.count ?? defaultCount(params.kind)));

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

  const resolvedShape: IAutoMovieMotionHumanHand.Shape | undefined =
    params.shape === undefined ? undefined : emblemShape(params.shape);
  const shapeOps: IAutoMovieMotionHumanOperand<Instant>[] =
    resolvedShape === undefined
      ? []
      : twoHanded(params.kind)
        ? [
            AutoMovieMotionHumanHand.shape<Instant>({
              side: "left",
              shape: resolvedShape,
              start: "strokeStart",
              end: "retract",
            }),
            AutoMovieMotionHumanHand.shape<Instant>({
              side: "right",
              shape: resolvedShape,
              start: "strokeStart",
              end: "retract",
            }),
          ]
        : [
            AutoMovieMotionHumanHand.shape<Instant>({
              side,
              shape: resolvedShape,
              start: "strokeStart",
              end: "retract",
            }),
          ];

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
      const depth = Math.min(80, Math.max(5, params.depth ?? 30));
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
      // Forearm rises neutrally with knuckles up (+Y) and palm facing inward (-sign X).
      const fistFacing = {
        y: { x: 0, y: 1, z: 0 },
        z: { x: -sign, y: 0, z: 0 },
      };
      const top: IAutoMovieMotionFrameTarget = params.pump
        ? {
            type: "proportional",
            of: { type: "root" },
            axes: "heading",
            x: {
              ...params.pump.place.out,
              ...(params.pump.place.out.metres === undefined
                ? {}
                : { metres: sign * params.pump.place.out.metres }),
              ...(params.pump.place.out.shares === undefined
                ? {}
                : {
                    shares: Object.fromEntries(
                      Object.entries(params.pump.place.out.shares).map(
                        ([key, value]) => [key, sign * value],
                      ),
                    ),
                  }),
            },
            y: params.pump.place.up,
            z: params.pump.place.forward,
            facing: fistFacing,
          }
        : {
            type: "proportional",
            of: { type: "link", link: "chest" },
            axes: "heading",
            x: { shares: { shoulderHalfWidth: sign * 1.1 } },
            y: { metres: 0.15 },
            z: { shares: { forearm: 0.85 } },
            facing: fistFacing,
          };
      const bottom: IAutoMovieMotionFrameTarget = {
        type: "proportional",
        of: top,
        axes: "heading",
        y: { shares: { forearm: -(params.pump?.drop ?? 0.35) } },
        facing: fistFacing,
      };
      return {
        clock: clock(0.3, 0.35 * count, hold, 0.3),
        operations: [
          oneHandStroke(side, top, bottom, count, "fist"),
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
    default:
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
export function galleryGesturePreset(
  params: IAutoMovieMotionHumanGesture.IParams,
): Play {
  return AutoMovieMotionHumanEveryday.gesture(galleryGestureStroke(params));
}

function emblemShape(
  emblem: IAutoMovieMotionHumanHandShape.Emblem,
): IAutoMovieMotionHumanHand.Shape {
  switch (emblem) {
    case "thumbUp":
    case "snap":
      return "fist";
    case "count1":
    case "victory":
    case "quotes":
    case "crossed":
      return "point";
    case "ok":
      return "bridge";
    case "count2":
    case "count3":
    case "count4":
    case "count5":
      return "flat";
  }
}

function defaultCount(kind: IAutoMovieMotionHumanGesture.IParams["kind"]): number {
  switch (kind) {
    case "wave":
      return 3;
    case "nod":
    case "shakeHead":
    case "beckon":
      return 2;
    case "clap":
      return 4;
    default:
      return 1;
  }
}

function twoHanded(kind: IAutoMovieMotionHumanGesture.IParams["kind"]): boolean {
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
