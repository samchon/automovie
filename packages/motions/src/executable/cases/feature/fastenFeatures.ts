import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDressing } from "../../../templates/everyday/dressing/AutoMovieMotionHumanDressing";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A button on a fixed placket is pinched and carried along its slider through
 * the opening, with the pinch held from the start of the stroke to its end.
 */
export function fastenFeatures(): readonly IMotionFeatureCase[] {
  return [
    button("close", 0, STROKE),
    button("open", STROKE, 0),
    zip("open", 0, STROKE),
    zip("close", STROKE, 0),
    separatingZip(),
  ];
}

/**
 * Closing a separating zip seats the pin in its retainer with one hand and then
 * draws the pull along the teeth with the other.
 */
function separatingZip(): IMotionFeatureCase {
  const face = (id: string) =>
    ({ type: "site", entity: "jacket", site: id }) as const;
  return {
    name: "dress-separating-zip-close",
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 37, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [jacket()],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "zip",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 42, column: 7 },
      ...AutoMovieMotionHumanDressing.separatingZip({
        side: "right",
        pull: { pull: [face("pullFront"), face("pullBack")], articulation: "pull" },
        pin: { pull: [face("pinFront"), face("pinBack")], articulation: "pin" },
        mouth: "mouth",
        seat: "seat",
        dock: "dock",
        direction: "close",
        approach: 1,
        firstStroke: 0.5,
        secondStroke: 1,
        settle: 0.5,
      }),
    }),
    promises: [
      { type: "order", instants: ["pinHeld", "pinSeated", "zipClosed"] },
      {
        type: "travel",
        point: { type: "site", prop: "jacket", site: "pinFront" },
        from: "pinHeld",
        to: "pinSeated",
        measure: "distance",
        minimum: PIN_TRAVEL - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      },
      {
        type: "travel",
        point: { type: "site", prop: "jacket", site: "pullFront" },
        from: "pinSeated",
        to: "zipClosed",
        measure: "distance",
        minimum: PULL_TRAVEL - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      },
    ],
  };
}

const PIN_TRAVEL: number = 0.02;

const PULL_TRAVEL: number = 0.3;

/**
 * A fixed retainer guide facing `+Z` with its seat 20 mm inside, a pin that
 * slides into it and a pull that leaves it along the teeth.
 */
function jacket(): IAutoMovieMotionHumanProp {
  const at: IAutoMovieVector3 = { x: -0.05, y: 1.15, z: 0.15 };
  const out: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const inward: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const along = (point: IAutoMovieVector3, metres: number) => ({
    ...point,
    z: point.z + metres,
  });
  const body: IAutoMoviePhysicalShape = {
    id: "pin-body",
    kind: "box",
    material: "steel",
    halfExtents: { x: RADIUS, y: RADIUS, z: 0.005 },
    transform: {
      position: along(at, 0.005),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const tab: IAutoMoviePhysicalShape = {
    ...body,
    id: "pull-body",
    transform: { ...body.transform, position: along(at, 0.02) },
  };
  const pinch = (
    id: string,
    rides: "pin" | "pull",
    metres: number,
    side: 1 | -1,
  ): IAutoMovieAffordance =>
    toolCaseContact(
      id,
      "surface",
      { ...along(at, metres), y: at.y + side * RADIUS },
      side === 1 ? up : down,
      across,
      { rides },
    );
  const affordances: readonly IAutoMovieAffordance[] = [
    toolCaseContact("mouth", "circular-aperture", at, out, across, {
      radius: 0.006,
    }),
    toolCaseContact("seat", "socket", along(at, -PIN_TRAVEL), out, across),
    toolCaseContact("dock", "socket", at, out, across, { rides: "pull" }),
    toolCaseContact("pin", "slider", zero, up, inward, {
      travel: PIN_TRAVEL,
      parts: [body.id],
    }),
    toolCaseContact("pull", "slider", zero, up, out, {
      travel: PULL_TRAVEL,
      parts: [tab.id],
    }),
    pinch("pinFront", "pin", 0.005, 1),
    pinch("pinBack", "pin", 0.005, -1),
    pinch("pullFront", "pull", 0.02, 1),
    pinch("pullBack", "pull", 0.02, -1),
  ];
  return {
    subject: "jacket",
    frame: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    fixed: true,
    affordances,
    shapes: [body, tab],
    tracks: [
      { articulation: "pin", start: 0, duration: 0, travel: () => 0 },
      { articulation: "pull", start: 0, duration: 0, travel: () => 0 },
    ],
    articulate: ({ pin = 0, pull = 0 }): IAutoMovieMotionHumanProp.IPosed => {
      const moved = (rides: string | undefined): number =>
        rides === "pin" ? -pin : rides === "pull" ? pull : 0;
      return {
        affordances: affordances.map((affordance): IAutoMovieAffordance => ({
          ...affordance,
          frame: {
            ...affordance.frame,
            translation: along(
              affordance.frame.translation,
              moved(affordance.rides),
            ),
          },
        })),
        shapes: [body, tab].map((shape): IAutoMoviePhysicalShape => ({
          ...shape,
          transform: {
            ...shape.transform,
            position: along(
              shape.transform.position,
              moved(shape === body ? "pin" : "pull"),
            ),
          },
        })),
      };
    },
  };
}

/** A zip pull pinched between thumb and index is drawn to its stop. */
function zip(
  direction: "close" | "open",
  from: number,
  to: number,
): IMotionFeatureCase {
  const site = (id: string) =>
    ({ type: "site", entity: "placket", site: id }) as const;
  return {
    name: `dress-zip-${direction}`,
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 197, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [pull(from)],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "zip",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 202, column: 7 },
      ...AutoMovieMotionHumanDressing.fasten({
        fastener: {
          type: "zip",
          pull: [site("face"), site("back")],
          articulation: "slider",
        },
        direction,
        duration: 0.45,
      }),
    }),
    promises: [
      { type: "order", instants: ["stroke", "relax"] },
      {
        type: "travel",
        point: { type: "site", prop: "placket", site: "face" },
        from: "stroke",
        to: "relax",
        measure: "distance",
        minimum: Math.abs(to - from) - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      },
      {
        type: "contact",
        part: "rightHand",
        with: "placket",
        open: true,
        during: { type: "between", from: "stroke", to: "relax" },
      },
    ],
  };
}

