import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieArchetypeBed } from "@automovie/archetypes";

import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Transfer = AutoMovieMotionHumanFloor.IStandingTransfer & AutoMovieMotionHumanFloor.IHip;
type Rise = Parameters<typeof AutoMovieMotionHumanFloor.getUp>[0];
type Sitting = { transfer: Transfer; rise: Rise };
interface IFloorStage {
  lie?: {
    supine?: Transfer;
    prone?: AutoMovieMotionHumanFloor.IStandingTransfer;
    lateralLeft?: AutoMovieMotionHumanFloor.IStandingTransfer;
  };
  still?: Transfer;
  supine?: Transfer;
  turnSeconds?: number;
  logRollSeconds?: number;
  sitOnFloor?: Sitting;
  sitCrossLegged?: Sitting;
  sitSideways?: Sitting;
  getUp?: Rise;
  forwardRoll?: AutoMovieMotionHumanFloor.IRoll;
  backwardRoll?: AutoMovieMotionHumanFloor.IRoll;
  roll?: AutoMovieMotionHumanFloor.IRoll;
  bed?: {
    model: Omit<AutoMovieArchetypeBed.IFramedBedParams, "kind">;
    seed?: number;
    sit: Pick<Parameters<typeof AutoMovieMotionHumanSeatedTransitions.sit>[0], "descent" | "forward" | "settle">;
    lower: number;
    rise: number;
  };
}

/**
 * The floor actions: lying down settles the trunk on the floor and ends the
 * body lying, a rise ends it standing, and each other action reaches the events
 * it publishes in order.
 */
