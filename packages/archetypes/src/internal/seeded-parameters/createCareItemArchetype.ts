import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeComb } from "../../props/AutoMovieArchetypeComb";

import { AutoMovieArchetypeLipstick } from "../../props/AutoMovieArchetypeLipstick";

import { AutoMovieArchetypeShavingRazor } from "../../props/AutoMovieArchetypeShavingRazor";

import { AutoMovieArchetypeSqueezeTube } from "../../props/AutoMovieArchetypeSqueezeTube";

import { AutoMovieArchetypeTissue } from "../../props/AutoMovieArchetypeTissue";

import { AutoMovieArchetypeToothbrush } from "../../props/AutoMovieArchetypeToothbrush";

import { AutoMovieArchetypeCareItem } from "../../props/AutoMovieArchetypeCareItem";

/** Build the personal-care prop selected by a saved recipe. */
export function createCareItemArchetype(
  params: AutoMovieArchetypeCareItem.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCareItem.Affordance,
  AutoMovieArchetypeCareItem.Dimension
> {
  const kind: AutoMovieArchetypeCareItem.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeCareItem.Kind,
      (
        params: AutoMovieArchetypeCareItem.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeCareItem.Affordance,
        AutoMovieArchetypeCareItem.Dimension
      >
    >
  > = {
    tissue: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeTissue.create(rest, s),
    comb: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeComb.create(rest, s),
    toothbrush: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeToothbrush.create(rest, s),
    tube: (p, s) =>
      AutoMovieArchetypeSqueezeTube.create(
        {
          ...p,
          model: admitVariantOption("careItem", "model", p.model, [
            "alltub13_5",
            "alltub19",
            "alltub22",
            "alltub25",
            "alltub28",
            "alltub30",
            "alltub35",
            "alltub38",
            "alltub40",
            "alltub50",
          ] as const),
        },
        s,
      ),
    razor: (p, s) =>
      AutoMovieArchetypeShavingRazor.create(
        {
          ...p,
          model: admitVariantOption("careItem", "model", p.model, [
            "edwinJagger",
            "gilletteMach3",
          ] as const),
        },
        s,
      ),
    lipstick: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeLipstick.create(rest, s),
  };
  return variants[kind](params, seed);
}
