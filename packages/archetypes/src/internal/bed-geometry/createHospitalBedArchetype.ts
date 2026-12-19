import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeHospitalBed } from "../../models/furniture/AutoMovieArchetypeHospitalBed";
import { HALF } from "../model-laws/HALF";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/** Caster radius, metres: half the GoBed II sheet's 6 in (15.2 cm) casters. */
const CASTER: number = AutoMovieCoreModelCompiler.derive(HALF, { a: 0.152 });

/**
 * Where the casters stand across the bed from the centre, as a share of the
 * patient surface's width: an estimate. The GoBed II sheet gives its overall
 * width only with the siderails up, which is not the base's.
 */
const SPREAD: number = 1 / 3;

/** Each siderail, its side and the edges of the base and the rail that meet. */
const RAILS = [
  ["left", 1, "max", "min"],
  ["right", -1, "min", "max"],
] as const;

/** A hospital bed with four casters, a litter, a mattress and fixed rails. */
export function createHospitalBedArchetype(
  params: AutoMovieArchetypeHospitalBed.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed("hospital", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHospitalBed(dimensions.value, params.id),
  );
}

function declareHospitalBed(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBed.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const {
    width,
    length,
    litter,
    thickness,
    overallWidth,
    overallLength,
    rail,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBed.Dimension, number>
  >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { width, litter, thickness, overallWidth, rail },
    );
  const deck: number = law([
    { factor: 1, powers: { litter: 1 } },
    { factor: -2 * CASTER },
  ]);
  const railWidth: number = law([
    { factor: 0.5, powers: { overallWidth: 1 } },
    { factor: -0.5, powers: { width: 1 } },
  ]);
  const railHeight: number = law([
    { factor: 1, powers: { thickness: 1 } },
    { factor: 1, powers: { rail: 1 } },
  ]);
  return {
    id,
    name: "hospital bed",
    dimensions,
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelElement => ({
          id: `caster-${k}`,
          shape: { type: "sphere", radius: CASTER },
          color: "#3a3d42",
        }),
      ),
      {
        id: "base",
        shape: {
          type: "box",
          width,
          height: deck,
          depth: overallLength,
        },
        color: "#c9cdd2",
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
      ...RAILS.map(
        ([side]): IAutoMovieModelElement => ({
          id: `rail-${side}`,
          shape: {
            type: "box",
            width: railWidth,
            height: railHeight,
            depth: length,
          },
          color: "#c9cdd2",
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: litter } },
        child: { part: "base", align: { y: "max" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      ...BED_CORNERS.map(
        ([k, sx, , , z]): IAutoMovieModelConnection => ({
          parent: {
            part: "base",
            align: { y: "min", z },
            offset: {
              x: law([{ factor: sx * SPREAD, powers: { width: 1 } }]),
            },
          },
          child: { part: `caster-${k}`, align: { y: "max", z } },
        }),
      ),
      ...RAILS.map(
        ([side, , edge, inner]): IAutoMovieModelConnection => ({
          parent: { part: "base", align: { x: edge, y: "max" } },
          child: { part: `rail-${side}`, align: { x: inner, y: "min" } },
        }),
      ),
    ],
    sites: [
      ...declareBedSites("mattress", width, length),
      ...RAILS.map(
        ([
          side,
          sign,
        ]): IAutoMovieModelSite<AutoMovieArchetypeHospitalBed.Affordance> => ({
          id: `${side}Rail`,
          kind: "bar",
          symmetry: "half",
          at: {
            part: `rail-${side}`,
            align: { y: "max" },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "power",
          length,
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