export function floorFeatures(stage: IFloorStage = {}): readonly IMotionFeatureCase[] {
  const a = (): AutoMovieMotionHumanChainCore =>
    AutoMovieMotionHumanChain.subject("a");
  const rise = (route: Rise | undefined, chain: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore =>
    chain.play({
      id: "getUp",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 57, column: 7 },
      ...AutoMovieMotionHumanFloor.getUp(need(route, "Rise needs lead and timed posture route.")),
    });
  return [
    ...(["supine", "prone", "lateralLeft"] as const).map(
      (position): IMotionFeatureCase => ({
        name: `floor-lie-${position}`,
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 64, column: 9 },
        performers: [PERFORMER],
        get composition() {
          const message: string = "Lying down needs stage and hold seconds.";
          return a().play({
            id: "lieDown",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 69, column: 13 },
            ...AutoMovieMotionHumanFloor.lieStill(position === "supine"
              ? { ...need(stage.lie?.supine, message), kind: position }
              : { ...need(stage.lie?.[position], message), kind: position }),
          });
        },
        promises: [
          {
            type: "height",
            bones: TRUNK,
            during: { type: "at", instants: ["settled"] },
            minimum: -0.01,
            maximum: 0.015,
          },
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      name: "floor-lie-still",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 87, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "lieStill",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 92, column: 11 },
          ...AutoMovieMotionHumanFloor.lieStill({ ...need(stage.still, "Lying still needs stage and hold seconds."), kind: "supine" }),
        });
      },
      promises: [{ type: "end", base: "lying" }],
    },
    {
      name: "floor-crawl",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 100, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crawl",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 105, column: 11 },
          ...AutoMovieMotionHumanFloor.crawl({ kind: "knees", count: 3, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 }),
        });
      },
      promises: [
        {
          type: "order",
          instants: ["down", "leftHandLiftoff2", "leftHandLiftoff3"],
        },
      ],
    },
    {
      name: "floor-crawl-down",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 118, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crawlDown",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 123, column: 11 },
          ...AutoMovieMotionHumanFloor.crawlDown({ toPalms: 0.6, settle: 0.8, hold: 0.6 }),
        });
      },
      promises: [{ type: "order", instants: ["palms", "down"] }],
    },
    {
      name: "floor-bear-crawl",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 131, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "bearCrawl",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 136, column: 11 },
          ...AutoMovieMotionHumanFloor.bearCrawl({ count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 }),
        });
      },
      promises: [{ type: "end", base: "crouched" }],
    },
    {
      name: "floor-inchworm",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 144, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "inchworm",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 149, column: 11 },
          ...AutoMovieMotionHumanFloor.inchworm({ count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2, rise: 1 }),
        });
      },
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-on-floor",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 157, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitOnFloor?.rise,
          a().play({
            id: "sitOnFloor",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 163, column: 13 },
            ...AutoMovieMotionHumanFloor.sitOnFloor(need(stage.sitOnFloor, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-cross-legged",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 172, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitCrossLegged?.rise,
          a().play({
            id: "sitCrossLegged",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 178, column: 13 },
            ...AutoMovieMotionHumanFloor.sitCrossLegged(need(stage.sitCrossLegged, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-sideways",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 187, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return rise(stage.sitSideways?.rise,
          a().play({
            id: "sitSideways",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 193, column: 13 },
            ...AutoMovieMotionHumanFloor.sitSideways(need(stage.sitSideways, "Sitting needs transfer and rise timing.").transfer),
          }),
        );
      },
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-get-up",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 202, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return rise(stage.getUp,
          a().play({
            id: "lieDown",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 208, column: 13 },
            ...AutoMovieMotionHumanFloor.lieDown({ ...need(stage.supine, "Lie-down needs stage and kneel seconds."), kind: "supine", from: "standing" }),
          }),
        );
      },
      promises: [
        { type: "order", instants: ["settled", "standing"] },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-forward-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 220, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "forwardRoll",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 225, column: 11 },
          ...AutoMovieMotionHumanFloor.forwardRoll(need(stage.forwardRoll, "Roll needs tuck posture and phase timing.")),
        });
      },
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-backward-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 235, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "backwardRoll",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 240, column: 11 },
          ...AutoMovieMotionHumanFloor.backwardRoll(need(stage.backwardRoll, "Roll needs tuck posture and phase timing.")),
        });
      },
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 250, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "roll",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 255, column: 11 },
          ...AutoMovieMotionHumanFloor.roll({ ...need(stage.roll, "Roll needs tuck posture and phase timing."), direction: "forward" }),
        });
      },
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-crab-walk",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 265, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return a().play({
          id: "crabWalk",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 270, column: 11 },
          ...AutoMovieMotionHumanFloor.crabWalk({ count: 1, lift: 0.04, lower: 1, cycle: 1.2, to: CRAB }),
        });
      },
      promises: [{ type: "order", instants: ["settled", "arrived"] }],
    },
    ...(
      [
        ["one-half-turn", 1],
        ["two-half-turns", 2],
      ] as const
    ).map(
      ([label, halfTurns]): IMotionFeatureCase => ({
        name: `floor-log-roll-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 284, column: 9 },
        performers: [PERFORMER],
        get composition() {
          return lying(a(), stage.supine).play({
            id: "logRoll",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 289, column: 13 },
            ...AutoMovieMotionHumanFloor.logRoll({ type: "halfTurns", toward: "left", halfTurns,
              seconds: need(stage.logRollSeconds, "A log roll needs its duration.") }),
          });
        },
        promises: [
          { type: "order", instants: ["rolling", "rolled", settledBy("logRoll")] },
          trunkOnFloor("logRoll"),
          // An odd count of half turns leaves the chest toward the floor, an
          // even one toward the ceiling, as it lay before the roll.
          chestFaces(halfTurns % 2 === 1 ? "down" : "up", "rolled"),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      name: "floor-log-roll-to-place",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 305, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return lying(a(), stage.supine).play({
          id: "logRoll",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 310, column: 11 },
          ...AutoMovieMotionHumanFloor.logRoll({ type: "to", toward: "left", to: ROLL_TO,
            seconds: need(stage.logRollSeconds, "A log roll needs its duration.") }),
        });
      },
      promises: [
        { type: "order", instants: ["rolling", "rolled", settledBy("logRoll")] },
        {
          type: "meet",
          a: { type: "joint", bone: "hips" },
          b: { type: "world", point: ROLL_TO },
          during: { type: "at", instants: ["rolled"] },
          on: "floor",
        },
        { type: "end", base: "lying" },
      ],
    },
    ...(
      [
        ["supine-to-prone", "prone", "left"],
        ["supine-to-prone-right", "prone", "right"],
        ["supine-to-lateral", "lateralLeft", undefined],
      ] as const
    ).map(
      ([label, to, via]): IMotionFeatureCase => ({
        name: `floor-turn-over-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 335, column: 9 },
        performers: [PERFORMER],
        get composition() {
          return lying(a(), stage.supine).play({
            id: "turnOver",
            location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 340, column: 13 },
            ...AutoMovieMotionHumanFloor.turnOver({ ...(via === undefined ? { to } : { to, via }), stage: need(stage.turnSeconds, "Turn needs stage seconds."), hold: 0.5 }),
          });
        },
        promises: [
          { type: "order", instants: [to, settledBy("turnOver")] },
          ...(to === "lateralLeft" ? [] : [trunkOnFloor("turnOver")]),
          ...(to === "prone" ? [chestFaces("down", settledBy("turnOver"))] : []),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    lieOnSurface(stage.bed),
  ];
}

/**
 * The front of the chest faces the floor or the ceiling at an instant: within a
 * quarter turn of straight down or up, which tells a back from a front.
 */
function chestFaces(
  side: "down" | "up",
  instant: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "aim",
    bone: "chest",
    at: {
      type: "world",
      point: { x: 0, y: side === "down" ? -100 : 100, z: 0 },
    },
    during: { type: "at", instants: [instant] },
    maximum: 90,
  };
}

