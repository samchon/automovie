import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * A balloon whisk lying along `+Z` on the butt of its handle and on the belly
 * of its wire loops, so that its axis rises toward the loops.
 */
export function createWhisk(
  params: AutoMovieArchetypeKitchenUtensil.IWhiskParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, loops = 6, colors, ...fixed } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const handleRadius = scaled(0.5, handleDiameter);
  const half = scaled(0.5, quantity<Dimension>("headWidth"));
  const headLength = quantity<Dimension>("headLength");
  const wire = scaled(0.5, quantity<Dimension>("wireDiameter"));
  const crown = difference<Dimension>(headLength, half);
  const neck: IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelAnchor,
    Dimension
  > = {
    part: null,
    offset: { y: handleRadius },
    facing: {
      out: { x: 0, y: 1, z: 0 },
      along: {
        to: {
          part: null,
          offset: { y: sum(half, wire), z: sum(handleLength, crown) },
        },
      },
    },
    reach: { x: handleLength },
  };
  const sizing = declareKitchenDraw({
    kind: "whisk",
    seed,
    fixed,
    reasons: {
      handleLength: "The handle has a positive length.",
      handleDiameter: "The handle is a positive diameter.",
      headLength: "The loops reach beyond the handle.",
      headWidth: "The loops have a positive width.",
      wireDiameter: "The wire is a positive diameter.",
      mass: "The whisk has a positive mass.",
    },
    // Estimates, which stand until the author states the sizes.
    open: {
      rootWidth: [
        scaled(0.6, handleDiameter),
        "The wires leave the handle in a ring.",
      ],
    },
    // The loops run forward to their crown and are fast in the handle.
    constraints: [
      {
        terms: { headLength: 1, headWidth: -0.5 },
        minimum: 0,
        reason: "Each loop reaches at least the radius of its crown.",
      },
      {
        terms: { handleDiameter: 1, rootWidth: -1, wireDiameter: -1 },
        minimum: 0,
        reason: "The wires end within the handle.",
      },
    ],
  });
  const draw = {
    ...sizing,
    units: { ...sizing.units, loops: "" as const },
    fixed: { ...sizing.fixed, loops },
    limits: {
      ...sizing.limits,
      loops: countLimit<Dimension>(1, "A whisk has a loop to beat with.", MOST_COPIES),
    },
  };
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "whisk",
    draw,
    stands: true,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: handleRadius,
          round: true,
          from: { part: null, offset: { y: handleRadius } },
          to: neck,
        },
        color: painted.handle,
        surface: "plastic",
      },
      {
        id: "wire",
        shape: {
          type: "path",
          radius: wire,
          round: true,
          points: [
            { x: scaled(0.5, quantity<Dimension>("rootWidth")), y: 0, z: 0 },
            {
              center: { x: 0, y: crown },
              radii: { x: half, y: half },
              from: 0,
              to: 90,
            },
          ],
        },
        color: painted.steel,
        surface: "steel",
      },
    ],
    repeats: [
      {
        parts: ["wire"],
        // Two opposite wires make a loop. The quarter turn lays the first loop
        // upright, so that a wire touches the table at any count.
        at: { part: "handle", align: { y: "max" }, turn: { y: 90 } },
        course: { type: "circle" },
        count: scaled<never>(2, loops),
      },
    ],
    // A path keeps the model's frame unless a connection gives it its copy's.
    // The wires are fast in the handle and cross at the crown.
    fits: [{ parts: ["handle", "wire"], depth: wire }],
    connections: [{ parent: { part: null }, child: { part: "wire" } }],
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
        id: "workingFace",
        at: {
          part: "handle",
          align: { y: "max" },
          offset: { y: sum(headLength, wire) },
        },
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
