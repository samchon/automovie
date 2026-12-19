import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeBunkBed } from "../../models/furniture/AutoMovieArchetypeBunkBed";
import { HALF } from "../model-laws/HALF";
import { BED_BANDS } from "./BED_BANDS";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

const PINE: string = "#c8a77a";

/**
 * A corner post's side, a guardrail's diameter and the depth of the frame under
 * a mattress, estimates, metres.
 */
const POST: number = 0.05;
const BAR: number = 0.03;
const BASE: number = 0.03;

/**
 * The least height of a guardrail above its mattress, metres: 16 CFR
 * 1513.3(a)(6), 5 in (130 mm).
 */
const GUARD: number = 0.13;

/**
 * The widest gap the shorter guardrail may leave to a bed end, metres: 16 CFR
 * 1513.3(a)(3), 15 in (380 mm).
 */
const GUARD_GAP: number = 0.38;

/**
 * A bunk bed with a guardrail along each long side of the upper bed. The `+X`
 * one stops short of the foot end, where the bed is climbed.
 */
export function createBunkBedArchetype(
  params: AutoMovieArchetypeBunkBed.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBunkBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed("bunk", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBunkBed(dimensions.value, params.id),
  );
}

function declareBunkBed(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBed.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBunkBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const {
    width,
    length,
    height,
    thickness,
    overallWidth,
    overallLength,
    gap,
    clearance,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBed.Dimension, number>
  >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { clearance, gap, overallWidth, overallLength },
    );
  // The rail clears the thickest mattress the frame admits, not only this one.
  const guard: number = law([
    { factor: 1, powers: { clearance: 1 } },
    { factor: 1, powers: { gap: 1 } },
    { factor: BED_BANDS.bunk.thickness!.maximum + GUARD - BAR / 2 },
  ]);
  const rail: number = law([
    { factor: 1, powers: { overallLength: 1 } },
    { factor: -POST },
  ]);
  const guardrail = (
    part: string,
    head: string,
    foot: string,
    short: number,
  ): IAutoMovieModelElement => ({
    id: part,
    shape: {
      type: "strut",
      radius: AutoMovieCoreModelCompiler.derive(HALF, { a: BAR }),
      from: { part: head, align: { y: "min" }, offset: { y: guard } },
      to: {
        part: foot,
        align: { y: "min" },
        offset: { y: guard, z: -short },
      },
    },
    color: PINE,
    surface: "wood",
  });
  return {
    id,
    name: "bunk bed",
    dimensions,
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelElement => ({
          id: `post-${k}`,
          shape: { type: "box", width: POST, height, depth: POST },
          color: PINE,
          surface: "wood",
        }),
      ),
      ...["lower", "upper"].flatMap((level): IAutoMovieModelElement[] => [
        {
          id: `base-${level}`,
          shape: { type: "box", width, height: BASE, depth: length },
          color: PINE,
          surface: "wood",
        },
        {
          id: `mattress-${level}`,
          shape: { type: "box", width, height: thickness, depth: length },
          color: "#e7e3da",
          density: 0.3,
        },
      ]),
      guardrail("guard-left", "post-4", "post-2", 0),
      guardrail("guard-right", "post-3", "post-1", GUARD_GAP),
    ],
    connections: [
      ...BED_CORNERS.map(
        ([k, sx, x, sz, z]): IAutoMovieModelConnection => ({
          parent: {
            part: null,
            offset: {
              x: law([{ factor: 0.5 * sx, powers: { overallWidth: 1 } }]),
              z: law([{ factor: 0.5 * sz, powers: { overallLength: 1 } }]),
            },
          },
          child: { part: `post-${k}`, align: { x, y: "min", z } },
        }),
      ),
      {
        parent: { part: null, offset: { y: clearance } },
        child: { part: "base-lower", align: { y: "max" } },
      },
      {
        parent: { part: "base-lower", offset: { y: gap } },
        child: { part: "base-upper" },
      },
      ...["lower", "upper"].map(
        (level): IAutoMovieModelConnection => ({
          parent: { part: `base-${level}`, align: { y: "max" } },
          child: { part: `mattress-${level}`, align: { y: "min" } },
        }),
      ),
    ],
    sites: [
      {
        id: "guard",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "guard-left",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        length: rail,
      },
      {
        id: "upper",
        kind: "surface",
        at: { part: "mattress-upper", align: { y: "max" } },
        width,
        depth: length,
      },
      ...declareBedSites("mattress-lower", width, length),
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "soft",
      rests: "wood",
    },
  };
}
