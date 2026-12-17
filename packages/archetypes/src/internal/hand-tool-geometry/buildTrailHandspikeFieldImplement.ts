import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeLongTool } from "../../props/tool/AutoMovieArchetypeLongTool";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import { faceFieldImplement } from "./faceFieldImplement";
import { shaftFieldImplement } from "./shaftFieldImplement";

/**
 * Builds a field carriage's trail handspike on the long tool's builder,
 * standing along `+Y` from its foot at the origin.
 *
 * The handspike is one wood, its two tapers drawn as rods of their mean
 * diameters, so its radius comes from its read tapers.
 *
 * @param builder The long tool's builder.
 * @param length The implement's drawn length, metres.
 */
export function buildTrailHandspikeFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  length: number,
): void {
  const foot: number = (FIELD_IMPLEMENTS_HANDSPIKE.lower +
    FIELD_IMPLEMENTS_HANDSPIKE.largest) /
    4;
  const lever: number = (FIELD_IMPLEMENTS_HANDSPIKE.largest +
    FIELD_IMPLEMENTS_HANDSPIKE.upper) /
    4;
  builder.rod(
    "foot",
    foot,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_HANDSPIKE.conical, 0),
    {
      color: "#b98d5b",
    },
  );
  builder.rod(
    "lever",
    lever,
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_HANDSPIKE.conical, 0),
    AutoMovieCoreVector3.create(0, length, 0),
    {
      color: "#b98d5b",
    },
  );
  faceFieldImplement(builder, "normal");
  shaftFieldImplement(
    builder,
    FIELD_IMPLEMENTS_HANDSPIKE.conical,
    length,
    lever,
  );
}
