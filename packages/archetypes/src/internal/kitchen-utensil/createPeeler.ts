import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;

/** A Y-shaped peeler lying along `+Z`: handle, two arms and a blade. */
export function createPeeler(
  params: AutoMovieArchetypeKitchenUtensil.IPeelerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, handleDiameter);
  const half = scaled(0.5, quantity<Dimension>("headWidth"));
  const headLength = quantity<Dimension>("headLength");
  const end = sum<Dimension>(handleLength, headLength);
  const armRadius = scaled(0.18, handleDiameter);
  const bladeDepth = quantity<Dimension>("bladeDepth");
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
      },
      constraints: [
        {
          terms: { headWidth: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The arms spread from the handle to the blade.",
        },
      ],
    }),
    parts: [
      {
        id: "handle",
        shape: {
          type: "oval",
          across: radius,
          along: radius,
          sides: 16,
          latitudes: 3,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: handleLength } },
          start: radius,
        },
        color: "#2b2f33",
        surface: "plastic",
      },
      {
        id: "armLeft",
        shape: {
          type: "strut",
          radius: armRadius,
          from: { part: null, offset: { y: radius, z: handleLength } },
          to: { part: null, offset: { x: half, y: radius, z: end } },
        },
        color: "#c5c9ce",
        surface: "steel",
      },
      {
        id: "armRight",
        shape: {
          type: "strut",
          radius: armRadius,
          from: { part: null, offset: { y: radius, z: handleLength } },
          to: { part: null, offset: { x: scaled(-1, half), y: radius, z: end } },
        },
        color: "#c5c9ce",
        surface: "steel",
      },
      {
        id: "blade",
        shape: {
          type: "box",
          width: quantity<Dimension>("headWidth"),
          height: scaled(0.08, bladeDepth),
          depth: bladeDepth,
        },
        color: "#dfe2e6",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: radius, z: end } },
        child: { part: "blade" },
      },
    ],
    sites: [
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
        id: "bladeEdge",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "blade",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: quantity<Dimension>("headWidth"),
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
