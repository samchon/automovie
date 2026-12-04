import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import * as CannonPieces from "./CannonPieces";

import { buildFieldGun } from "./buildFieldGun";

import { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";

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
      AutoMovieArchetypeCannon.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeCannon.Kind = params.kind;
  // A mortar is one of the manual's two whole; the guns have one read gun each, their bands.
  draw.model<AutoMovieArchetypeCannon.Model>(
    "model",
    params.model,
    AutoMovieArchetypeCannon.MODELS[kind],
  );
  draw.dimensions(
    AutoMovieArchetypeCannon.BANDS[kind],
    AutoMovieArchetypeCannon.BANDS,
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
  else if (kind === "navalGun") CannonPieces.naval(builder, d);
  else if (kind === "mortar") CannonPieces.mortar(builder, d);
  else CannonPieces.swivel(builder, d);
  return builder.build(d.mass!);
}
