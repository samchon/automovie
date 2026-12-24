import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeKettlebell,
  AutoMovieArchetypeServingTray,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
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
 * down. Loads hung from the hands hang from straight arms beside the legs
 * through a walk, and a heavy one in front leans the body back.
 */
export function carryingFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "carry-box",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "carryBox",
            location: here(),
            ...AutoMovieMotionHumanCarrying.carryBox({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...TIMING,
            }),
          });
      },
      promises: carried("carryBox", "left"),
    },
    {
      name: "carry-tray",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [tray()];
      },
      get composition() {
        return take("leftHandle", "rightHandle")
          .play({
            id: "carryTray",
            location: here(),
            ...AutoMovieMotionHumanCarrying.carryTray({
              performer: "a",
              prop: "load",
              leftSite: "leftHandle",
              rightSite: "rightHandle",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...TIMING,
            }),
          });
      },
      promises: [
        ...carried("carryTray", "leftHandle"),
        // Whatever stands on it stays there: the floor of the tray is level all the way.
        {
          type: "faces", point: { type: "site", prop: "load", site: "inside" }, toward: { x: 0, y: 1, z: 0 },
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
          during: { type: "between", from: own("carryTray", "start"), to: own("carryTray", "end") },
        },
      ],
    },
    {
      name: "carry-generic-box",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "carry",
            location: here(),
            ...AutoMovieMotionHumanCarrying.carry({
              performer: "a",
              orientation: "hand",
              lead: "left",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...TIMING,
            }),
          });
      },
      promises: carried("carry", "left"),
    },
    {
      name: "carry-lift-two-hand",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "liftTwoHand",
            location: here(),
            ...AutoMovieMotionHumanCarrying.liftTwoHand({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              height: RAISED,
              seconds: 1,
              hold: TIMING.hold,
            }),
          });
      },
      promises: [
        ...holding("liftTwoHand"),
        ...vertical("liftTwoHand", RAISED - HELD.y),
      ],
    },
    ...(["right", "left"] as const).map((lead): IMotionFeatureCase => ({
      name: `carry-set-down-two-hand${lead === "right" ? "" : "-left-lead"}`,
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(), table()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "setDownTwoHand",
            location: here(),
            ...AutoMovieMotionHumanCarrying.setDownTwoHand({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              lead,
              on: { type: "world", transform: { position: { x: 0, y: LOWERED, z: HELD.z }, rotation: UPRIGHT } },
              setback: 0.03,
              retreat: 0.06,
              seconds: 1,
              hold: TIMING.hold,
            }),
          });
      },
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
        // It stands on the table from the landing on.
        onTable({ type: "between", from: own("setDownTwoHand", "arrive"), to: { type: "film", bound: "end" } }),
      ],
    })),
    {
      name: "carry-slide-on-surface",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box({ at: { ...HELD, y: TABLE_TOP } }), table()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "slideOnSurface",
            location: here(),
            ...AutoMovieMotionHumanCarrying.slideOnSurface({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              to: { x: SLID.x, z: SLID.z },
              seconds: 1,
              hold: TIMING.hold,
            }),
          });
      },
      promises: [
        ...holding("slideOnSurface"),
        // The box never leaves the table on its way.
        onTable({ type: "between", from: own("slideOnSurface", "start"), to: own("slideOnSurface", "arrive") }),
        ...along("slideOnSurface", "floor", SLID.x - HELD.x),
        ...along("slideOnSurface", "height", 0),
      ],
    },
    {
      name: "carry-turn-in-place",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box()];
      },
      get composition() {
        return take("left", "right")
          .play({
            id: "turn",
            location: here(),
            ...AutoMovieMotionHumanCarrying.turn({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              facing: 90,
              seconds: 2,
              hold: TIMING.hold,
            }),
          });
      },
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
        // The body ends facing the stated quarter turn to its left.
        {
          type: "aim", bone: "hips", at: { type: "world", point: { x: 1e6, y: 0, z: 0 } },
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
          during: { type: "at", instants: [own("turn", "arrive")] },
        },
      ],
    },
    hanging(),
    hungWalk(),
    // An empty box and one filled to 20 kg are held at the same place over the same walk.
    ...([["carry-walk-with-load", 0], ["carry-walk-with-load-heavy", 17.5]] as const).map(
      ([name, load]): IMotionFeatureCase => ({
        name,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        get props() {
          return [box(load === 0 ? {} : { load })];
        },
        get composition() {
          return take("left", "right").play({
            id: "walkWithLoad",
            location: here(),
            ...AutoMovieMotionHumanCarrying.walkWithLoad({
              loads: [{ prop: "load", side: "right", pose: { position: HELD, rotation: UPRIGHT } }],
              ...TIMING,
              route: WALK_ROUTE,
            }),
          });
        },
        promises: [
          {
            type: "meet", a: { type: "joint", subject: "a", bone: "hips" }, b: { type: "world", point: WALK },
            on: "floor", during: { type: "at", instants: [own("walkWithLoad", "arrive")] },
          },
          // A weight before the belly brings the trunk back over the feet.
          ...(load === 0 ? [] : [{
            type: "bend", bone: "spine", axis: "flexion", since: own("walkWithLoad", "start"),
            maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
            during: { type: "at", instants: [own("walkWithLoad", "arrive")] },
          } as const]),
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

/** An instant of one of the performer's actions. */
function own(action: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", action, event };
}

/** The bottom of the load lies on the top of the table. */
function onTable(during: IMotionFeatureCase.Span): IMotionFeatureCase["promises"][number] {
  return {
    type: "meet", a: { type: "root", subject: "load" },
    b: { type: "world", point: { x: 0, y: TABLE_TOP, z: 0 }, normal: { x: 0, y: 1, z: 0 } }, on: "surface", during,
  };
}

/** A kettlebell on the floor beside a foot. */
function bell(subject: string, x: number): IAutoMovieMotionPerformance.IProp {
  const location = here();
  return AutoMovieMotionHumanObject.prop({
    id: subject,
    location,
    subject: AutoMovieArchetypeKettlebell.create({
      location, id: subject, kind: "competition", diameter: 0.21, window: 0.12,
    }, 1),
    frame: { position: { x, y: 0, z: 0.3 }, rotation: UPRIGHT },
  });
}

/** The arm hangs nearly straight, the hand below the hip and outside it. */
function hangs(side: "left" | "right", during: IMotionFeatureCase.Span): IMotionFeatureCase["promises"] {
  const palm: IMotionFeaturePoint = { type: "region", region: side === "left" ? "palmLeft" : "palmRight" };
  const hip: IMotionFeaturePoint = { type: "region", region: side === "left" ? "hipLeft" : "hipRight" };
  return [
    { type: "bend", bone: side === "left" ? "leftLowerArm" : "rightLowerArm", axis: "flexion", maximum: HUNG_ELBOW, during },
    { type: "past", point: palm, of: hip, along: { x: 0, y: -1, z: 0 }, minimum: 0, during },
    { type: "past", point: palm, of: hip, along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: 0, during },
  ];
}

/** One bell, lifted by the left hand, hangs from it over a walk. */
function hungWalk(): IMotionFeatureCase {
  const during: IMotionFeatureCase.Span = {
    type: "between", from: own("walkWithLoad", "arrive"), to: own("walkWithLoad", "end"),
  };
  return {
    name: "carry-walk-with-load-hung",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [bell("bellL", 0.25)];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pickUp",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({
            prop: "bellL", handle: "grip", hand: "left", ...OFF_FLOOR,
          }),
        })
        .play({
          id: "walkWithLoad",
          location: here(),
          ...AutoMovieMotionHumanCarrying.walkWithLoad({
            loads: [{ prop: "bellL", side: "left", ...HANG }],
            ...TIMING,
            route: WALK_ROUTE,
          }),
        });
    },
    promises: [
      {
        type: "meet", a: { type: "joint", subject: "a", bone: "hips" }, b: { type: "world", point: WALK },
        on: "floor", during: { type: "at", instants: [own("walkWithLoad", "arrive")] },
      },
      { type: "contact", part: "leftHand", kind: "grip", with: "bellL", open: true, during },
      ...hangs("left", during),
    ],
  };
}

