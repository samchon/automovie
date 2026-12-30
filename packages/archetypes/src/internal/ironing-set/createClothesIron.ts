import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { CLOTHES_IRON_BUILD } from "./CLOTHES_IRON_BUILD";
import { IRONING_SET_COLORS } from "./IRONING_SET_COLORS";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

/**
 * A steam iron lying on its soleplate, its pointed nose toward `+Z`, under a
 * handle that runs from its heel plate to its body, with a steam button on the
 * bar and a heat dial on the body.
 */
export function createClothesIron(
  params: AutoMovieArchetypeIroningSet.IIronParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, colors: chosen, ...fixed } = params;
  const form = { ...CLOTHES_IRON_BUILD, ...build };
  const colors = { ...IRONING_SET_COLORS.clothesIron, ...chosen };
  const { mark, plan } = form;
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
  const heelCrown = scaled(form.heel.crown, heelHeight);
  const heelDepth = scaled(form.heel.deep, length);
  const gripFront = scaled(form.bar.front, length);
  const foot = scaled(form.bar.foot, length);
  const dialPlace = scaled(-1, quantity<Dimension>("dialBehind"));
  const buttonTop = sum<Dimension>(
    sum<Dimension>(bar, radius),
    scaled(form.button, travel),
  );
  // A hand closes round the bar between the heel plate and the button.
  const palmBack = sum(heel, heelDepth);
  const palmFront = difference(
    buttonPlace,
    scaled(0.5, quantity<Dimension>("buttonDiameter")),
  );
  const outline = [
    ...plan.map(({ across, along }) => ({
      x: scaled(across, halfWidth),
      y: difference<Dimension>(halfLength, scaled(along, length)),
    })),
    { x: 0, y: scaled(-1, halfLength) },
    ...[...plan].reverse().map(({ across, along }) => ({
      x: scaled(scaled<never>(-1, across), halfWidth),
      y: difference<Dimension>(halfLength, scaled(along, length)),
    })),
  ];
  const ring = (
    y: Bind,
    { wide: broad, long }: AutoMovieArchetypeIroningSet.IIronLevel,
  ): readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieVector3,
    Dimension
  >[] => {
    const back = scaled(scaled<never>(-1, form.back), length);
    const place = (along: number) =>
      sum<Dimension>(back, scaled(scaled<never>(along, long), length));
    return [
      ...plan.map(({ across, along }) => ({
        x: scaled(scaled<never>(across, broad), halfWidth),
        y,
        z: place(along),
      })),
      { x: 0, y, z: place(1) },
      ...[...plan].reverse().map(({ across, along }) => ({
        x: scaled(scaled<never>(scaled<never>(-1, across), broad), halfWidth),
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
        dialTurn: fixed.dialTurn ?? DIAL_TURN,
      },
      // Estimates, which stand until the author states the sizes.
      laws: {
        heelWidth: scaled(0.72, width),
        buttonAhead: scaled(0.05, length),
        dialBehind: scaled(0.08, length),
      },
      limits: authoredLimits<Dimension>(IRONING_SET_UNITS, {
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
                ...(fixed.gripRoom !== undefined && {
                  gripRoom: "Fingers need room under the bar.",
                }),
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
        ...(fixed.gripRoom === undefined
          ? []
          : [
              {
                terms: {
                  handleHeight: 1,
                  handleDiameter: -0.5,
                  dialDiameter: scaled<never>(-1, form.dial),
                  gripRoom: -1,
                },
                minimum: 0,
                reason: "Fingers need room between the handle and the dial.",
              },
            ]),
        {
          terms: { soleWidth: form.top.wide, dialDiameter: -1 },
          minimum: 0,
          reason: "The dial sits on the body.",
        },
        {
          terms: { soleLength: form.back, dialBehind: -1, dialDiameter: -0.5 },
          minimum: 0,
          reason: "The dial sits on the body.",
        },
        {
          terms: { soleLength: form.bar.front, buttonAhead: -1, buttonDiameter: -0.5 },
          minimum: 0,
          reason: "The button stands on the level part of the bar.",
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
        color: colors.sole,
        surface: "steel",
      },
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            ring(sole, form.foot),
            ring(sum<Dimension>(sole, scaled(form.waist.up, body)), form.waist),
            ring(shoulder, form.top),
          ],
        },
        color: colors.shell,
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
            },
          ],
          depth: heelDepth,
        },
        color: colors.shell,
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
            { x: 0, y: sum(shoulder, scaled(form.bar.bend, rise)), z: foot },
            { x: 0, y: shoulder, z: foot },
          ],
        },
        color: colors.grip,
        surface: "plastic",
      },
      {
        id: "button",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("buttonDiameter")),
          height: sum(radius, scaled(form.button, travel)),
        },
        color: colors.button,
        surface: "plastic",
      },
      {
        id: "dialKnob",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dialDiameter),
          height: scaled(form.dial, dialDiameter),
        },
        color: colors.dial,
        surface: "plastic",
      },
      {
        id: "dialMark",
        shape: {
          type: "box",
          width: scaled(mark.wide, dialDiameter),
          height: scaled(mark.high, dialDiameter),
          depth: scaled(mark.long, dialDiameter),
        },
        color: colors.mark,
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
    fits: [
      // The handle's round ends seat in the heel plate and body, and the steam button rises from its axis.
      { parts: ["handle", "heelPlate", "body", "button"], depth: radius },
      // The heel plate overlaps the rear of the tapered body.
      {
        parts: ["heelPlate", "body"],
        enabled: { operator: ">", left: sum<never>(form.heel.deep, form.back), right: 0.5 },
        depth: scaled(difference<never>(sum<never>(form.heel.deep, form.back), 0.5), length),
      },
    ],
    joints: [
      {
        id: "steamButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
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
        kind: "hinge",
        label: "knob",
        at: {
          part: null,
          offset: {
            y: sum(shoulder, scaled(form.dial, dialDiameter)),
            z: dialPlace,
          },
        },
        travel: quantity<Dimension>("dialTurn"),
        aperture: dialDiameter,
        carries: ["dialKnob", "dialMark"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "steamButtonPush",
        at: { part: "button", align: { y: "max" } },
        width: quantity<Dimension>("buttonDiameter"),
        depth: quantity<Dimension>("buttonDiameter"),
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: bar, z: scaled(0.5, sum(palmBack, palmFront)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: diameter,
        length: difference(palmFront, palmBack),
      },
      {
        id: "soleplate",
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
type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Turn of the heat dial where the author states none, degrees. Estimated. */
const DIAL_TURN: number = 270;
