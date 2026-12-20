import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieArchetypeBed } from "@automovie/archetypes";

import type {
  IAutoMovieMotionPerformance,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { FamilyCaseKit } from "../FamilyCaseKit";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The floor actions: lying down settles the trunk on the floor and ends the
 * body lying, a rise ends it standing, and each other action reaches the events
 * it publishes in order.
 */
export function floorFeatures(): readonly IMotionFeatureCase[] {
  const a = (): AutoMovieMotionHumanChainCore =>
    AutoMovieMotionHumanChain.subject("a");
  const rise = (chain: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore =>
    chain.play({
      id: "getUp",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 35, column: 7 },
      ...AutoMovieMotionHumanFloor.getUp({}),
    });
  return [
    ...(["supine", "prone", "lateralLeft"] as const).map(
      (position): IMotionFeatureCase => ({
        name: `floor-lie-${position}`,
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 42, column: 9 },
        performers: [PERFORMER],
        composition: a().play({
          id: "lieDown",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 46, column: 11 },
          ...AutoMovieMotionHumanFloor.lieDown({ kind: position }),
        }),
        promises: [
          {
            type: "height",
            bones: ["hips", "spine", "chest", "upperChest"],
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
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 63, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "lieStill",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 67, column: 9 },
        ...AutoMovieMotionHumanFloor.lieStill({ kind: "supine" }),
      }),
      promises: [{ type: "end", base: "lying" }],
    },
    {
      name: "floor-crawl",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 74, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "crawl",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 78, column: 9 },
        ...AutoMovieMotionHumanFloor.crawl({ count: 3 }),
      }),
      promises: [
        {
          type: "order",
          instants: ["down", "leftHandLiftoff2", "leftHandLiftoff3"],
        },
      ],
    },
    {
      name: "floor-crawl-down",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 90, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "crawlDown",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 94, column: 9 },
        ...AutoMovieMotionHumanFloor.crawlDown({ toPalms: 0.6, settle: 0.8, hold: 0.6 }),
      }),
      promises: [{ type: "order", instants: ["palms", "down"] }],
    },
    {
      name: "floor-bear-crawl",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 101, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "bearCrawl",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 105, column: 9 },
        ...AutoMovieMotionHumanFloor.bearCrawl({ count: 2 }),
      }),
      promises: [{ type: "end", base: "crouched" }],
    },
    {
      name: "floor-inchworm",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 112, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "inchworm",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 116, column: 9 },
        ...AutoMovieMotionHumanFloor.inchworm({ count: 2 }),
      }),
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-on-floor",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 123, column: 7 },
      performers: [PERFORMER],
      composition: rise(
        a().play({
          id: "sitOnFloor",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 128, column: 11 },
          ...AutoMovieMotionHumanFloor.sitOnFloor({}),
        }),
      ),
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-cross-legged",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 136, column: 7 },
      performers: [PERFORMER],
      composition: rise(
        a().play({
          id: "sitCrossLegged",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 141, column: 11 },
          ...AutoMovieMotionHumanFloor.sitCrossLegged({}),
        }),
      ),
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-sideways",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 149, column: 7 },
      performers: [PERFORMER],
      composition: rise(
        a().play({
          id: "sitSideways",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 154, column: 11 },
          ...AutoMovieMotionHumanFloor.sitSideways({}),
        }),
      ),
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-get-up",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 162, column: 7 },
      performers: [PERFORMER],
      composition: rise(
        a().play({
          id: "lieDown",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 167, column: 11 },
          ...AutoMovieMotionHumanFloor.lieDown({ kind: "supine", hold: 0.5 }),
        }),
      ),
      promises: [
        { type: "order", instants: ["settled", "standing"] },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-forward-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 178, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "forwardRoll",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 182, column: 9 },
        ...AutoMovieMotionHumanFloor.forwardRoll({}),
      }),
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-backward-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 191, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "backwardRoll",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 195, column: 9 },
        ...AutoMovieMotionHumanFloor.backwardRoll({}),
      }),
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-roll",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 204, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "roll",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 208, column: 9 },
        ...AutoMovieMotionHumanFloor.roll({ direction: "forward" }),
      }),
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-crab-walk",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 217, column: 7 },
      performers: [PERFORMER],
      composition: a().play({
        id: "crabWalk",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 221, column: 9 },
        ...AutoMovieMotionHumanFloor.crabWalk({ to: CRAB }),
      }),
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
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 234, column: 9 },
        performers: [PERFORMER],
        composition: lying(a()).play({
          id: "logRoll",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 238, column: 11 },
          ...AutoMovieMotionHumanFloor.logRoll({ type: "halfTurns", toward: "left", halfTurns }),
        }),
        promises: [
          { type: "order", instants: ["rolling", "rolled", "settled"] },
          TRUNK_ON_FLOOR,
          // An odd count of half turns leaves the chest toward the floor, an
          // even one toward the ceiling, as it lay before the roll.
          chestFaces(halfTurns % 2 === 1 ? "down" : "up", "rolled"),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    {
      name: "floor-log-roll-to-place",
      location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 253, column: 7 },
      performers: [PERFORMER],
      composition: lying(a()).play({
        id: "logRoll",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 257, column: 9 },
        ...AutoMovieMotionHumanFloor.logRoll({ type: "to", toward: "left", to: ROLL_TO }),
      }),
      promises: [
        { type: "order", instants: ["rolling", "rolled", "settled"] },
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
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 281, column: 9 },
        performers: [PERFORMER],
        composition: lying(a()).play({
          id: "turnOver",
          location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 285, column: 11 },
          ...AutoMovieMotionHumanFloor.turnOver(via === undefined ? { to, hold: 0.5 } : { to, via, hold: 0.5 }),
        }),
        promises: [
          { type: "order", instants: [to, "settled"] },
          ...(to === "lateralLeft" ? [] : [TRUNK_ON_FLOOR]),
          ...(to === "prone" ? [chestFaces("down", "settled")] : []),
          { type: "end", base: "lying" },
        ],
      }),
    ),
    lieOnSurface(),
  ];
}

