import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;

/**
 * A slotted turner lying along `+Z`: handle, neck and a flat blade. The neck is
 * fast on the blade's upper side, so the blade alone touches the table.
 */
export function createSpatula(
  params: AutoMovieArchetypeKitchenUtensil.ISpatulaParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, slots = 3, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleWidth = quantity<Dimension>("handleWidth");
  const handleThickness = quantity<Dimension>("handleThickness");
  const axis = scaled(0.5, handleThickness);
  const neckRadius = scaled(0.5, quantity<Dimension>("neckDiameter"));
  const bladeLength = quantity<Dimension>("bladeLength");
  const bladeHalf = scaled(0.5, quantity<Dimension>("bladeWidth"));
  const bladeThickness = quantity<Dimension>("bladeThickness");
  const level = scaled(0.5, bladeThickness);
  const start = sum<Dimension>(handleLength, quantity("neckLength"));
  /** One of the slots, in equal steps across the blade from `-X`. */
  const slot = (index: number) => {
    const x = scaled((2 * (index + 1)) / (slots + 1) - 1, bladeHalf);
    const reach = scaled(0.5, quantity<Dimension>("slotWidth"));
    return [
      { x: difference(x, reach), y: scaled(0.25, bladeLength) },
      { x: sum(x, reach), y: scaled(0.25, bladeLength) },
      { x: sum(x, reach), y: scaled(0.75, bladeLength) },
      { x: difference(x, reach), y: scaled(0.75, bladeLength) },
    ];
  };
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "slotted spatula",
    draw: declareKitchenDraw({
      kind: "spatula",
      seed,
      fixed,
      reasons: {
        handleLength: "The handle has a positive length.",
        handleWidth: "The handle has a positive width.",
        handleThickness: "The handle has a positive thickness.",
        neckLength: "The neck joins handle and blade.",
        bladeLength: "The blade has a positive length.",
        bladeWidth: "The blade has a positive width.",
        bladeThickness: "The blade has a positive thickness.",
        mass: "The spatula has a positive mass.",
      },
      open: {
        neckDiameter: [
          scaled(0.7, handleThickness),
          "The neck is a positive diameter.",
        ],
        slotWidth: [
          scaled(0.06, quantity<Dimension>("bladeWidth")),
          "The fat runs off through the slots.",
        ],
      },
      // The rows order the thicknesses of one turner and divide its blade.
      constraints: [
        {
          terms: { bladeWidth: 0.8 / (slots + 1), slotWidth: -1 },
          minimum: 0,
          reason: "The slots leave steel between them.",
        },
        {
          terms: { handleThickness: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The neck runs into the handle.",
        },
        {
          terms: { handleThickness: 1, bladeThickness: -1 },
          minimum: 0,
          reason: "The blade is thinner than the handle.",
        },
      ],
    }),
    parts: [
      {
        id: "handle",
        shape: {
          type: "oval",
          across: scaled(0.5, handleWidth),
          along: axis,
          sides: 16,
          latitudes: 3,
          from: { part: null, offset: { y: axis } },
          to: { part: null, offset: { y: axis, z: handleLength } },
          start: axis,
        },
        color: "#2b2f33",
        surface: "plastic",
      },
      {
        id: "neck",
        shape: {
          type: "strut",
          radius: neckRadius,
          from: { part: null, offset: { y: axis, z: handleLength } },
          to: {
            part: null,
            offset: {
              y: sum(level, neckRadius),
              z: sum(start, scaled(0.1, bladeLength)),
            },
          },
        },
        color: "#c5c9ce",
        surface: "steel",
      },
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.55, bladeHalf), y: 0 },
            { x: scaled(0.55, bladeHalf), y: 0 },
            { x: bladeHalf, y: scaled(0.3, bladeLength) },
            { x: bladeHalf, y: bladeLength },
            { x: scaled(-1, bladeHalf), y: bladeLength },
            { x: scaled(-1, bladeHalf), y: scaled(0.3, bladeLength) },
          ],
          holes: Array.from({ length: slots }, (_, index) => slot(index)),
          depth: bladeThickness,
        },
        color: "#c5c9ce",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: level, z: start }, turn: { x: 90 } },
        child: { part: "blade" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: handleThickness,
        length: handleLength,
      },
      {
        id: "workingFace",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: {
            y: bladeThickness,
            z: sum(start, scaled(0.5, bladeLength)),
          },
        },
        width: quantity<Dimension>("bladeWidth"),
        depth: bladeLength,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
