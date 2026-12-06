import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { mortarCannonPieces } from "./mortarCannonPieces";
import { navalCannonPieces } from "./navalCannonPieces";
import { swivelCannonPieces } from "./swivelCannonPieces";

import { buildFieldGun } from "./buildFieldGun";

import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { CANNON_BANDS } from "./CANNON_BANDS";
import { CANNON_MODELS } from "./CANNON_MODELS";
import { CANNON_UNITS } from "./CANNON_UNITS";

/**
 * A cannon on its carriage: the 6-pdr bronze field gun, Model 1839-1844, on its
 * M1841 carriage, as the 1862 Ordnance Manual gives them.
 */
export function createCannonArchetype(
  params: AutoMovieArchetypeCannon.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCannon.Dimension>(
      "cannon",
      CANNON_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeCannon.Kind = params.kind;
  // A mortar is one of the manual's two whole; the guns have one read gun each, their bands.
  draw.model<AutoMovieArchetypeCannon.Model>(
    "model",
    params.model,
    CANNON_MODELS[kind],
  );
  draw.dimensions(
    CANNON_BANDS[kind],
    CANNON_BANDS,
  );
  const d: Partial<Record<AutoMovieArchetypeCannon.Dimension, number>> = {
    ...draw.values,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCannon.Affordance,
    AutoMovieArchetypeCannon.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind,
    draw,
  });
  if (kind === "fieldGun") buildFieldGun(builder, d.recoil!);
  else if (kind === "navalGun") navalCannonPieces(builder, d);
  else if (kind === "mortar") mortarCannonPieces(builder, d);
  else swivelCannonPieces(builder, d);
  return builder.build(d.mass!);
}
