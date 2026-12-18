import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { width, height, depth, legs },
    );
  const inner: number = law([
    { factor: 1, powers: { width: 1 } },
    { factor: -2 * PANEL },
  ]);
  const inside: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -2 * PANEL },
  ]);
  const side: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -PANEL },
  ]);
  const rear: number = law([{ factor: -0.5, powers: { depth: 1 } }]);
  const stature: number = law([
    { factor: 1, powers: { legs: 1 } },
    { factor: 1, powers: { height: 1 } },
  ]);
  return {
    id,
    name: "locker",
    dimensions,
    parts: [
      ...LEGS.map(([leg]) => panel(leg, [LEG, legs, LEG])),
      panel("side-left", [PANEL, height, side]),
      panel("side-right", [PANEL, height, side]),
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
            offset: {
              x: law([{ factor: 0.5 * sx, powers: { width: 1 } }]),
              z: law([{ factor: 0.5 * sz, powers: { depth: 1 } }]),
            },
          },
          child: { part: leg, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: null, offset: { y: legs, z: rear } },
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
      ...declareStorageFaces(width, stature, depth),
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
