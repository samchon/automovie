import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeKettlebell,
  AutoMovieArchetypeTray,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A rigid load held in both hands stays held through its carry, its lift, its
 * slide and its turn, and the hands let it go only where the action sets it
 * down; loads hung from the hands stay in them through a walk.
 */
export function carryingFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "carry-box",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 31, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "carryBox",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 37, column: 11 },
          ...AutoMovieMotionHumanCarrying.carryBox({
            performer: "a",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          }),
        }),
      promises: carried("carryBox", "left"),
    },
    {
      name: "carry-tray",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 51, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [tray()],
      composition: take("leftHandle", "rightHandle")
        .play({
          id: "carryTray",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 57, column: 11 },
          ...AutoMovieMotionHumanCarrying.carryTray({
            performer: "a",
            prop: "load",
            leftSite: "leftHandle",
            rightSite: "rightHandle",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          }),
        }),
      promises: carried("carryTray", "leftHandle"),
    },
    {
      name: "carry-generic-box",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 71, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "carry",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 77, column: 11 },
          ...AutoMovieMotionHumanCarrying.carry({
            performer: "a",
            type: "box",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          }),
        }),
      promises: carried("carry", "left"),
    },
    {
      name: "carry-lift-two-hand",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 92, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "liftTwoHand",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 98, column: 11 },
          ...AutoMovieMotionHumanCarrying.liftTwoHand({
            performer: "a",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            height: RAISED,
            seconds: 1,
          }),
        }),
      promises: [
        ...holding("liftTwoHand"),
        ...vertical("liftTwoHand", RAISED - HELD.y),
      ],
    },
    {
      name: "carry-set-down-two-hand",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 115, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "setDownTwoHand",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 121, column: 11 },
          ...AutoMovieMotionHumanCarrying.setDownTwoHand({
            performer: "a",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            height: LOWERED,
            seconds: 1,
          }),
        }),
      promises: [
        ...vertical("setDownTwoHand", LOWERED - HELD.y),
        {
          type: "contact",
          part: "leftHand",
          kind: "grip",
          with: "load",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "load",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "carry-slide-on-surface",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 153, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "slideOnSurface",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 159, column: 11 },
          ...AutoMovieMotionHumanCarrying.slideOnSurface({
            performer: "a",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: { x: SLID.x, z: SLID.z },
            seconds: 1,
          }),
        }),
      promises: [
        ...holding("slideOnSurface"),
        ...along("slideOnSurface", "floor", SLID.x - HELD.x),
        ...along("slideOnSurface", "height", 0),
      ],
    },
    {
      name: "carry-turn-in-place",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 177, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          id: "turn",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 183, column: 11 },
          ...AutoMovieMotionHumanCarrying.turn({
            performer: "a",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            facing: 90,
            seconds: 2,
          }),
        }),
      promises: [
        ...holding("turn"),
        {
          type: "meet",
          a: { type: "joint", subject: "a", bone: "hips" },
          b: { type: "world", point: { x: 0, y: 0, z: 0 } },
          during: {
            type: "at",
            instants: [{ type: "event", subject: "a", event: "arrive", action: "turn" }],
          },
          on: "floor",
        },
        {
          type: "travel",
          point: { type: "site", prop: "load", site: "left" },
          from: { type: "film", bound: "start" },
          to: { type: "event", subject: "a", event: "arrive", action: "turn" },
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
    hanging(),
    // The load's mass share is optional: omitted, it is the default tenth, and
    // either way both hands keep the box and the body walks to the point.
    ...(
      [
        ["carry-walk-with-load-mass-omitted", {}],
        ["carry-walk-with-load-mass-stated", { load: 0.1 }],
        ["carry-walk-with-load-heaviest", { load: 0.25 }],
      ] as const
    ).map(
      ([name, mass]): IMotionFeatureCase => ({
        name,
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 227, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        props: [box()],
        composition: take("left", "right").play({
          id: "walkWithLoad",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 232, column: 11 },
          ...AutoMovieMotionHumanCarrying.walkWithLoad({
            kind: "twoHands",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            ...mass,
          }),
        }),
        promises: [
          {
            type: "travel",
            point: { type: "joint", subject: "a", bone: "hips" },
            from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" },
            measure: "distance",
            minimum: WALK.z / 2,
          },
          ...(["leftHand", "rightHand"] as const).map(
            (part): IMotionFeatureCase["promises"][number] => ({
              type: "contact",
              part,
              kind: "grip",
              with: "load",
              open: true,
              during: { type: "at", instants: [{ type: "film", bound: "end" }] },
            }),
          ),
        ],
      }),
    ),
  ];
}

/**
 * The walk ends on its floor point as the last foot lands, and the load, held
 * in both hands, has moved with it from its staged place to its arrival.
 */
