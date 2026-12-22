import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeKettlebell,
  AutoMovieArchetypeServingTray,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCarrying } from "../../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface ICarryingStage {
  box?: Omit<AutoMovieArchetypeBox.IParams, "location" | "sideHandles">;
  tray?: IAutoMovieModelDeclaration;
  kettlebell?: Omit<AutoMovieArchetypeKettlebell.IParams, "location" | "id"> & { seed?: number };
  carryTiming?: Pick<AutoMovieMotionHumanCarrying.ITabletop, "seconds" | "hold">;
  hold?: number;
  setDownOn?: IAutoMovieMotionFrameTarget;
  kettlebellLift?: number;
  hangPoses?: { left: IAutoMovieRigidTransform; right: IAutoMovieRigidTransform };
  walkWithLoad?: Record<
    "omitted" | "stated" | "heaviest",
    AutoMovieMotionHumanCarrying.IHang & { route: IAutoMovieMotionHumanBase.IRoute }
  >;
}

/**
 * A rigid load held in both hands stays held through its carry, its lift, its
 * slide and its turn, and the hands let it go only where the action sets it
 * down; loads hung from the hands stay in them through a walk.
 */
export function carryingFeatures(stage: ICarryingStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "carry-box",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const timing = stage.carryTiming ?? DEFAULT_CARRY_TIMING;
        return take("left", "right")
          .play({
            id: "carryBox",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 42, column: 11 },
            ...AutoMovieMotionHumanCarrying.carryBox({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...timing,
            }),
          });
      },
      promises: carried("carryBox", "left"),
    },
    {
      name: "carry-tray",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 56, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [tray(stage.tray ?? defaultTray())];
      },
      get composition() {
        const timing = stage.carryTiming ?? DEFAULT_CARRY_TIMING;
        return take("leftHandle", "rightHandle")
          .play({
            id: "carryTray",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 64, column: 11 },
            ...AutoMovieMotionHumanCarrying.carryTray({
              performer: "a",
              prop: "load",
              leftSite: "leftHandle",
              rightSite: "rightHandle",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...timing,
            }),
          });
      },
      promises: carried("carryTray", "leftHandle"),
    },
    {
      name: "carry-generic-box",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 78, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const timing = stage.carryTiming ?? DEFAULT_CARRY_TIMING;
        return take("left", "right")
          .play({
            id: "carry",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 84, column: 11 },
            ...AutoMovieMotionHumanCarrying.carry({
              performer: "a",
              type: "box",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              route: WALK_ROUTE,
              arrival: { position: ARRIVAL, rotation: UPRIGHT },
              ...timing,
            }),
          });
      },
      promises: carried("carry", "left"),
    },
    {
      name: "carry-lift-two-hand",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 99, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const hold = stage.hold ?? 0.4;
        return take("left", "right")
          .play({
            id: "liftTwoHand",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 105, column: 11 },
            ...AutoMovieMotionHumanCarrying.liftTwoHand({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              height: RAISED,
              seconds: 1,
              hold,
            }),
          });
      },
      promises: [
        ...holding("liftTwoHand"),
        ...vertical("liftTwoHand", RAISED - HELD.y),
      ],
    },
    {
      name: "carry-set-down-two-hand",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 122, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const on = stage.setDownOn ?? DEFAULT_SET_DOWN_ON;
        const hold = stage.hold ?? 0.4;
        return take("left", "right")
          .play({
            id: "setDownTwoHand",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 128, column: 11 },
            ...AutoMovieMotionHumanCarrying.setDownTwoHand({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              on,
              setback: 0.03,
              retreat: 0.06,
              seconds: 1,
              hold,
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
      ],
    },
    {
      name: "carry-slide-on-surface",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 160, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const hold = stage.hold ?? 0.4;
        return take("left", "right")
          .play({
            id: "slideOnSurface",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 166, column: 11 },
            ...AutoMovieMotionHumanCarrying.slideOnSurface({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              to: { x: SLID.x, z: SLID.z },
              seconds: 1,
              hold,
            }),
          });
      },
      promises: [
        ...holding("slideOnSurface"),
        ...along("slideOnSurface", "floor", SLID.x - HELD.x),
        ...along("slideOnSurface", "height", 0),
      ],
    },
    {
      name: "carry-turn-in-place",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 184, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get props() {
        return [box(stage.box)];
      },
      get composition() {
        const hold = stage.hold ?? 0.4;
        return take("left", "right")
          .play({
            id: "turn",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 190, column: 11 },
            ...AutoMovieMotionHumanCarrying.turn({
              performer: "a",
              prop: "load",
              leftSite: "left",
              rightSite: "right",
              facing: 90,
              seconds: 2,
              hold,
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
      ],
    },
    hanging(stage),
    // The load's mass share is optional: omitted, it is the default tenth, and
    // either way both hands keep the box and the body walks to the point.
    ...(
      [
        ["carry-walk-with-load-mass-omitted", "omitted"],
        ["carry-walk-with-load-mass-stated", "stated"],
        ["carry-walk-with-load-heaviest", "heaviest"],
      ] as const
    ).map(
      ([name, key]): IMotionFeatureCase => ({
        name,
        location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 234, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get props() {
        return [box(stage.box)];
      },
        get composition() {
          const spec = stage.walkWithLoad?.[key] ?? DEFAULT_WALK_WITH_LOAD[key];
          return take("left", "right").play({
            id: "walkWithLoad",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 239, column: 11 },
            ...AutoMovieMotionHumanCarrying.walkWithLoad(spec),
          });
        },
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
function hanging(
  stage: ICarryingStage,
): IMotionFeatureCase {
  const bell = (
    subject: string,
    x: number,
    params: NonNullable<ICarryingStage["kettlebell"]>,
  ): IAutoMovieMotionPerformance.IProp => {
    const { seed, ...rest } = params;
    const location = { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 391, column: 5 };
    return AutoMovieMotionHumanObject.prop({
      id: subject,
      location,
      subject: AutoMovieArchetypeKettlebell.create({ ...rest, id: subject, location }, seed),
      frame: { position: { x, y: 0, z: 0.3 }, rotation: UPRIGHT },
    });
  };
  const settled: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "arrive",
    action: "carryHang",
  };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return {
    name: "carry-hang-kettlebells",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 408, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const spec = stage.kettlebell ?? DEFAULT_KETTLEBELL;
      return [bell("bellL", 0.25, spec), bell("bellR", -0.25, spec)];
    },
    get composition() {
      const lift = stage.kettlebellLift ?? 0.08;
      const poses = stage.hangPoses ?? DEFAULT_HANG_POSES;
      const hold = stage.hold ?? 0.4;
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "pickUp-left",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 417, column: 9 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellL", handle: "grip", hand: "left", lift, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35 }),
        })
        .play({
          id: "pickUp-right",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 422, column: 9 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "bellR", handle: "grip", hand: "right", lift, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35 }),
        })
        .play({
          id: "walk",
          location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 427, column: 9 },
          ...AutoMovieMotionHumanGait.walk({ to: WALK }),
        })
        .over((overlay) =>
          overlay.play({
            id: "carryHang",
            location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 433, column: 11 },
            ...AutoMovieMotionHumanCarrying.carryHang({
              loads: [
                { prop: "bellL", side: "left", pose: poses.left },
                { prop: "bellR", side: "right", pose: poses.right },
              ],
              seconds: 0.7,
              hold,
            }),
          }),
        );
    },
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
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 470, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: left, hand: "left", lift: 0, reach: 0.4 }),
    })
    .play({
      id: "pickUp-right",
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 475, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "load", handle: right, hand: "right", lift: 0, reach: 0.4 }),
    });
}

