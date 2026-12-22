import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { IRONING_SET_UNITS } from "./IRONING_SET_UNITS";

type Dimension = AutoMovieArchetypeIroningSet.Dimension;
type Affordance = AutoMovieArchetypeIroningSet.Affordance;

const SHELL: string = "#3b7ab8";
const METAL: string = "#c3c7cc";

/**
 * A hand iron lying on its soleplate, its pointed nose toward `+Z`, under a
 * closed handle with a steam button on the bar and a heat dial on the body.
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
  const radius = scaled(0.5, diameter);
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const shoulder = sum<Dimension>(sole, body);
  const bar = sum<Dimension>(shoulder, rise);
  const reach = scaled(0.32, length);
  const nose = scaled(-1, halfLength);
  const outline = [
    { x: scaled(-1, halfWidth), y: halfLength },
    { x: halfWidth, y: halfLength },
    { x: halfWidth, y: scaled(-0.1, length) },
    { x: 0, y: nose },
    { x: scaled(-1, halfWidth), y: scaled(-0.1, length) },
  ];
  const ring = (
    y: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    x: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    front: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ) => [
    { x: scaled(-1, x), y, z: scaled(-0.45, length) },
    { x, y, z: scaled(-0.45, length) },
    { x, y, z: front },
    { x: scaled(-1, x), y, z: front },
  ];
  return {
    type: "model",
    location,
    id: id ?? "ironingSet",
    name: "clothesIron",
    draw: {
      family: "ironingSet",
      units: IRONING_SET_UNITS,
      seed,
      fixed,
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
                mass: "The iron has a positive mass.",
              }),
            },
            ironingBoard: {},
          },
        },
      },
      constraints: [
        {
          terms: { handleHeight: 1, handleDiameter: -0.5 },
          minimum: 0.035,
          reason: "Fingers need room behind the handle.",
        },
        {
          terms: { soleWidth: 1, dialDiameter: -1 },
          minimum: 0,
          reason: "The dial sits on the body.",
        },
      ],
    },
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
            ring(sole, scaled(0.9, halfWidth), scaled(0.2, length)),
            ring(shoulder, scaled(0.6, halfWidth), scaled(0.05, length)),
          ],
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
            { x: 0, y: shoulder, z: scaled(-1, reach) },
            { x: 0, y: bar, z: scaled(-1, reach) },
            { x: 0, y: bar, z: scaled(0.5, reach) },
            { x: 0, y: shoulder, z: scaled(0.5, reach) },
          ],
        },
        color: "#24272c",
        surface: "plastic",
      },
      {
        id: "button",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("buttonDiameter")),
          height: scaled(2, quantity<Dimension>("buttonTravel")),
        },
        color: "#e05a3a",
        surface: "plastic",
      },
      {
        id: "dial",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("dialDiameter")),
          height: scaled(0.25, quantity<Dimension>("dialDiameter")),
        },
        color: "#e8e8ea",
        surface: "plastic",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: scaled(0.5, sole) }, turn: { x: -90 } },
        child: { part: "soleplate" },
      },
      {
        parent: { part: null, offset: { y: sum(bar, radius) } },
        child: { part: "button", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: shoulder, z: scaled(-0.05, length) },
        },
        child: { part: "dial", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "steamButton",
        kind: "button",
        at: {
          part: null,
          offset: { y: sum(bar, radius) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("buttonTravel"),
        carries: ["button"],
        rides: null,
      },
      {
        id: "dial",
        kind: "knob",
        at: {
          part: null,
          offset: { y: shoulder, z: scaled(-0.05, length) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: 270,
        carries: ["dial"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: bar, z: scaled(-0.25, reach) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: diameter,
        length: difference(scaled(1.5, reach), diameter),
      },
      {
        id: "soleplate",
        kind: "surface",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: scaled(0.6, length),
      },
      {
        id: "heelRest",
        kind: "surface",
        at: {
          part: null,
          offset: { y: scaled(0.5, shoulder), z: nose },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: shoulder,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "plastic",
      rests: "steel",
    },
  };
}
