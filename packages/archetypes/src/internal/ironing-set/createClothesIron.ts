import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const SHELL: string = "#3b7ab8";
const METAL: string = "#c3c7cc";
const GRIP: string = "#24272c";

/** Room under the bar where the author states none, metres. Authored. */
const GRIP_ROOM: number = 0.035;
/** Turn of the heat dial where the author states none, degrees. Authored. */
const DIAL_TURN: number = 270;
/** The front end of the bar's level part, ahead of the middle, in sole lengths. */
const GRIP_FRONT: number = 0.08;
/** How far the body reaches behind the middle, in sole lengths. */
const BODY_BACK: number = 0.46;

/**
 * The pointed plan of the sole from its square heel to its nose: shares of the
 * half width across and of the length from the heel.
 */
const PLAN: readonly { readonly across: number; readonly along: number }[] = [
  { across: 1, along: 0 },
  { across: 1, along: 0.45 },
  { across: 0.86, along: 0.65 },
  { across: 0.6, along: 0.82 },
  { across: 0.28, along: 0.94 },
];

/**
 * A steam iron lying on its soleplate, its pointed nose toward `+Z`, under a
 * handle that runs from its heel plate to its body, with a steam button on the
 * bar and a heat dial on the body.
 */
export function createClothesIron(
  params: AutoMovieArchetypeIroningSet.IIronParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = quantity<Dimension>("soleLength");
  const width = quantity<Dimension>("soleWidth");
  const sole = quantity<Dimension>("soleThickness");
  const body = quantity<Dimension>("bodyHeight");
  const rise = quantity<Dimension>("handleHeight");
  const diameter = quantity<Dimension>("handleDiameter");
  const dialDiameter = quantity<Dimension>("dialDiameter");
  const travel = quantity<Dimension>("buttonTravel");
  const radius = scaled(0.5, diameter);
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const shoulder = sum<Dimension>(sole, body);
  const bar = sum<Dimension>(shoulder, rise);
  const heel = scaled(-1, halfLength);
  const heelWidth = quantity<Dimension>("heelWidth");
  const buttonPlace = quantity<Dimension>("buttonAhead");
  const heelHeight = sum<Dimension>(sum<Dimension>(body, rise), radius);
  const heelCrown = scaled(0.25, heelHeight);
  const heelDepth = scaled(0.05, length);
  const gripFront = scaled(GRIP_FRONT, length);
  const foot = scaled(0.17, length);
  const dialPlace = scaled(-1, quantity<Dimension>("dialBehind"));
  const buttonTop = sum<Dimension>(
    sum<Dimension>(bar, radius),
    scaled(2, travel),
  );
  const outline = [
    ...PLAN.map(({ across, along }) => ({
      x: scaled(across, halfWidth),
      y: difference<Dimension>(halfLength, scaled(along, length)),
    })),
    { x: 0, y: scaled(-1, halfLength) },
    ...[...PLAN].reverse().map(({ across, along }) => ({
      x: scaled(-across, halfWidth),
      y: difference<Dimension>(halfLength, scaled(along, length)),
    })),
  ];
  const ring = (
    y: Bind,
    broad: number,
    long: number,
  ): readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieVector3,
    Dimension
  >[] => {
    const back = scaled(-BODY_BACK, length);
    const place = (along: number) =>
      sum<Dimension>(back, scaled(along * long, length));
    return [
      ...PLAN.map(({ across, along }) => ({
        x: scaled(across * broad, halfWidth),
        y,
        z: place(along),
      })),
      { x: 0, y, z: place(1) },
      ...[...PLAN].reverse().map(({ across, along }) => ({
        x: scaled(-across * broad, halfWidth),
        y,
        z: place(along),
      })),
    ];
  };
  return {
    type: "model",
    location,
    id: id ?? "ironingSet",
    name: "clothesIron",
    draw: {
      family: "ironingSet",
      units: IRONING_SET_UNITS,
      seed,
      fixed: {
        ...fixed,
        gripRoom: fixed.gripRoom ?? GRIP_ROOM,
        dialTurn: fixed.dialTurn ?? DIAL_TURN,
      },
      laws: openLaws<Dimension>(fixed, {
        heelWidth: scaled(0.72, width),
        buttonAhead: scaled(0.05, length),
        dialBehind: scaled(0.08, length),
      }),
      limits: statedLimits<Dimension>(fixed, IRONING_SET_UNITS, {
        heelWidth: "The heel plate has a positive width.",
        buttonAhead: "The button stands ahead of the sole's middle.",
        dialBehind: "The dial stands behind the sole's middle.",
      }),
      choices: {
        kind: {
          value: "clothesIron",
          options: {
            clothesIron: {
              limits: authoredLimits(IRONING_SET_UNITS, {
                soleLength: "The soleplate has a positive length.",
                soleWidth: "The soleplate has a positive width.",
                soleThickness: "The soleplate has a positive thickness.",
                bodyHeight: "The water body stands on the soleplate.",
                handleHeight: "The handle stands above the body.",
                handleDiameter: "A hand closes round a positive bar.",
                dialDiameter: "The dial has a positive diameter.",
                buttonDiameter: "The button has a positive diameter.",
                buttonTravel: "The button is pressed a positive distance.",
                gripRoom: "Fingers need room under the bar.",
                dialTurn: "The dial turns.",
                mass: "The iron has a positive mass.",
              }),
            },
            ironingBoard: {},
          },
        },
      },
      // Each row divides the height under the bar or places a control along the
      // iron's length and width.
      constraints: [
        {
          terms: {
            handleHeight: 1,
            handleDiameter: -0.5,
            dialDiameter: -0.25,
            gripRoom: -1,
          },
          minimum: 0,
          reason: "Fingers need room between the handle and the dial.",
        },
        {
          terms: { soleWidth: 0.5, dialDiameter: -1 },
          minimum: 0,
          reason: "The dial sits on the body.",
        },
        {
          terms: { soleLength: BODY_BACK, dialBehind: -1, dialDiameter: -0.5 },
          minimum: 0,
          reason: "The dial sits on the body.",
        },
        {
          terms: { soleLength: GRIP_FRONT, buttonAhead: -1, buttonDiameter: -0.5 },
          minimum: 0,
          reason: "The button stands on the level part of the bar.",
        },
        {
          terms: { soleWidth: 1, heelWidth: -1 },
          minimum: 0,
          reason: "The heel plate is no wider than the sole it stands on.",
        },
        {
          terms: { handleDiameter: 1, buttonDiameter: -1 },
          minimum: 0,
          reason: "The button stands in the handle's bar.",
        },
      ],
    },
    relations: [
      { type: "apart", things: ["dialKnob"], from: ["handle", "heelPlate"] },
    ],
    parts: [
      {
        id: "soleplate",
        shape: { type: "extrusion", outer: outline, depth: sole },
        color: METAL,
        surface: "steel",
      },
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            ring(sole, 0.94, 0.93),
            ring(sum<Dimension>(sole, scaled(0.45, body)), 0.88, 0.88),
            ring(shoulder, 0.62, 0.73),
          ],
        },
        color: SHELL,
        surface: "plastic",
      },
      {
        id: "heelPlate",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.5, heelWidth), y: 0 },
            { x: scaled(0.5, heelWidth), y: 0 },
            {
              center: { x: 0, y: difference(heelHeight, heelCrown) },
              radii: { x: scaled(0.5, heelWidth), y: heelCrown },
              from: 0,
              to: 180,
              segments: 16,
            },
          ],
          depth: heelDepth,
        },
        color: SHELL,
        surface: "plastic",
      },
      {
        id: "handle",
        shape: {
          type: "path",
          radius,
          round: true,
          points: [
            // The bar's round end lies in the heel plate and not beyond it.
            { x: 0, y: bar, z: sum(heel, radius) },
            { x: 0, y: bar, z: gripFront },
            { x: 0, y: sum(shoulder, scaled(0.6, rise)), z: foot },
            { x: 0, y: shoulder, z: foot },
          ],
        },
        color: GRIP,
        surface: "plastic",
      },
      {
        id: "button",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("buttonDiameter")),
          height: sum(radius, scaled(2, travel)),
        },
        color: "#e05a3a",
        surface: "plastic",
      },
      {
        id: "dialKnob",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dialDiameter),
          height: scaled(0.25, dialDiameter),
        },
        color: "#e8e8ea",
        surface: "plastic",
      },
      {
        id: "dialMark",
        shape: {
          type: "box",
          width: scaled(0.08, dialDiameter),
          height: scaled(0.03, dialDiameter),
          depth: scaled(0.4, dialDiameter),
        },
        color: "#c0392b",
        surface: "plastic",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, sole) },
          turn: { x: -90 },
        },
        child: { part: "soleplate" },
      },
      {
        parent: { part: null, offset: { y: sole, z: heel } },
        child: { part: "heelPlate", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: bar, z: buttonPlace } },
        child: { part: "button", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: shoulder, z: dialPlace } },
        child: { part: "dialKnob", align: { y: "min" } },
      },
      {
        parent: { part: "dialKnob", align: { y: "max" } },
        child: { part: "dialMark", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "steamButton",
        kind: "button",
        at: {
          part: null,
          offset: { y: buttonTop, z: buttonPlace },
        },
        travel,
        carries: ["button"],
        rides: null,
      },
      {
        id: "dial",
        kind: "knob",
        at: {
          part: null,
          offset: {
            y: sum(shoulder, scaled(0.25, dialDiameter)),
            z: dialPlace,
          },
        },
        travel: quantity<Dimension>("dialTurn"),
        grip: "precision",
        aperture: dialDiameter,
        carries: ["dialKnob", "dialMark"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "steamButtonPad",
        kind: "surface",
        at: { part: "button", align: { y: "max" } },
        width: quantity<Dimension>("buttonDiameter"),
        depth: quantity<Dimension>("buttonDiameter"),
      },
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: bar, z: scaled(-0.21, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: diameter,
        length: scaled(0.46, length),
      },
      {
        id: "soleplate",
        kind: "surface",
        at: {
          part: "soleplate",
          align: { x: "center", y: "center", z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        outline: "face",
      },
      {
        id: "heelRest",
        kind: "surface",
        at: {
          part: null,
          offset: { y: scaled(0.5, bar), z: heel },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: heelWidth,
        depth: bar,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "steel",
    },
  };
}
