import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";

import { AutoMovieArchetypeCostumeGauntlet } from "../../weapons/AutoMovieArchetypeCostumeGauntlet";

import { AutoMovieArchetypeCostumeGreave } from "../../weapons/AutoMovieArchetypeCostumeGreave";

import { AutoMovieArchetypeCostumeHelmet } from "../../weapons/AutoMovieArchetypeCostumeHelmet";

import { AutoMovieArchetypeCostumeMail } from "../../weapons/AutoMovieArchetypeCostumeMail";

import { AutoMovieArchetypeCostumeVambrace } from "../../weapons/AutoMovieArchetypeCostumeVambrace";

import { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/** Creates a catalogue or fitted armour piece with a single `wear` socket. */
export function createArmourArchetype(
  params: AutoMovieArchetypeArmour.IParams,
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeArmour.Affordance, AutoMovieArchetypeArmour.Dimension> {
  const kind: AutoMovieArchetypeArmour.Kind = params.kind;
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeArmour.Kind,
      (
        params: AutoMovieArchetypeArmour.IParams,
        seed?: number,
      ) => AutoMovieArchetype<AutoMovieArchetypeArmour.Affordance, AutoMovieArchetypeArmour.Dimension>
    >
  > = {
    openHelmet: (p, s) =>
      AutoMovieArchetypeCostumeHelmet.create(
        {
          ...p,
          kind: "openHelmet",
          model: admitVariantOption("armour", "model", p.model, [
            "met26453",
            "met25388",
            "met23232",
            "met26508",
            "met26512",
            "met21972",
          ] as const),
        },
        s,
      ),
    closedHelmet: (p, s) =>
      AutoMovieArchetypeCostumeHelmet.create(
        {
          ...p,
          kind: "closedHelmet",
          model: admitVariantOption("armour", "model", p.model, [
            "met26453",
            "met25388",
            "met23232",
            "met26508",
            "met26512",
            "met21972",
          ] as const),
        },
        s,
      ),
    brimmedHelmet: (p, s) =>
      AutoMovieArchetypeCostumeHelmet.create(
        {
          ...p,
          kind: "brimmedHelmet",
          model: admitVariantOption("armour", "model", p.model, [
            "met26453",
            "met25388",
            "met23232",
            "met26508",
            "met26512",
            "met21972",
          ] as const),
        },
        s,
      ),
    cuirass: (p, s) =>
      AutoMovieArchetypeCostumeCuirass.create(
        {
          ...p,
          model: admitVariantOption("armour", "model", p.model, [
            "met22359",
            "met23084",
          ] as const),
        },
        s,
      ),
    mail: (p, s) =>
      AutoMovieArchetypeCostumeMail.create(
        {
          ...p,
          model: admitVariantOption("armour", "model", p.model, [
            "met34324",
            "met22415",
            "met633538",
            "met27635",
          ] as const),
        },
        s,
      ),
    gauntlet: (p, s) =>
      AutoMovieArchetypeCostumeGauntlet.create(
        {
          ...p,
          model: admitVariantOption("armour", "model", p.model, [
            "met23255",
            "met23256",
            "met23199",
          ] as const),
        },
        s,
      ),
    vambrace: (p, s) =>
      AutoMovieArchetypeCostumeVambrace.create(
        {
          ...p,
          model: admitVariantOption("armour", "model", p.model, [
            "met24896",
            "met35850",
          ] as const),
        },
        s,
      ),
    greave: (p, s) =>
      AutoMovieArchetypeCostumeGreave.create(
        {
          ...p,
          model: admitVariantOption("armour", "model", p.model, [
            "met22970",
            "met22276",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