function button(
  direction: "close" | "open",
  from: number,
  to: number,
): IMotionFeatureCase {
  return {
    name: `dress-button-${direction}`,
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 241, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [placket(from)],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "button",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 246, column: 7 },
      ...AutoMovieMotionHumanDressing.fasten({
        fastener: {
          type: "button",
          button: { type: "site", entity: "placket", site: "face" },
          opening: { type: "site", entity: "placket", site: "opening" },
        },
        direction,
        duration: 0.45,
      }),
    }),
    promises: [
      { type: "order", instants: ["stroke", "relax"] },
      {
        type: "travel",
        point: { type: "site", prop: "placket", site: "face" },
        from: "stroke",
        to: "relax",
        measure: "distance",
        minimum: Math.abs(to - from) - AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      },
      {
        type: "contact",
        part: "rightHand",
        with: "placket",
        open: true,
        during: { type: "between", from: "stroke", to: "relax" },
      },
    ],
  };
}

const STROKE: number = 0.026;

const RADIUS: number = 0.004;

/** Where the button sits closed or open, before the chest on the right. */
const CENTRE: IAutoMovieVector3 = { x: -0.1, y: 1.15, z: 0.3 };

/** A zip pull riding a slider along `+X`, gripped from below and above. */
function pull(start: number): IAutoMovieMotionHumanProp {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const hardware: IAutoMoviePhysicalShape = {
    id: "hardware",
    kind: "box",
    material: "steel",
    halfExtents: { x: 0.003, y: RADIUS, z: 0.003 },
    transform: { position: CENTRE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  return rider(start, hardware, [
    toolCaseContact("slider", "slider", zero, { x: 0, y: 1, z: 0 }, across, {
      travel: STROKE,
      parts: [hardware.id],
    }),
    toolCaseContact(
      "face",
      "surface",
      { ...CENTRE, y: CENTRE.y + RADIUS },
      { x: 0, y: 1, z: 0 },
      across,
      { rides: "slider" },
    ),
    toolCaseContact(
      "back",
      "surface",
      { ...CENTRE, y: CENTRE.y - RADIUS },
      { x: 0, y: -1, z: 0 },
      across,
      { rides: "slider" },
    ),
  ]);
}

/** A sphere button riding a slider along `+X` past a circular aperture. */
function placket(start: number): IAutoMovieMotionHumanProp {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const toward: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const hardware: IAutoMoviePhysicalShape = {
    id: "hardware",
    kind: "sphere",
    material: "steel",
    radius: RADIUS,
    transform: { position: CENTRE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  return rider(start, hardware, [
    toolCaseContact("slider", "slider", zero, { x: 0, y: 1, z: 0 }, across, {
      travel: STROKE,
      parts: [hardware.id],
    }),
    toolCaseContact(
      "face",
      "surface",
      { ...CENTRE, z: CENTRE.z - RADIUS },
      toward,
      across,
      { rides: "slider" },
    ),
    toolCaseContact(
      "opening",
      "circular-aperture",
      { ...CENTRE, x: CENTRE.x + STROKE / 2 },
      across,
      toward,
      { radius: 0.006 },
    ),
  ]);
}

/** Fixed hardware whose sliding sites and shape start at `start` travel. */
function rider(
  start: number,
  hardware: IAutoMoviePhysicalShape,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieMotionHumanProp {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const slid = (point: IAutoMovieVector3, travel: number) => ({
    ...point,
    x: point.x + travel,
  });
  return {
    subject: "placket",
    frame: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    fixed: true,
    affordances,
    shapes: [hardware],
    tracks: [
      { articulation: "slider", start: 0, duration: 0, travel: () => start },
    ],
    articulate: ({ slider = 0 }): IAutoMovieMotionHumanProp.IPosed => ({
      affordances: affordances.map((affordance): IAutoMovieAffordance =>
        affordance.rides !== "slider"
          ? affordance
          : {
              ...affordance,
              frame: {
                ...affordance.frame,
                translation: slid(affordance.frame.translation, slider),
              },
            },
      ),
      shapes: [
        {
          ...hardware,
          transform: {
            ...hardware.transform,
            position: slid(CENTRE, slider),
          },
        },
      ],
    }),
  };
}
