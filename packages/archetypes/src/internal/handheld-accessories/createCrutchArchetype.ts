import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { combine } from "../model-laws/combine";
import { CRUTCH_BANDS } from "./CRUTCH_BANDS";
import { CRUTCH_SHAPE } from "./CRUTCH_SHAPE";

/** The cuff's height above the handle. */
const RISE: number = 9 * AutoMovieArchetypeUnits.INCH;

/** The handle's length. */
const HANDLE: number = 4.25 * AutoMovieArchetypeUnits.INCH;

/** The handle's diameter. */
const DIAMETER: number = 1.5 * AutoMovieArchetypeUnits.INCH;

/** The cuff's published inner diameter. */
const CUFF: number = 3.5 * AutoMovieArchetypeUnits.INCH;

/** The whole crutch's mass, kilograms. */
const MASS: number = 0.5528;

/**
 * A single digital forearm crutch with an open half cuff, a handle along `+Z`
 * and a base that stands at the origin. The post to the cuff leans back from
 * the handle and meets the middle of the cuff.
 */
export function createCrutchArchetype(
  params: AutoMovieArchetypeCrutch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCrutch.Affordance,
  AutoMovieArchetypeCrutch.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeCrutch.Dimension>({
      family: "crutch",
      units: { height: "m" },
      seed,
      fixed: params,
      bands: CRUTCH_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { height } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCrutch.Dimension, number>
  >;
  const { shaft, baseRadius, baseHeight, cuffSection, topSetback } =
    CRUTCH_SHAPE;
  const junction = { part: null, offset: { y: height } } as const;
  const section: number = combine([0.5, CUFF], [1, cuffSection]);
  // The cuff's post tops out above the handle by a fixed rise.
  const top: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: RISE }] },
    { height },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "forearm crutch",
    dimensions: dimensions.value,
    parts: [
      {
        id: "tip",
        shape: {
          type: "strut",
          radius: baseRadius,
          from: { part: null },
          to: { part: null, offset: { y: baseHeight } },
        },
        color: "#33363a",
      },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "tip", align: { y: "max" } },
          to: junction,
        },
        color: "#a5b0b7",
      },
      {
        id: "cuffPost",
        shape: {
          type: "strut",
          radius: shaft,
          from: junction,
          to: { part: null, offset: { y: top, z: -topSetback } },
        },
        color: "#a5b0b7",
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: combine([0.5, DIAMETER]),
          from: junction,
          to: { part: null, offset: { y: height, z: HANDLE } },
        },
        color: "#33363a",
      },
      {
        // The middles of the four edges carry the published inner diameter.
        id: "cuff",
        shape: {
          type: "path",
          radius: cuffSection,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: section, y: section },
              from: 180,
              to: 360,
              segments: 4,
              touch: "face",
            },
          ],
        },
        color: "#33363a",
      },
    ],
    connections: [
      {
        parent: {
          part: "cuffPost",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        child: { part: "cuff", station: { arc: 0, angle: 270 } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: DIAMETER,
        length: HANDLE,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        // Its radius is what the cuff and the leaning post leave clear.
        id: "cuff",
        kind: "circular-aperture",
        at: {
          part: "cuff",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ],
    physics: { mass: MASS, material: "composite", acoustic: "metal" },
  });
}