/**
 * The front of the chest faces the floor or the ceiling at an instant: within a
 * quarter turn of straight down or up, which tells a back from a front.
 */
function chestFaces(
  side: "down" | "up",
  instant: string,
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
function lying(chain: AutoMovieMotionHumanChainCore): AutoMovieMotionHumanChainCore {
  return chain.play({
    id: "lieDown",
    location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 324, column: 5 },
    ...AutoMovieMotionHumanFloor.lieDown({ kind: "supine", hold: 0.5 }),
  });
}

/** The lie on a surface: from its near edge onto the back, and up again. */
function lieOnSurface(): IMotionFeatureCase {
  const { body } = FamilyCaseKit.body(BODY);
  const bedModel = AutoMovieArchetypeBed.create({ location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 332, column: 51 }, kind: "single" });
  const bed: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
    id: "bed",
    location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 335, column: 5 },
    subject: bedModel,
    frame: { position: { x: 0.8, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
  const edge = bedModel.affordance("rightSide");
  const world = AutoMovieGeometryRigidTransform.prepareCompose(bed.frame)({
    position: edge.frame.translation,
    rotation: edge.frame.rotation,
  });
  const outward = AutoMovieGeometryQuaternion.rotateVector(world.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const entry = AutoMovieGeometryVector3.add(
    world.position,
    AutoMovieGeometryVector3.scale(outward, body.measure.ankleHeight),
  );
  const yaw: number = (Math.atan2(outward.x, outward.z) * 180) / Math.PI;
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: world.position,
    yaw,
    carrier: bed.id,
    point: edge.id,
    workingSeat: true,
    ...(edge.depth === undefined ? {} : { depth: edge.depth }),
  };
  return {
    name: "floor-lie-on-surface",
    location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 365, column: 5 },
    performers: [{ ...PERFORMER, at: { ...entry, y: 0 }, yaw }],
    props: [bed],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "sit",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 371, column: 9 },
        ...AutoMovieMotionHumanSeatedTransitions.sit({ seat, hold: 0 }),
      })
      .play({
        id: "lieOnSurface",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 376, column: 9 },
        ...AutoMovieMotionHumanFloor.lieOnSurface({ prop: bed.id, edge: edge.id, position: "supine", hold: 1 }),
      })
      .play({
        id: "lieOnSurface",
        location: { file: "packages/motions/src/executable/cases/feature/floorFeatures.ts", line: 381, column: 9 },
        ...AutoMovieMotionHumanFloor.lieOnSurface({
          prop: bed.id,
          edge: edge.id,
          position: "supine",
          rise: true,
          hold: 1,
        }),
      }),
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

/** The trunk lies on the floor once the body settles, as `lieDown` promises. */
const TRUNK_ON_FLOOR: IMotionFeaturePromise = {
  type: "height",
  bones: ["hips", "spine", "chest", "upperChest"],
  during: { type: "at", instants: ["settled"] },
  minimum: -0.01,
  maximum: 0.015,
};

/** A floor point a metre to the performer's left, where a log roll ends. */
const ROLL_TO: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** A floor point behind the performer, for the crab walk. */
const CRAB: IAutoMovieVector3 = { x: 0, y: 0, z: -0.35 };
