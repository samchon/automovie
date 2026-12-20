import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieArchetypeBed } from "@automovie/archetypes";

import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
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
  const a = (): AutoMovieMotionHumanChain =>
    AutoMovieMotionHumanChain.subject("a");
  const rise = (chain: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
    chain.play({
      name: "getUp",
      template: AutoMovieMotionHumanFloor.getUp,
      params: {},
    });
  return [
    ...(["supine", "prone", "lateralLeft"] as const).map(
      (position): IMotionFeatureCase => ({
        name: `floor-lie-${position}`,
        performers: [PERFORMER],
        composition: a().play({
          name: "lieDown",
          template: AutoMovieMotionHumanFloor.lieDown,
          params: { kind: position },
        }).node,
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
      performers: [PERFORMER],
      composition: a().play({
        name: "lieStill",
        template: AutoMovieMotionHumanFloor.lieStill,
        params: { kind: "supine" },
      }).node,
      promises: [{ type: "end", base: "lying" }],
    },
    {
      name: "floor-crawl",
      performers: [PERFORMER],
      composition: a().play({
        name: "crawl",
        template: AutoMovieMotionHumanFloor.crawl,
        params: { count: 3 },
      }).node,
      promises: [
        {
          type: "order",
          instants: ["down", "leftHandLiftoff2", "leftHandLiftoff3"],
        },
      ],
    },
    {
      name: "floor-crawl-down",
      performers: [PERFORMER],
      composition: a().play({
        name: "crawlDown",
        template: AutoMovieMotionHumanFloor.crawlDown,
        params: { toPalms: 0.6, settle: 0.8, hold: 0.6 },
      }).node,
      promises: [{ type: "order", instants: ["palms", "down"] }],
    },
    {
      name: "floor-bear-crawl",
      performers: [PERFORMER],
      composition: a().play({
        name: "bearCrawl",
        template: AutoMovieMotionHumanFloor.bearCrawl,
        params: { count: 2 },
      }).node,
      promises: [{ type: "end", base: "crouched" }],
    },
    {
      name: "floor-inchworm",
      performers: [PERFORMER],
      composition: a().play({
        name: "inchworm",
        template: AutoMovieMotionHumanFloor.inchworm,
        params: { count: 2 },
      }).node,
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-on-floor",
      performers: [PERFORMER],
      composition: rise(
        a().play({
          name: "sitOnFloor",
          template: AutoMovieMotionHumanFloor.sitOnFloor,
          params: {},
        }),
      ).node,
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-cross-legged",
      performers: [PERFORMER],
      composition: rise(
        a().play({
          name: "sitCrossLegged",
          template: AutoMovieMotionHumanFloor.sitCrossLegged,
          params: {},
        }),
      ).node,
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-sit-sideways",
      performers: [PERFORMER],
      composition: rise(
        a().play({
          name: "sitSideways",
          template: AutoMovieMotionHumanFloor.sitSideways,
          params: {},
        }),
      ).node,
      promises: [{ type: "end", base: "standing" }],
    },
    {
      name: "floor-get-up",
      performers: [PERFORMER],
      composition: rise(
        a().play({
          name: "lieDown",
          template: AutoMovieMotionHumanFloor.lieDown,
          params: { kind: "supine", hold: 0.5 },
        }),
      ).node,
      promises: [
        { type: "order", instants: ["settled", "standing"] },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "floor-forward-roll",
      performers: [PERFORMER],
      composition: a().play({
        name: "forwardRoll",
        template: AutoMovieMotionHumanFloor.forwardRoll,
        params: {},
      }).node,
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-backward-roll",
      performers: [PERFORMER],
      composition: a().play({
        name: "backwardRoll",
        template: AutoMovieMotionHumanFloor.backwardRoll,
        params: {},
      }).node,
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-roll",
      performers: [PERFORMER],
      composition: a().play({
        name: "roll",
        template: AutoMovieMotionHumanFloor.roll,
        params: { direction: "forward" },
      }).node,
      promises: [
        { type: "order", instants: ["tucked", "over", "rolled", "risen"] },
      ],
    },
    {
      name: "floor-crab-walk",
      performers: [PERFORMER],
      composition: a().play({
        name: "crabWalk",
        template: AutoMovieMotionHumanFloor.crabWalk,
        params: { to: CRAB },
      }).node,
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
        performers: [PERFORMER],
        composition: lying(a()).play({
          name: "logRoll",
          template: AutoMovieMotionHumanFloor.logRoll,
          params: { type: "halfTurns", toward: "left", halfTurns },
        }).node,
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
      performers: [PERFORMER],
      composition: lying(a()).play({
        name: "logRoll",
        template: AutoMovieMotionHumanFloor.logRoll,
        params: { type: "to", toward: "left", to: ROLL_TO },
      }).node,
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
        performers: [PERFORMER],
        composition: lying(a()).play({
          name: "turnOver",
          template: AutoMovieMotionHumanFloor.turnOver,
          params: via === undefined ? { to, hold: 0.5 } : { to, via, hold: 0.5 },
        }).node,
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
function lying(chain: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain {
  return chain.play({
    name: "lieDown",
    template: AutoMovieMotionHumanFloor.lieDown,
    params: { kind: "supine", hold: 0.5 },
  });
}

/** The lie on a surface: from its near edge onto the back, and up again. */
function lieOnSurface(): IMotionFeatureCase {
  const { body } = FamilyCaseKit.body(BODY);
  const bedModel = requireArchetypeFixture(
    AutoMovieArchetypeBed.create({ kind: "single" }),
  );
  const bed: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bed",
    bedModel,
    { at: { x: 0.8, y: 0, z: 0 }, yaw: 0, fixed: true },
  );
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
    carrier: bed.subject,
    point: edge.id,
    workingSeat: true,
    ...(edge.depth === undefined ? {} : { depth: edge.depth }),
  };
  return {
    name: "floor-lie-on-surface",
    performers: [{ ...PERFORMER, at: { ...entry, y: 0 }, yaw }],
    props: [bed],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "sit",
        template: AutoMovieMotionHumanSeatedTransitions.sit,
        params: { seat, hold: 0 },
      })
      .play({
        name: "lieOnSurface",
        template: AutoMovieMotionHumanFloor.lieOnSurface,
        params: { prop: bed.subject, edge: edge.id, position: "supine", hold: 1 },
      })
      .play({
        name: "lieOnSurface",
        template: AutoMovieMotionHumanFloor.lieOnSurface,
        params: {
          prop: bed.subject,
          edge: edge.id,
          position: "supine",
          rise: true,
          hold: 1,
        },
      }).node,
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
