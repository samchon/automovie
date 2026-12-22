import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { declareKitchenDraw } from "./declareKitchenDraw";

type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;
type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;

const WOOD: string = "#c79a63";

/** A rolling pin lying along `X`, a turned handle at each end. */
export function createRollingPin(
  params: AutoMovieArchetypeKitchenUtensil.IRollingPinParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const barrelLength = quantity<Dimension>("barrelLength");
  const barrelDiameter = quantity<Dimension>("barrelDiameter");
  const radius = scaled(0.5, barrelDiameter);
  const half = scaled(0.5, barrelLength);
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const grip = scaled(0.5, handleDiameter);
  const middle = sum<Dimension>(half, scaled(0.5, handleLength));
  const handle = (name: string) => ({
    id: name,
    shape: {
      type: "tube" as const,
      segments: 32,
      stations: [
        { y: 0, outer: scaled(0.6, grip) },
        { y: scaled(0.2, handleLength), outer: grip },
        { y: scaled(0.85, handleLength), outer: grip },
        { y: handleLength, outer: scaled(0.6, grip) },
      ],
    },
    color: WOOD,
    surface: "wood" as const,
  });
  return {
    type: "model",
    location,
    id: id ?? "kitchenUtensil",
    name: "rolling pin",
    draw: declareKitchenDraw({
      kind: "rollingPin",
      seed,
      fixed,
      reasons: {
        barrelLength: "The barrel has a positive length.",
        barrelDiameter: "The barrel is a positive diameter.",
        handleLength: "Each handle has a positive length.",
        handleDiameter: "Each handle is a positive diameter.",
        mass: "The pin has a positive mass.",
      },
      constraints: [
        {
          terms: { barrelDiameter: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The handles are narrower than the barrel.",
        },
      ],
    }),
    parts: [
      {
        id: "barrel",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-1, half), y: radius } },
          to: { part: null, offset: { x: half, y: radius } },
        },
        color: WOOD,
        surface: "wood",
      },
      handle("leftHandle"),
      handle("rightHandle"),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: half, y: radius },
          turn: { z: -90 },
        },
        child: { part: "leftHandle", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(-1, half), y: radius },
          turn: { z: 90 },
        },
        child: { part: "rightHandle", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "leftHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { x: middle, y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "rightHandle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { x: scaled(-1, middle), y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "barrel",
        kind: "bar",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: barrelLength,
        aperture: barrelDiameter,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "wood",
      rests: "wood",
    },
  };
}