function carried(action: string, site: string): IMotionFeatureCase["promises"] {
  const point: IMotionFeaturePoint = { type: "site", prop: "load", site };
  const from: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
  const arrive: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "arrive",
    action,
  };
  return [
    ...holding(action),
    {
      type: "meet",
      a: { type: "root", subject: "a" },
      b: { type: "world", point: WALK },
      during: { type: "at", instants: [arrive] },
      on: "floor",
    },
    {
      type: "travel",
      point,
      from,
      to: arrive,
      measure: "floor",
      minimum: ARRIVAL.z - HELD.z - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: ARRIVAL.z - HELD.z + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
    {
      type: "travel",
      point,
      from,
      to: arrive,
      measure: "height",
      minimum: ARRIVAL.y - HELD.y - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: ARRIVAL.y - HELD.y + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
  ];
}

/** Both hands hold the load at the action's `arrive`. */
function holding(action: string): IMotionFeatureCase["promises"] {
  const at: IMotionFeatureCase.Span = {
    type: "at",
    instants: [{ type: "event", subject: "a", event: "arrive", action }],
  };
  return [
    {
      type: "contact",
      part: "leftHand",
      kind: "grip",
      with: "load",
      open: true,
      during: at,
    },
    {
      type: "contact",
      part: "rightHand",
      kind: "grip",
      with: "load",
      open: true,
      during: at,
    },
  ];
}

/**
 * The load moves straight up or down by `by` metres from where it is staged to
 * the action's `arrive`, without drifting across the floor.
 */
function vertical(action: string, by: number): IMotionFeatureCase["promises"] {
  return [...along(action, "height", by), ...along(action, "floor", 0)];
}

/**
 * The load's left handle moves `by` metres, measured as `measure`, from where
 * it is staged to the action's `arrive`, within the site tolerance.
 */
function along(
  action: string,
  measure: "floor" | "height",
  by: number,
): IMotionFeatureCase["promises"] {
  return [
    {
      type: "travel",
      point: { type: "site", prop: "load", site: "left" },
      from: { type: "film", bound: "start" },
      to: { type: "event", subject: "a", event: "arrive", action },
      measure,
      minimum: by - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      maximum: by + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
  ];
}

/**
 * A kettlebell taken off the floor in each hand and carried over a walk: the
 * bells hang from `settled` on, each hand still grips its own bell then and
 * at the end, and the body has walked toward the floor point.
 */
function hanging(): IMotionFeatureCase {
  const bell = (subject: string, x: number): IAutoMovieMotionPerformance.IProp =>
    AutoMovieMotionHumanObject.prop({
      id: subject,
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 375, column: 7 },
      subject: requireArchetypeFixture(AutoMovieArchetypeKettlebell.create({})),
      frame: { position: { x, y: 0, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
    });
  const settled: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "settled",
    action: "carryHang",
  };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return {
    name: "carry-hang-kettlebells",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 388, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [bell("bellL", 0.25), bell("bellR", -0.25)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "pickUp-left",
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 394, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellL", handle: "grip", hand: "left" }),
      })
      .play({
        id: "pickUp-right",
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 399, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellR", handle: "grip", hand: "right" }),
      })
      .play({
        id: "walk",
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 404, column: 9 },
        ...AutoMovieMotionHumanGait.walk({ to: WALK }),
      })
      .over((overlay) =>
        overlay.play({
          id: "carryHang",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 410, column: 11 },
          ...AutoMovieMotionHumanCarrying.carryHang({ left: "bellL", right: "bellR", duration: 3 }),
        }),
      ),
    promises: [
      ...(
        [
          ["leftHand", "bellL"],
          ["rightHand", "bellR"],
        ] as const
      ).map(
        ([part, prop]): IMotionFeatureCase["promises"][number] => ({
          type: "contact",
          part,
          kind: "grip",
          with: prop,
          open: true,
          during: { type: "at", instants: [settled, end] },
        }),
      ),
      {
        type: "travel",
        point: { type: "joint", subject: "a", bone: "hips" },
        from: { type: "film", bound: "start" },
        to: end,
        measure: "distance",
        minimum: WALK.z / 2,
      },
    ],
  };
}

/** The two hands take the load by its two sites, without lifting it. */
function take(left: string, right: string): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "pickUp-left",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 447, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: left, hand: "left", lift: 0 }),
    })
    .play({
      id: "pickUp-right",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 452, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: right, hand: "right", lift: 0 }),
    });
}

/** An empty carton with two side handles, at the staged hold. */
function box(): IAutoMovieMotionPerformance.IProp {
  const bands = AutoMovieArchetypeBox.BANDS;
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 462, column: 5 },
    subject: AutoMovieArchetypeBox.create({
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 464, column: 9 },
        sideHandles: true,
        width: bands.width.minimum,
        height: bands.height.minimum,
        depth: bands.depth.minimum,
      }),
    frame: { position: HELD, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** A serving tray with two end rims, at the staged hold. */
function tray(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 478, column: 5 },
    subject: requireArchetypeFixture(AutoMovieArchetypeTray.create({ kind: "tray" })),
    frame: { position: HELD, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

/** Where the load is staged: before the chest, within both hands' reach. */
const HELD: IAutoMovieVector3 = { x: 0, y: 1, z: 0.45 };

/** The floor point the carry walks to, 1.5 m ahead of the origin. */
const WALK: IAutoMovieVector3 = { x: 0, y: 0, z: 1.5 };

/** The load's arrival: its staged place moved by the same walk. */
const ARRIVAL: IAutoMovieVector3 = { x: 0, y: 1, z: 1.95 };

/** Where a slide over the surface takes the load: 0.15 m to the person's left. */
const SLID: IAutoMovieVector3 = { x: 0.15, y: 1, z: 0.45 };

/** The load arrives upright. */
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** The origin heights of a two-hand lift and set-down, in metres. */
const RAISED: number = 1.2;
const LOWERED: number = 0.8;
