import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHingedCabinet } from "../../furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";

const STEEL: string = "#8f979e";

/** Panel and leg thickness, estimates, metres. */
const PANEL: number = 0.02;
const LEG: number = 0.03;

/**
 * A single-tier locker's hat shelf above the locker's bottom, metres: Penco
 * Vanguard specification, "Hat shelf 48 inches from locker bottom"
 * (https://www.pencoproducts.com/media/3677/vanguard-snapshot-specs_jan2019.pdf).
 */
const SHELF: number = 48 * AutoMovieArchetypeUnits.INCH;

/** Each leg's corner of the footprint. */
const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

/**
 * A hollow body on four legs with a hat shelf, closed by a door hung on its
 * `-X` edge. No source read gives a locker door's opening or places its
 * recessed handle, so the hinge states no travel and no handle is declared.
 */
export function declareLocker(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStorage.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const { width, height, depth, legs, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStorage.Dimension, number>
  >;
  const panel = (
    part: string,
    size: readonly [number, number, number],
  ): IAutoMovieModelElement => ({
    id: part,
    shape: { type: "box", width: size[0], height: size[1], depth: size[2] },
    color: STEEL,
    surface: "steel",
  });
  const inner: number = width - 2 * PANEL;
  const inside: number = depth - 2 * PANEL;
  return {
    id,
    name: "locker",
    dimensions,
    parts: [
      ...LEGS.map(([leg]) => panel(leg, [LEG, legs, LEG])),
      panel("side-left", [PANEL, height, depth - PANEL]),
      panel("side-right", [PANEL, height, depth - PANEL]),
      panel("back", [inner, height, PANEL]),
      panel("bottom", [inner, PANEL, inside]),
      panel("roof", [inner, PANEL, inside]),
      panel("shelf", [inner, PANEL, inside]),
      { ...panel("door", [width, height, PANEL]), color: "#a3acb4" },
    ],
    connections: [
      ...LEGS.map(
        ([leg, sx, x, sz, z]): IAutoMovieModelConnection => ({
          parent: {
            part: null,
            offset: { x: (sx * width) / 2, z: (sz * depth) / 2 },
          },
          child: { part: leg, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: null, offset: { y: legs, z: -depth / 2 } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { x: "max", z: "min" } },
        child: { part: "side-left", align: { x: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { x: "min", z: "min" } },
        child: { part: "side-right", align: { x: "max", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "min", z: "max" } },
        child: { part: "bottom", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "max" } },
        child: { part: "roof", align: { y: "max", z: "min" } },
      },
      {
        parent: {
          part: "back",
          align: { y: "min", z: "max" },
          offset: { y: SHELF },
        },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "side-right", align: { x: "min", z: "max" } },
        child: { part: "door", align: { x: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        at: {
          part: "side-right",
          align: { x: "min", z: "max" },
          offset: { z: PANEL },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["door"],
      },
    ],
    sites: [
      {
        id: "shelf1",
        kind: "stack-top",
        at: { part: "shelf", align: { y: "max" } },
      },
      ...declareStorageFaces(width, legs + height, depth),
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
