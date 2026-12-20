import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDressing } from "../../../templates/everyday/dressing/AutoMovieMotionHumanDressing";
import { toolCaseContact } from "../internal/toolCaseContact";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A button on a fixed placket is pinched and carried along its slider through
 * the opening, with the pinch held from the start of the stroke to its end.
 */
export function fastenFeatures(stage: {
  button?: IAutoMovieBody;
  zip?: IAutoMovieBody;
  separating?: { pin: IAutoMovieBody; pull: IAutoMovieBody };
} = {}): readonly IMotionFeatureCase[] {
  return [
    button("close", 0, STROKE, stage.button),
    button("open", STROKE, 0, stage.button),
    zip("open", 0, STROKE, stage.zip),
    zip("close", STROKE, 0, stage.zip),
    separatingZip(stage.separating),
  ];
}

/**
 * Closing a separating zip seats the pin in its retainer with one hand and then
 * draws the pull along the teeth with the other.
 */
function separatingZip(parts?: { pin: IAutoMovieBody; pull: IAutoMovieBody }): IMotionFeatureCase {
  const face = (id: string) =>
    ({ type: "site", entity: "jacket", site: id }) as const;
  return {
    name: "dress-separating-zip-close",
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 42, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [jacket(need(parts, "Separating zip needs measured pin and pull bodies."))]; },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "zip",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 47, column: 7 },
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
function jacket(parts: { pin: IAutoMovieBody; pull: IAutoMovieBody }): IAutoMovieMotionPerformance.IProp {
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
  return slidingProp("jacket", affordances, [
    { id: "pin", axis: inward, travel: PIN_TRAVEL, start: 0, body: parts.pin, shape: body },
    { id: "pull", axis: out, travel: PULL_TRAVEL, start: 0, body: parts.pull, shape: tab },
  ]);
}

/** A zip pull pinched between thumb and index is drawn to its stop. */
function zip(
  direction: "close" | "open",
  from: number,
  to: number,
  body?: IAutoMovieBody,
): IMotionFeatureCase {
  const site = (id: string) =>
    ({ type: "site", entity: "placket", site: id }) as const;
  return {
    name: `dress-zip-${direction}`,
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 169, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [pull(from, need(body, "Zip needs its measured slider body."))]; },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "zip",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 174, column: 7 },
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
  body?: IAutoMovieBody,
): IMotionFeatureCase {
  return {
    name: `dress-button-${direction}`,
    location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 214, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() { return [placket(from, need(body, "Button needs its measured slider body."))]; },
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "button",
      location: { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 219, column: 7 },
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
function pull(start: number, body: IAutoMovieBody): IAutoMovieMotionPerformance.IProp {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const across: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const hardware: IAutoMoviePhysicalShape = {
    id: "hardware",
    kind: "box",
    material: "steel",
    halfExtents: { x: 0.003, y: RADIUS, z: 0.003 },
    transform: { position: CENTRE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  return slidingProp("placket", [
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
  ], [{ id: "slider", axis: across, travel: STROKE, start, body, shape: hardware }]);
}

/** A sphere button riding a slider along `+X` past a circular aperture. */
function placket(start: number, body: IAutoMovieBody): IAutoMovieMotionPerformance.IProp {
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
  return slidingProp("placket", [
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
  ], [{ id: "slider", axis: across, travel: STROKE, start, body, shape: hardware }]);
}

/** Each moving link carries both its collider and its contact sites. */
function slidingProp(
  id: string,
  affordances: readonly IAutoMovieAffordance[],
  links: readonly {
    id: string;
    axis: IAutoMovieVector3;
    travel: number;
    start: number;
    body: IAutoMovieBody;
    shape: IAutoMoviePhysicalShape;
  }[],
): IAutoMovieMotionPerformance.IProp {
  const location = { file: "packages/motions/src/executable/cases/feature/fastenFeatures.ts", line: 331, column: 1 };
  const rest = AutoMovieGeometryTransform.identity();
  return {
    id, location, fixed: true, points: {},
    frame: { position: rest.translation, rotation: rest.rotation },
    travels: Object.fromEntries(links.map((link) => [link.id, link.start])),
    subject: {
      type: "supplied-model", id, location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id,
            bones: [
              { bone: id, parent: null, rest, joint: { type: "fixed" } },
              ...links.map(({ id: bone, axis, travel }) => ({
                bone, parent: id, rest,
                joint: { type: "prismatic" as const, axis, limit: { type: "range" as const, min: 0, max: travel } },
              })),
            ],
          },
          bodies: links.map(({ id: link, body, shape }) => ({ link, body, shapes: [shape], parts: [] })),
          sites: affordances.map((affordance) => ({
            id: affordance.id, link: affordance.rides ?? id, affordance,
          })),
          slots: [], effectors: [],
        },
      },
    },
  };
}
