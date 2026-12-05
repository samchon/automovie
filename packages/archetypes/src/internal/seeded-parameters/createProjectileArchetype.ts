import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeStageBallProp } from "../../weapons/AutoMovieArchetypeStageBallProp";

import { AutoMovieArchetypeStageCartridgeProp } from "../../weapons/AutoMovieArchetypeStageCartridgeProp";

import { AutoMovieArchetypeStageGrenadeProp } from "../../weapons/AutoMovieArchetypeStageGrenadeProp";

import { AutoMovieArchetypeStageRoundProp } from "../../weapons/AutoMovieArchetypeStageRoundProp";

import { AutoMovieArchetypeStageShaftToken } from "../../weapons/AutoMovieArchetypeStageShaftToken";

import { AutoMovieArchetypeStageStoneProp } from "../../weapons/AutoMovieArchetypeStageStoneProp";

import { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

/**
 * Something a weapon launches or a hand throws, or a soldier loads: a musket
 * ball, an arrow, a crossbow bolt, a field gun's round shot, a hand grenade, a
 * throwing stone or a musket's paper cartridge.
 */
export function createProjectileArchetype(
  params: AutoMovieArchetypeProjectile.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const kind: AutoMovieArchetypeProjectile.Kind = params.kind;
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeProjectile.Kind,
      (
        params: AutoMovieArchetypeProjectile.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeProjectile.Affordance,
        AutoMovieArchetypeProjectile.Dimension
      >
    >
  > = {
    ball: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeStageBallProp.create(rest, s),
    arrow: (p, s) =>
      AutoMovieArchetypeStageShaftToken.create(
        {
          ...p,
          kind: "arrow",
          model: admitVariantOption("projectile", "model", p.model, [
            "westminster",
            "az472",
            "nmm11461",
            "met33754",
          ] as const),
        },
        s,
      ),
    bolt: (p, s) =>
      AutoMovieArchetypeStageShaftToken.create(
        {
          ...p,
          kind: "bolt",
          model: admitVariantOption("projectile", "model", p.model, [
            "westminster",
            "az472",
            "nmm11461",
            "met33754",
          ] as const),
        },
        s,
      ),
    roundShot: (p, s) =>
      AutoMovieArchetypeStageRoundProp.create(
        {
          ...p,
          model: admitVariantOption("projectile", "model", p.model, [
            "sixPounder",
            "twelvePounder",
          ] as const),
        },
        s,
      ),
    grenade: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeStageGrenadeProp.create(rest, s),
    cartridge: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeStageCartridgeProp.create(rest, s),
    stone: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeStageStoneProp.create(rest, s),
  };
  return variants[kind](params, seed);
}
