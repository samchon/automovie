import { AutoMovieCoreFilmTolerance } from "@automovie/core";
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
  ];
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
    performers: [{ subject: "a", body: "m-average" }],
    props: [pull(from)],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "zip",
      template: AutoMovieMotionHumanDressing.fasten,
      params: {
        fastener: {
          type: "zip",
          pull: [site("face"), site("back")],
          articulation: "slider",
        },
        direction,
        duration: 0.45,
      },
    }).node,
    promises: [
      { type: "order", instants: ["stroke", "relax"] },
      {
        type: "travel",
        point: { type: "site", prop: "placket", site: "face" },
        from: "stroke",
        to: "relax",
        measure: "distance",
        minimum: Math.abs(to - from) - AutoMovieCoreFilmTolerance.RIGID,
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
    performers: [{ subject: "a", body: "m-average" }],
    props: [placket(from)],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "button",
      template: AutoMovieMotionHumanDressing.fasten,
      params: {
        fastener: {
          type: "button",
          button: { type: "site", entity: "placket", site: "face" },
          opening: { type: "site", entity: "placket", site: "opening" },
        },
        direction,
        duration: 0.45,
      },
    }).node,
    promises: [
      { type: "order", instants: ["stroke", "relax"] },
      {
        type: "travel",
        point: { type: "site", prop: "placket", site: "face" },
        from: "stroke",
        to: "relax",
        measure: "distance",
        minimum: Math.abs(to - from) - AutoMovieCoreFilmTolerance.RIGID,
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
