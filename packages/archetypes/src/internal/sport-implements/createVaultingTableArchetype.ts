import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeVaultingTable } from "../../sport/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_BANDS } from "./VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_BASE } from "./VAULTING_TABLE_BASE";
import { VAULTING_TABLE_COLUMN } from "./VAULTING_TABLE_COLUMN";
import { VAULTING_TABLE_TOP } from "./VAULTING_TABLE_TOP";
import { VAULTING_TABLE_UNITS } from "./VAULTING_TABLE_UNITS";

/**
 * A vaulting table: the padded top on a pedestal a gymnast's hands push off in
 * a vault.
 */
export function createVaultingTableArchetype(
  params: AutoMovieArchetypeVaultingTable.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVaultingTable.Affordance,
  AutoMovieArchetypeVaultingTable.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingTable.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeVaultingTable.Dimension>(
      "vaultingTable",
      VAULTING_TABLE_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeVaultingTable.Kind = params.kind;
  const d: Record<AutoMovieArchetypeVaultingTable.Dimension, number> =
    draw.dimensions(VAULTING_TABLE_BANDS[kind]);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeVaultingTable.Affordance,
    AutoMovieArchetypeVaultingTable.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "soft",
    id: params.id,
    name: "vaulting table",
    draw,
  });
  builder.box(
    "base",
    AutoMovieEngineVector3.create(
      d.width,
      VAULTING_TABLE_BASE,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      VAULTING_TABLE_BASE / 2,
      0,
    ),
    {
      color: "#55595f",
      density: 4,
    },
  );
  builder.rod(
    "column",
    VAULTING_TABLE_COLUMN / 2,
    AutoMovieEngineVector3.create(0, VAULTING_TABLE_BASE, 0),
    AutoMovieEngineVector3.create(
      0,
      d.height - VAULTING_TABLE_TOP,
      0,
    ),
    { color: "#55595f", density: 4 },
  );
  builder.box(
    "top",
    AutoMovieEngineVector3.create(
      d.width,
      VAULTING_TABLE_TOP,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      d.height - VAULTING_TABLE_TOP / 2,
      0,
    ),
    {
      color: "#2f5d9e",
    },
  );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.length,
  });
  return builder.build(d.mass);
}
