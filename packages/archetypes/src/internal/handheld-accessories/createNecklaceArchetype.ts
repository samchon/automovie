import {
  AutoMovieCoreGeometry,
  AutoMovieCoreModelCompiler,
} from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeNecklace } from "../../props/equipment/AutoMovieArchetypeNecklace";
import { NECKLACE_BANDS } from "./NECKLACE_BANDS";
import { NECKLACE_CLASP } from "./NECKLACE_CLASP";
import { NECKLACE_PIECES } from "./NECKLACE_PIECES";
import { NECKLACE_SIDE } from "./NECKLACE_SIDE";
import { NECKLACE_UNITS } from "./NECKLACE_UNITS";

/** The look of each kind, the thread's radius in metres and its hold's angle. */
const LOOKS = {
  chain: {
    name: "necklace",
    thread: 0.0015,
    color: "#d4af37",
    material: "steel",
    hold: (NECKLACE_CLASP * 180) / Math.PI,
  },
  ribbon: {
    name: "neck medal",
    thread: 0.004,
    color: "#1f4fa3",
    material: "composite",
    hold: (NECKLACE_SIDE * 180) / Math.PI,
  },
} as const;

/**
 * A rigid elliptical necklace lying in model XZ with its back at the origin and
 * its pendant toward `+Z`.
 *
 * The drawn length is the ellipse's perimeter and the drawn breadth its width
 * across the neck.
 */
export function createNecklaceArchetype(
  params: AutoMovieArchetypeNecklace.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeNecklace.Affordance,
  AutoMovieArchetypeNecklace.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeNecklace.Dimension,
    { kind: AutoMovieArchetypeNecklace.Kind }
  >({
    family: params.kind === "ribbon" ? "neckMedal" : "necklace",
    units: NECKLACE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "chain",
        options: {
          chain: { bands: NECKLACE_BANDS.chain },
          ribbon: { bands: NECKLACE_BANDS.ribbon },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const { length, breadth, disc, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeNecklace.Dimension, number>
  >;
  const { name, thread, color, material, hold } = LOOKS[kind];
  const depth: number =
    2 * AutoMovieCoreGeometry.ellipseSemiAxisRamanujan1(length, breadth / 2);
  /** A point of the loop, degrees round it from the back centre toward `+X`. */
  const round = (
    degrees: number,
  ): IAutoMovieModelAnchor & { part: string } => ({
    part: "loop",
    station: { arc: 0, angle: degrees - 90 },
  });
  return AutoMovieArchetype.compile({
    id: params.id,
    name,
    dimensions: dimensions.value,
    parts: [
      {
        id: "loop",
        shape: {
          type: "path",
          radius: thread,
          closed: true,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: breadth / 2, y: depth / 2 },
              from: -90,
              to: 270,
              segments: NECKLACE_PIECES,
            },
          ],
        },
        color,
      },
      {
        id: "pendant",
        shape: { type: "cylinder", radius: disc / 2, height: 0.004 },
        color: "#c9a227",
      },
    ],
    connections: [
      {
        parent: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        child: round(0),
      },
      {
        // The disc lies in the loop's plane, its rim on the loop's front.
        parent: { ...round(180), reach: { y: disc / 2 } },
        child: { part: "pendant", turn: { x: 90 } },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "front",
        kind: "socket",
        at: {
          part: "pendant",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { z: thread },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: breadth - 2 * thread,
        height: depth - 2 * thread,
      },
      {
        id: "holdLeft",
        kind: "handle",
        at: round(hold),
        grip: "lateral",
        aperture: 2 * thread,
      },
      {
        id: "holdRight",
        kind: "handle",
        at: round(-hold),
        grip: "lateral",
        aperture: 2 * thread,
      },
    ],
    physics: { mass, material, acoustic: "metal" },
  });
}