/**
 * A kettlebell taken off the floor in each hand and carried over a walk: the
 * bells hang from straight arms from `settled` to the end, each hand still
 * grips its own bell, and the body has walked toward the floor point.
 */
function hanging(): IMotionFeatureCase {
  const settled: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "arrive",
    action: "carryHang",
  };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return {
    name: "carry-hang-kettlebells",
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [bell("bellL", 0.25), bell("bellR", -0.25)];
    },
    get composition() {
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pickUp-left",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellL", handle: "grip", hand: "left", ...OFF_FLOOR }),
        })
        .play({
          id: "pickUp-right",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellR", handle: "grip", hand: "right", ...OFF_FLOOR }),
        })
        .play({
          id: "walk",
          location: here(),
          ...AutoMovieMotionHumanGait.walk({ to: WALK }),
        })
        .over({
          id: "carryHang",
          location: here(),
          ...AutoMovieMotionHumanCarrying.carryHang({
            loads: [
              { prop: "bellL", side: "left", ...HANG },
              { prop: "bellR", side: "right", ...HANG },
            ],
            seconds: 0.7,
            hold: TIMING.hold,
          }),
        });
    },
    promises: [
      ...(["left", "right"] as const).flatMap((side) => hangs(side, {
        type: "between", from: settled, to: { type: "event", subject: "a", action: "carryHang", event: "end" },
      })),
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
      location: here(),
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: left, hand: "left", lift: 0, reach: 0.4 }),
    })
    .play({
      id: "pickUp-right",
      location: here(),
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: right, hand: "right", lift: 0, reach: 0.4 }),
    });
}

