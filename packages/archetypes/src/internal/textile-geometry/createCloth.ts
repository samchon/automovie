import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelDimensions } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCloth } from "../../props/household/AutoMovieArchetypeCloth";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { CLOTH_BANDS } from "./CLOTH_BANDS";
import { CLOTH_UNITS } from "./CLOTH_UNITS";

/**
 * A flag staff's density, kilograms per cubic metre: an estimate for a softwood
 * dowel, 450 to 700 dry; provisional, no measurement was read.
 */
const STAFF_DENSITY: number = 600;

/** A loose cloth's corners, by the side along X and the end along Z. */
const CORNERS = [
  { id: "frontLeftCorner", x: "max", z: "max", out: 1 },
  { id: "frontRightCorner", x: "min", z: "max", out: -1 },
  { id: "backLeftCorner", x: "max", z: "min", out: 1 },
  { id: "backRightCorner", x: "min", z: "min", out: -1 },
] as const;

/** A towel or a sheet flat on the floor, or a flag on its staff. */
export function createCloth(
  params: AutoMovieArchetypeCloth.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCloth.Affordance,
  AutoMovieArchetypeCloth.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCloth.Dimension,
    { model: AutoMovieArchetypeCloth.Model }
  >({
    family: "cloth",
    units: CLOTH_UNITS,
    seed,
    fixed: params,
    choices: {
      model: {
        value: params.model,
        options: {
          towel: { bands: CLOTH_BANDS.towel },
          sheet: { bands: CLOTH_BANDS.sheet },
          flag: { bands: CLOTH_BANDS.flag },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return params.model === "flag"
    ? flag(dimensions.value, params.id ?? params.model)
    : loose(dimensions.value, params.id ?? params.model, params.model);
}

/** A towel or a sheet lying flat, pinched at its corners. */
function loose(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCloth.Dimension,
    { model: AutoMovieArchetypeCloth.Model }
  >,
  id: string,
  model: "towel" | "sheet",
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCloth.Affordance,
  AutoMovieArchetypeCloth.Dimension
> {
  const { width, length, thickness, arealMass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCloth.Dimension, number>
    >;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeCloth.Affordance,
    AutoMovieArchetypeCloth.Dimension
  >({
    id,
    name: model,
    dimensions,
    parts: [
      {
        id: "panel",
        shape: { type: "box", width, height: thickness, depth: length },
        color: model === "towel" ? "#d9ccb4" : "#e9edf2",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "panel", align: { y: "min" } } },
    ],
    sites: CORNERS.map(({ id: corner, x, z, out }) => ({
      id: corner,
      kind: "handle" as const,
      symmetry: "none" as const,
      at: {
        part: "panel",
        align: { x, y: "max" as const, z },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: out, y: 0, z: 0 } },
      },
      grip: "precision" as const,
      aperture: thickness,
    })),
    physics: {
      massPer: { squareMetre: arealMass, part: "panel", across: "y" },
      material: "fabric",
    },
  });
}

/** A flag sewn to the top of its staff, its fly out along `+X`. */
function flag(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCloth.Dimension,
    { model: AutoMovieArchetypeCloth.Model }
  >,
  id: string,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCloth.Affordance,
  AutoMovieArchetypeCloth.Dimension
> {
  const { width, length, thickness, arealMass, staffLength, staffDiameter } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCloth.Dimension, number>
    >;
  const clear: number = sumArchetypeTerms([1, staffLength], [-1, width]);
  const radius: number = sumArchetypeTerms([0.5, staffDiameter]);
  // The cloth's volume density follows from its areal mass and thickness.
  const density: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        {
          factor: 1 / STAFF_DENSITY,
          powers: { arealMass: 1, thickness: -1 },
        },
      ],
    },
    { arealMass, thickness },
  );
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeCloth.Affordance,
    AutoMovieArchetypeCloth.Dimension
  >({
    id,
    name: "flag",
    dimensions,
    parts: [
      {
        id: "staff",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: staffLength } },
        },
        color: "#8a6a45",
      },
      {
        id: "panel",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#b8322a",
        density,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { x: radius, y: staffLength },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        child: { part: "panel", align: { x: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sumArchetypeTerms([0.5, clear]) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: staffDiameter,
        length: clear,
      },
    ],
    physics: { density: STAFF_DENSITY, material: "fabric" },
  });
}