/** An empty carton with two side handles, at the staged hold. */
function box(spec?: ICarryingStage["box"]): IAutoMovieMotionPerformance.IProp {
  const params = spec ?? DEFAULT_BOX;
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 485, column: 5 },
    subject: AutoMovieArchetypeBox.create({
      ...params,
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 487, column: 9 },
      sideHandles: true,
    }),
    frame: { position: HELD, rotation: UPRIGHT },
  });
}

/** A serving tray with two end rims, at the staged hold. */
function tray(subject: IAutoMovieModelDeclaration): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "load",
    location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 501, column: 5 },
    subject,
    frame: { position: HELD, rotation: UPRIGHT },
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
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Route to the walk destination facing the upright arrival attitude. */
const WALK_ROUTE: IAutoMovieMotionHumanBase.IRoute = {
  target: { type: "world", transform: { position: WALK, rotation: UPRIGHT } },
};

/** The origin heights of a two-hand lift and set-down, in metres. */
const RAISED: number = 1.2;
const LOWERED: number = 0.8;

const DEFAULT_BOX: NonNullable<ICarryingStage["box"]> = {
  width: 0.34,
  height: 0.28,
  depth: 0.28,
  mass: 2.5,
};

function defaultTray(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeServingTray.create(
    {
      location: { file: "packages/motions/src/executable/cases/feature/carryingFeatures.ts", line: 590, column: 5 },
      mass: 0.7,
      wall: 0.012,
    },
    1,
  );
}

const DEFAULT_KETTLEBELL: NonNullable<ICarryingStage["kettlebell"]> = {
  kind: "competition",
  diameter: 0.21,
  window: 0.12,
  seed: 1,
};

const DEFAULT_CARRY_TIMING: NonNullable<ICarryingStage["carryTiming"]> = {
  seconds: 2.5,
  hold: 0.4,
};

const DEFAULT_SET_DOWN_ON: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: LOWERED, z: HELD.z }, rotation: UPRIGHT },
};

const DEFAULT_HANG_POSES: NonNullable<ICarryingStage["hangPoses"]> = {
  left: { position: { x: 0.22, y: 0.65, z: 0.05 }, rotation: UPRIGHT },
  right: { position: { x: -0.22, y: 0.65, z: 0.05 }, rotation: UPRIGHT },
};

const DEFAULT_WALK_WITH_LOAD: NonNullable<ICarryingStage["walkWithLoad"]> = {
  omitted: {
    loads: [{ prop: "load", side: "right", pose: { position: { x: 0, y: 1, z: 0.45 }, rotation: UPRIGHT } }],
    seconds: 2.5,
    hold: 0.4,
    route: WALK_ROUTE,
  },
  stated: {
    loads: [{ prop: "load", side: "right", pose: { position: { x: 0, y: 1, z: 0.45 }, rotation: UPRIGHT } }],
    seconds: 2.5,
    hold: 0.4,
    route: WALK_ROUTE,
  },
  heaviest: {
    loads: [{ prop: "load", side: "right", pose: { position: { x: 0, y: 1, z: 0.45 }, rotation: UPRIGHT } }],
    seconds: 2.5,
    hold: 0.4,
    route: WALK_ROUTE,
  },
};
