import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeVaultingTable } from "../../sport/AutoMovieArchetypeVaultingTable";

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
      AutoMovieArchetypeVaultingTable.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeVaultingTable.Kind = params.kind;
  const d: Record<AutoMovieArchetypeVaultingTable.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeVaultingTable.BANDS[kind]);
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
      AutoMovieArchetypeVaultingTable.BASE,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeVaultingTable.BASE / 2,
      0,
    ),
    {
      color: "#55595f",
      density: 4,
    },
  );
  builder.rod(
    "column",
    AutoMovieArchetypeVaultingTable.COLUMN / 2,
    AutoMovieEngineVector3.create(0, AutoMovieArchetypeVaultingTable.BASE, 0),
    AutoMovieEngineVector3.create(
      0,
      d.height - AutoMovieArchetypeVaultingTable.TOP,
      0,
    ),
    { color: "#55595f", density: 4 },
  );
  builder.box(
    "top",
    AutoMovieEngineVector3.create(
      d.width,
      AutoMovieArchetypeVaultingTable.TOP,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      d.height - AutoMovieArchetypeVaultingTable.TOP / 2,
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
