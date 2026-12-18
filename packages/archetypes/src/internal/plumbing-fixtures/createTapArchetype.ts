import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { TAP_BANDS } from "./TAP_BANDS";
import { TAP_SPOUT } from "./TAP_SPOUT";
import { TAP_TURN } from "./TAP_TURN";
import { TAP_UNITS } from "./TAP_UNITS";

/** The lever bar, metres. */
const LEVER = { width: 0.015, height: 0.012, depth: 0.09 } as const;

/** A single-lever mixer tap of a sink or a basin. */
export function createTapArchetype(
  params: AutoMovieArchetypeTap.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTap.Affordance,
  AutoMovieArchetypeTap.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeTap.Dimension,
    object
  >({
    family: "tap",
    units: TAP_UNITS,
    seed,
    fixed: params,
    bands: TAP_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { height, diameter, reach, outlet, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeTap.Dimension, number>>;
  const radius: number = TAP_SPOUT / 2;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { height, diameter, reach, outlet },
    );
  const axis: number = law([
    { factor: 1, powers: { outlet: 1 } },
    { factor: radius },
  ]);
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeTap.Affordance,
    AutoMovieArchetypeTap.Dimension
  >({
    id: params.id,
    name: "mixer tap",
    dimensions: dimensions.value,
    parts: [
      {
        id: "body",
        shape: {
          type: "strut",
          radius: law([{ factor: 0.5, powers: { diameter: 1 } }]),
          from: { part: null },
          to: { part: null, offset: { y: height } },
        },
        color: "#c9ccd1",
      },
      {
        id: "spout",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: axis } },
          to: { part: null, offset: { y: axis, z: reach } },
        },
        color: "#c9ccd1",
      },
      { id: "lever", shape: { type: "box", ...LEVER }, color: "#b9bcc0" },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height, z: -0.02 } },
        child: { part: "lever", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "lever",
        kind: "knob",
        at: {
          part: null,
          offset: {
            y: law([
              { factor: 1, powers: { height: 1 } },
              { factor: LEVER.height },
            ]),
          },
        },
        carries: ["lever"],
        grip: "precision",
        aperture: LEVER.width,
        travel: TAP_TURN,
      },
    ],
    sites: [
      {
        id: "spout",
        kind: "socket",
        at: {
          part: null,
          offset: {
            y: outlet,
            z: law([{ factor: 1, powers: { reach: 1 } }, { factor: -radius }]),
          },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
