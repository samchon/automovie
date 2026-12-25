import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { ROLLING_PIN_HANDLE } from "./ROLLING_PIN_HANDLE";
import { declareKitchenDraw } from "./declareKitchenDraw";

/**
 * A rolling pin lying along `X`, a turned handle at each end of the rod its
 * barrel rolls on.
 */
export function createRollingPin(
  params: AutoMovieArchetypeKitchenUtensil.IRollingPinParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    colors,
    handle: turned = ROLLING_PIN_HANDLE,
    ...fixed
  } = params;
  const painted = { ...KITCHEN_UTENSIL_COLORS, ...colors };
  const barrelLength = quantity<Dimension>("barrelLength");
  const barrelDiameter = quantity<Dimension>("barrelDiameter");
  const radius = scaled(0.5, barrelDiameter);
  const half = scaled(0.5, barrelLength);
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const grip = scaled(0.5, handleDiameter);
  const rod = scaled(0.5, quantity<Dimension>("rodDiameter"));
  const middle = sum<Dimension>(half, scaled(0.5, handleLength));
  const handle = (name: string) => ({
    id: name,
    shape: {
      type: "tube" as const,
      stations: turned.map((row) => ({
        y: scaled(row.at, handleLength),
        outer: scaled(row.radius, grip),
      })),
    },
    color: painted.wood,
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
      // Estimates, which stand until the author states the sizes.
      open: {
        rodDiameter: [
          scaled(0.35, handleDiameter),
          "The rod is a positive diameter.",
        ],
      },
      // Both rows order the diameters along one axis.
      constraints: [
        {
          terms: { handleDiameter: turned[0]!.radius, rodDiameter: -1 },
          minimum: 0,
          reason: "The rod ends inside the handles.",
        },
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
          type: "tube",
          stations: [
            { y: 0, outer: radius, inner: rod },
            { y: barrelLength, outer: radius, inner: rod },
          ],
        },
        color: painted.wood,
        surface: "wood",
      },
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: rod,
          from: { part: null, offset: { x: scaled(-1, half), y: radius } },
          to: { part: null, offset: { x: half, y: radius } },
        },
        color: painted.wood,
        surface: "wood",
      },
      handle("leftGrip"),
      handle("rightGrip"),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: scaled(-1, half), y: radius },
          turn: { z: -90 },
        },
        child: { part: "barrel", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: half, y: radius },
          turn: { z: -90 },
        },
        child: { part: "leftGrip", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(-1, half), y: radius },
          turn: { z: 90 },
        },
        child: { part: "rightGrip", align: { y: "min" } },
      },
    ],
    joints: [
      {
        // A crank without a travel rolls on without an end.
        id: "roll",
        kind: "hinge",
        endless: true,
        at: {
          part: null,
          offset: { y: radius },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["barrel"],
        strength: FREE_AXLE,
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "leftGrip",
        symmetry: "round",
        rides: null,
        at: {
          part: null,
          offset: { x: middle, y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "rightGrip",
        symmetry: "round",
        rides: null,
        at: {
          part: null,
          offset: { x: scaled(-1, middle), y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "barrel",
        symmetry: "round",
        rides: null,
        at: {
          part: null,
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: barrelLength,
        aperture: barrelDiameter,
      },
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
      ]),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "wood",
      rests: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeKitchenUtensil.Dimension;

type Affordance = AutoMovieArchetypeKitchenUtensil.Affordance;
