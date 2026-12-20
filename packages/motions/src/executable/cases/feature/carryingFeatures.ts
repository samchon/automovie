import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeKettlebell,
  AutoMovieArchetypeTray,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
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
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "carryBox",
          template: AutoMovieMotionHumanCarrying.carryBox,
          params: {
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          },
        }).node,
      promises: carried("carryBox", "left"),
    },
    {
      name: "carry-tray",
      performers: [{ subject: "a", body: "m-average" }],
      props: [tray()],
      composition: take("leftHandle", "rightHandle")
        .play({
          name: "carryTray",
          template: AutoMovieMotionHumanCarrying.carryTray,
          params: {
            prop: "load",
            leftSite: "leftHandle",
            rightSite: "rightHandle",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          },
        }).node,
      promises: carried("carryTray", "leftHandle"),
    },
    {
      name: "carry-generic-box",
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "carry",
          template: AutoMovieMotionHumanCarrying.carry,
          params: {
            type: "box",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            arrival: { position: ARRIVAL, rotation: UPRIGHT },
          },
        }).node,
      promises: carried("carry", "left"),
    },
    {
      name: "carry-lift-two-hand",
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "liftTwoHand",
          template: AutoMovieMotionHumanCarrying.liftTwoHand,
          params: {
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            height: RAISED,
            seconds: 1,
          },
        }).node,
      promises: [
        ...holding("liftTwoHand"),
        ...vertical("liftTwoHand", RAISED - HELD.y),
      ],
    },
    {
      name: "carry-set-down-two-hand",
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "setDownTwoHand",
          template: AutoMovieMotionHumanCarrying.setDownTwoHand,
          params: {
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            height: LOWERED,
            seconds: 1,
          },
        }).node,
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
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "slideOnSurface",
          template: AutoMovieMotionHumanCarrying.slideOnSurface,
          params: {
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: { x: SLID.x, z: SLID.z },
            seconds: 1,
          },
        }).node,
      promises: [
        ...holding("slideOnSurface"),
        ...along("slideOnSurface", "floor", SLID.x - HELD.x),
        ...along("slideOnSurface", "height", 0),
      ],
    },
    {
      name: "carry-turn-in-place",
      performers: [{ subject: "a", body: "m-average" }],
      props: [box()],
      composition: take("left", "right")
        .play({
          name: "turn",
          template: AutoMovieMotionHumanCarrying.turn,
          params: {
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            facing: { type: "yaw", yaw: 90 },
            seconds: 2,
          },
        }).node,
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
        performers: [{ subject: "a", body: "m-average" }],
        props: [box()],
        composition: take("left", "right").play({
          name: "walkWithLoad",
          template: AutoMovieMotionHumanCarrying.walkWithLoad,
          params: {
            kind: "twoHands",
            prop: "load",
            leftSite: "left",
            rightSite: "right",
            to: WALK,
            ...mass,
          },
        }).node,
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
  const bell = (subject: string, x: number): IAutoMovieMotionHumanProp =>
    AutoMovieMotionHumanObject.prop(
      subject,
      requireArchetypeFixture(AutoMovieArchetypeKettlebell.create({})),
      { at: { x, y: 0, z: 0.3 }, yaw: 0 },
    );
  const settled: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "settled",
    action: "carryHang",
  };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return {
    name: "carry-hang-kettlebells",
    performers: [{ subject: "a", body: "m-average" }],
    props: [bell("bellL", 0.25), bell("bellR", -0.25)],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "bellL", handle: "grip", hand: "left" },
      })
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "bellR", handle: "grip", hand: "right" },
      })
      .play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: WALK },
      })
      .over((overlay) =>
        overlay.play({
          name: "carryHang",
          template: AutoMovieMotionHumanCarrying.carryHang,
          params: { left: "bellL", right: "bellR", duration: 3 },
        }),
      ).node,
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
function take(left: string, right: string): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "load", handle: left, hand: "left", lift: 0 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "load", handle: right, hand: "right", lift: 0 },
    });
}

/** An empty carton with two side handles, at the staged hold. */
function box(): IAutoMovieMotionHumanProp {
  const bands = AutoMovieArchetypeBox.BANDS;
  return AutoMovieMotionHumanObject.prop(
    "load",
    requireArchetypeFixture(
      AutoMovieArchetypeBox.create({
        sideHandles: true,
        width: bands.width.minimum,
        height: bands.height.minimum,
        depth: bands.depth.minimum,
      }),
    ),
    { at: HELD, yaw: 0 },
  );
}

/** A serving tray with two end rims, at the staged hold. */
function tray(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "load",
    requireArchetypeFixture(AutoMovieArchetypeTray.create({ kind: "tray" })),
    { at: HELD, yaw: 0 },
  );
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