/** A dining table before the person. */
function table(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "table",
    location: here(),
    fixed: true,
    subject: AutoMovieArchetypeTable.create({
      location: here(), kind: "dining", height: TABLE_TOP, length: 1.2, mass: 25,
    }, 1),
    frame: { position: { x: 0, y: 0, z: 0.65 }, rotation: UPRIGHT },
  });
}

/** A carton with two side handles, at the staged hold unless it stands elsewhere, with kilograms in it or empty. */
function box({ at = HELD, load }: { at?: IAutoMovieVector3; load?: number } = {}): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: here(),
    subject: AutoMovieArchetypeBox.create({
      location: here(), width: 0.34, height: 0.28, depth: 0.28, mass: 2.5, sideHandles: true,
      ...(load === undefined ? {} : { load }),
    }),
    frame: { position: at, rotation: UPRIGHT },
  });
}

/** A serving tray with two end rims, at the staged hold. */
function tray(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: here(),
    subject: AutoMovieArchetypeServingTray.create({ location: here(), mass: 0.7, wall: 0.012 }, 1),
    frame: { position: HELD, rotation: UPRIGHT },
  });
}

/** Where the load is staged: before the chest, within both hands' reach. */
const HELD: IAutoMovieVector3 = { x: 0, y: 1, z: 0.45 };

/** The floor point the carry walks to, 1.5 m ahead of the origin. */
const WALK: IAutoMovieVector3 = { x: 0, y: 0, z: 1.5 };

/** The load's arrival: its staged place moved by the same walk. */
const ARRIVAL: IAutoMovieVector3 = { x: 0, y: 1, z: 1.95 };

/** The height of the table's top, in metres. */
const TABLE_TOP: number = 0.75;

/** Where a slide over the table takes the load: 0.15 m to the person's left. */
const SLID: Pick<IAutoMovieVector3, "x" | "z"> = { x: 0.15, z: 0.45 };

/** The load arrives upright. */
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Route to the walk destination facing the upright arrival attitude. */
const WALK_ROUTE: IAutoMovieMotionHumanBase.IRoute = {
  target: { type: "world", transform: { position: WALK, rotation: UPRIGHT } },
};

/** The origin heights of a two-hand lift and set-down, in metres. */
const RAISED: number = 1.2;
const LOWERED: number = TABLE_TOP;

/** The seconds of a walk with a load, and of its hold after it. */
const TIMING = { seconds: 2.5, hold: 0.4 };

/** Metres and seconds in which a hand takes a bell off the floor. */
const OFF_FLOOR = { lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35 };

/** Under the weight of a bell the arm is almost straight, let out by the breadth of the bell. */
const HANG = { stretch: 0.98, aside: 12 };

/**
 * Degrees an elbow bends at most in an arm stretched that far. Two equal lengths that
 * reach a share of their sum meet at twice the arccosine of the share, and the lengths
 * of an arm are near enough to equal that the attitude tolerance covers the rest.
 */
const HUNG_ELBOW: number = 2 * Math.acos(HANG.stretch) * 180 / Math.PI
  + AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE;