/** The performer lying on the back at the origin, ready to roll or turn. */
function lying(chain: AutoMovieMotionHumanChainCore, transfer: Transfer | undefined): AutoMovieMotionHumanChainCore {
  return chain.play({
    id: "lieDown",
    location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 380, column: 5 },
    ...AutoMovieMotionHumanFloor.lieDown({ ...need(transfer, "Lie-down needs stage and kneel seconds."), kind: "supine", from: "standing" }),
  });
}

/** The lie on a surface: from its near edge onto the back, and up again. */
function lieOnSurface(input: IFloorStage["bed"]): IMotionFeatureCase {
  function prepare() {
    const { model, seed, sit, lower, rise } = need(input, "Bed transfer needs measured bed, seat timing and both transfer times.");
    const subject = AutoMovieArchetypeBed.create({ ...model, kind: "single" }, seed);
    const bed = AutoMovieMotionHumanObject.prop({
      id: "bed", location: model.location, subject,
      frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      fixed: true,
    });
    const compiler = new AutoMovieCompiler();
    try {
      const reader = requireValue(compiler.model.prepare(subject, { tables: ["site"], sites: ["rightSide"] }));
      const edge = requireValue(reader.read({
        type: "site", id: "rightSide", state: {},
        placement: AutoMovieGeometryTransform.of(bed.frame.position, bed.frame.rotation),
      })).frame;
      const body = captureBody(BODY, model.location);
      const ankle = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "ankleHeight" }));
      const outward = AutoMovieGeometryQuaternion.rotateVector(edge.rotation, { x: 0, y: 0, z: 1 });
      const entry = AutoMovieGeometryTransform.compose(edge, AutoMovieGeometryTransform.of(
        { x: 0, y: 0, z: ankle }, AutoMovieGeometryQuaternion.identity(),
      )).translation;
      const performer = { ...PERFORMER, at: { ...entry, y: 0 }, yaw: AutoMovieGeometryVector3.heading(outward) };
      return { performer, bed, sit, lower, rise };
    } finally {
      compiler.close();
    }
  }
  let prepared: ReturnType<typeof prepare> | undefined;
  function resolve() {
    if (prepared === undefined) prepared = prepare();
    return prepared;
  }
  return {
    name: "floor-lie-on-surface",
    location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 418, column: 5 },
    get performers() { return [resolve().performer]; },
    get props() { return [resolve().bed]; },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "sit",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 425, column: 11 },
          ...AutoMovieMotionHumanSeatedTransitions.sit({ ...resolve().sit, seat: { type: "site", entity: "bed", site: "rightSide" }, hold: 0 }),
        })
        .play({
          id: "lieOnSurface",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 430, column: 11 },
          ...AutoMovieMotionHumanFloor.lieOnSurface({ prop: "bed", edge: "rightSide", rise: false, stage: resolve().lower, position: "supine", hold: 1 }),
        })
        .play({
          id: "riseFromSurface",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 435, column: 11 },
          ...AutoMovieMotionHumanFloor.lieOnSurface({
            prop: "bed",
            edge: "rightSide",
            stage: resolve().rise,
            position: "supine",
            rise: true,
            hold: 1,
          }),
        });
    },
    promises: [
      {
        type: "order",
        instants: [
          { type: "event", subject: "a", event: "lateral", action: "lieOnSurface" },
          { type: "event", subject: "a", event: "supine", action: "lieOnSurface" },
          { type: "event", subject: "a", event: "settled", action: "lieOnSurface" },
        ],
      },
    ],
  };
}

/** The body every floor case plays. */
const BODY: string = "m-average";

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: BODY,
};

/**
 * The arrival of one action. Lying down publishes its own `settled` first, so
 * a bare name would read the lie instead of the action under test.
 */
function settledBy(action: "logRoll" | "turnOver"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: "settled", action };
}

/**
 * The trunk segments with colliders. The chest segment covers the whole rib
 * cage, so the upper chest has none of its own to observe.
 */
const TRUNK: ["hips", "spine", "chest"] = ["hips", "spine", "chest"];

/** The trunk lies on the floor once the body settles, as `lieDown` promises. */
function trunkOnFloor(action: "logRoll" | "turnOver"): IMotionFeaturePromise {
  return {
    type: "height",
    bones: TRUNK,
    during: { type: "at", instants: [settledBy(action)] },
    minimum: -0.01,
    maximum: 0.015,
  };
}

/** A floor point a metre to the performer's left, where a log roll ends. */
const ROLL_TO: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** A floor point behind the performer, for the crab walk. */
const CRAB: IAutoMovieVector3 = { x: 0, y: 0, z: -0.35 };
