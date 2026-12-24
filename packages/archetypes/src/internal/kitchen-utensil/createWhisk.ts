import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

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
 * A balloon whisk lying along `+Z` on the butt of its handle and on the belly
 * of its wire loops, so that its axis rises toward the loops.
 */
export function createWhisk(
  params: AutoMovieArchetypeKitchenUtensil.IWhiskParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, loops = 6, ...fixed } = params;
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
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "whisk",
    draw: declareKitchenDraw({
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
      // Both rows order the lengths and widths of the one head.
      constraints: [
        {
          terms: { headLength: 1, headWidth: -0.5 },
          minimum: 0,
          reason: "Each loop reaches at least the radius of its crown.",
        },
        {
          terms: { headWidth: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The loops are wider than the handle.",
        },
      ],
    }),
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
        color: "#2b2f33",
        surface: "plastic",
      },
      {
        id: "wire",
        shape: {
          type: "path",
          radius: wire,
          round: true,
          points: [
            { x: scaled(0.3, handleDiameter), y: 0, z: 0 },
            {
              center: { x: 0, y: crown },
              radii: { x: half, y: half },
              from: 0,
              to: 90,
              segments: 10,
            },
          ],
        },
        color: "#cfd2d6",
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
        count: 2 * loops,
      },
    ],
    // A path keeps the model's frame unless a connection gives it its copy's.
    connections: [{ parent: { part: null }, child: { part: "wire" } }],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "workingFace",
        kind: "surface",
        direction: "along",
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
