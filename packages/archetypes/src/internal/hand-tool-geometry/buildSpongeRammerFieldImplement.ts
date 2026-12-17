import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeLongTool } from "../../props/tool/AutoMovieArchetypeLongTool";
import { FIELD_IMPLEMENTS_ASH } from "./FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_HEAD_WOODS } from "./FIELD_IMPLEMENTS_HEAD_WOODS";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import { faceFieldImplement } from "./faceFieldImplement";
import { shaftFieldImplement } from "./shaftFieldImplement";

/**
 * Builds a 6-pdr field gun's sponge and rammer on the long tool's builder,
 * standing along `+Y` from its rammer head at the origin.
 *
 * The woollen sponge carries its read weight, and the staff and the two heads
 * share the rest by their volumes times their woods' densities.
 *
 * @param builder The long tool's builder.
 * @param length The implement's drawn length, metres.
 * @param radius The staff's radius, metres.
 * @param mass The implement's drawn mass, kilograms.
 */
export function buildSpongeRammerFieldImplement(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  >,
  length: number,
  radius: number,
  mass: number,
): void {
  const ash: string = "#c8a874";
  const head: number = FIELD_IMPLEMENTS_SPONGE_RAMMER.rammerDiameter / 2;
  const core: number = FIELD_IMPLEMENTS_SPONGE_RAMMER.spongeDiameter / 2;
  const top: number = length - FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge;
  // The wood's weights by volume times density; the wool keeps its own read weight.
  const rammer: number =
    FIELD_IMPLEMENTS_HEAD_WOODS.rammer *
      Math.PI *
      head *
      head *
      FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer;
  const staff: number =
    FIELD_IMPLEMENTS_ASH *
      Math.PI *
      radius *
      radius *
      (top -
      FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer);
  const sponge: number =
    FIELD_IMPLEMENTS_HEAD_WOODS.sponge *
      Math.PI *
      core *
      core *
      FIELD_IMPLEMENTS_SPONGE_RAMMER.sponge;
  const wood: number =
    (mass - FIELD_IMPLEMENTS_SPONGE_RAMMER.wool) / (rammer + staff + sponge);
  builder.rod(
    "rammer",
    head,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer, 0),
    {
      color: ash,
      share: (wood * rammer) / mass,
    },
  );
  builder.rod(
    "staff",
    radius,
    AutoMovieCoreVector3.create(0, FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer, 0),
    AutoMovieCoreVector3.create(0, top, 0),
    {
      color: ash,
      share: (wood * staff) / mass,
    },
  );
  builder.rod(
    "sponge",
    core + FIELD_IMPLEMENTS_SPONGE_RAMMER.loops,
    AutoMovieCoreVector3.create(0, top, 0),
    AutoMovieCoreVector3.create(0, length, 0),
    {
      color: "#3b3631",
      share: (wood * sponge + FIELD_IMPLEMENTS_SPONGE_RAMMER.wool) / mass,
    },
  );
  faceFieldImplement(builder, "normal");
  shaftFieldImplement(
    builder,
    FIELD_IMPLEMENTS_SPONGE_RAMMER.rammer,
    top,
    radius,
  );
  builder.affordance({
    id: "tip",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, length, 0),
    ),
    extent: null,
  });
  // The two heads by name, each facing out of its end: the rammer head
  // at the origin and the sponge at the far end.
  builder.affordance({
    id: "rammer",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, 0, 0),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "sponge",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, length, 0),
    ),
    extent: null,
  });
}
