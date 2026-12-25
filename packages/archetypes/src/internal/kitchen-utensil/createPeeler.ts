import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * A Y-shaped peeler lying along `+Z`: a handle, two arms and a slotted blade
 * across their ends whose cutting face looks out along `+Z`. A stated `swivel` lets the
 * blade turn about its own length.
 */
export function createPeeler(
  params: AutoMovieArchetypeKitchenUtensil.IPeelerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, colors, ...fixed } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, handleDiameter);
  const headWidth = quantity<Dimension>("headWidth");
  const half = scaled(0.5, headWidth);
  const headLength = quantity<Dimension>("headLength");
  const end = sum<Dimension>(handleLength, headLength);
  const bend = sum<Dimension>(handleLength, quantity("bendPlace"));
  const armRadius = scaled(0.5, quantity<Dimension>("armDiameter"));
  const bladeDepth = quantity<Dimension>("bladeDepth");
  const slotHalf = scaled(0.5, quantity<Dimension>("slotLength"));
  const slotRise = scaled(0.5, quantity<Dimension>("slotWidth"));
  const arm = (
    side: 1 | -1,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: side > 0 ? "armLeft" : "armRight",
    shape: {
      type: "path",
      radius: armRadius,
      round: true,
      points: [
        { x: 0, y: radius, z: handleLength },
        { x: scaled(side, half), y: radius, z: bend },
        { x: scaled(side, half), y: radius, z: end },
      ],
    },
    color: painted.steel,
    surface: "steel",
  });
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "peeler",
    draw: declareKitchenDraw({
      kind: "peeler",
      seed,
      fixed,
      reasons: {
        handleLength: "The handle has a positive length.",
        handleDiameter: "The handle is a positive diameter.",
        headLength: "The arms reach beyond the handle.",
        headWidth: "The blade spans between the arms.",
        bladeDepth: "The blade has a positive depth.",
        mass: "The peeler has a positive mass.",
        ...(fixed.swivel === undefined
          ? {}
          : { swivel: "A blade that swivels turns." }),
      },
      // Estimates, which stand until the author states the sizes.
      open: {
        armDiameter: [
          scaled(0.36, handleDiameter),
          "The arms are a positive diameter.",
        ],
        bladeThickness: [
          scaled(0.08, bladeDepth),
          "The blade has a positive thickness.",
        ],
        slotWidth: [scaled(0.3, bladeDepth), "The peel passes the slot."],
        slotLength: [scaled(0.8, headWidth), "The slot runs along the blade."],
        bendPlace: [
          scaled(0.55, headLength),
          "The arms spread before they run straight.",
        ],
        endLength: [
          scaled(0.25, handleDiameter),
          "The handle rounds off at the head.",
        ],
      },
      // The slot is a hole of the blade, and the arms run forward to it.
      constraints: [
        {
          terms: { bladeDepth: 1, slotWidth: -1 },
          minimum: 0,
          reason: "The slot leaves the blade its two edges.",
        },
        {
          terms: { headWidth: 1, slotLength: -1, armDiameter: -1 },
          minimum: 0,
          reason: "The slot ends between the arms.",
        },
        {
          terms: { headLength: 1, bendPlace: -1 },
          minimum: 0,
          reason: "The arms bend before the blade.",
        },
      ],
    }),
    // The handle lies on the table and holds the rest off it.
    relations: [{ type: "above", things: ["armLeft", "armRight", "blade"] }],
    parts: [
      {
        id: "handle",
        shape: {
          type: "oval",
          across: radius,
          along: radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: handleLength } },
          start: radius,
          end: quantity<Dimension>("endLength"),
        },
        color: painted.handle,
        surface: "plastic",
      },
      arm(1),
      arm(-1),
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, half), y: scaled(-0.5, bladeDepth) },
            { x: half, y: scaled(-0.5, bladeDepth) },
            { x: half, y: scaled(0.5, bladeDepth) },
            { x: scaled(-1, half), y: scaled(0.5, bladeDepth) },
          ],
          holes: [
            [
              { x: scaled(-1, slotHalf), y: scaled(-1, slotRise) },
              { x: slotHalf, y: scaled(-1, slotRise) },
              { x: slotHalf, y: slotRise },
              { x: scaled(-1, slotHalf), y: slotRise },
            ],
          ],
          depth: quantity<Dimension>("bladeThickness"),
        },
        color: painted.blade,
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: radius, z: end } },
        child: { part: "blade" },
      },
    ],
    fits: [
      // Both arms start inside the handle's rounded end dome.
      {
        parts: ["handle", "armLeft", "armRight"],
        depth: {
          operator: "max",
          left: armRadius,
          right: quantity<Dimension>("endLength"),
        },
      },
      // Both arms' round ends hold the blade's edges.
      { parts: ["blade", "armLeft", "armRight"], depth: armRadius },
    ],
    ...(fixed.swivel === undefined
      ? {}
      : {
          joints: [
            {
              id: "swivel",
              kind: "hinge",
              at: {
                part: null,
                offset: { y: radius, z: end },
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
              },
              travel: quantity<Dimension>("swivel"),
              reverse: quantity<Dimension>("swivel"),
              carries: ["blade"],
              rides: null,
            } as const,
          ],
        }),
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "bladeEdge",
        symmetry: "none",
        at: {
          part: "blade",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: scaled(2, slotHalf),
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;

type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
