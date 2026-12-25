import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * A slotted turner lying along `+Z`: handle, neck and a flat blade. The neck is
 * fast on the blade's upper side, so the blade alone touches the table.
 */
export function createSpatula(
  params: AutoMovieArchetypeKitchenUtensil.ISpatulaParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, slots = 3, colors, ...fixed } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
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
  const slotLength = quantity<Dimension>("slotLength");
  const rootHalf = scaled(0.5, quantity<Dimension>("bladeRoot"));
  const shoulder = quantity<Dimension>("shoulderLength");
  /** One of the slots, in equal steps across the blade from `-X`. */
  const slot = (index: number) => {
    const near = scaled(0.5, difference<Dimension>(bladeLength, slotLength));
    const far = scaled(0.5, sum<Dimension>(bladeLength, slotLength));
    const x = scaled((2 * (index + 1)) / (slots + 1) - 1, bladeHalf);
    const reach = scaled(0.5, quantity<Dimension>("slotWidth"));
    return [
      { x: difference(x, reach), y: near },
      { x: sum(x, reach), y: near },
      { x: sum(x, reach), y: far },
      { x: difference(x, reach), y: far },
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
      // Estimates, which stand until the author states the sizes.
      open: {
        neckDiameter: [
          scaled(0.7, handleThickness),
          "The neck is a positive diameter.",
        ],
        slotWidth: [
          scaled(0.06, quantity<Dimension>("bladeWidth")),
          "The fat runs off through the slots.",
        ],
        slotLength: [scaled(0.5, bladeLength), "Each slot has a length."],
        bladeRoot: [
          scaled(0.55, quantity<Dimension>("bladeWidth")),
          "The blade has a width at the neck.",
        ],
        shoulderLength: [
          scaled(0.3, bladeLength),
          "The blade widens from the neck.",
        ],
      },
      // The rows order the thicknesses of one turner and divide its blade.
      constraints: [
        {
          terms: { bladeWidth: 1 / (slots + 1), slotWidth: -1 },
          minimum: 0,
          reason: "The slots leave steel between them.",
        },
        {
          terms: { handleThickness: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The neck runs into the handle.",
        },
        {
          terms: { bladeLength: 1, slotLength: -1 },
          minimum: 0,
          reason: "The slots end within the blade.",
        },
        {
          terms: { bladeLength: 1, shoulderLength: -1 },
          minimum: 0,
          reason: "The blade reaches its width before its end.",
        },
        {
          terms: { bladeWidth: 1, bladeRoot: -1 },
          minimum: 0,
          reason: "The blade is no wider at the neck.",
        },
        {
          terms: { bladeLength: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The neck is fast on the blade.",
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
          from: { part: null, offset: { y: axis } },
          to: { part: null, offset: { y: axis, z: handleLength } },
          start: axis,
        },
        color: painted.handle,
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
              // It lies on the blade over its own width.
              z: sum(start, scaled(2, neckRadius)),
            },
          },
        },
        color: painted.steel,
        surface: "steel",
      },
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, rootHalf), y: 0 },
            { x: rootHalf, y: 0 },
            { x: bladeHalf, y: shoulder },
            { x: bladeHalf, y: bladeLength },
            { x: scaled(-1, bladeHalf), y: bladeLength },
            { x: scaled(-1, bladeHalf), y: shoulder },
          ],
          holes: Array.from({ length: slots }, (_, index) => slot(index)),
          depth: bladeThickness,
        },
        color: painted.steel,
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
        symmetry: "half",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: handleThickness,
        length: handleLength,
      },
      {
        id: "workingFace",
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
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;

type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
