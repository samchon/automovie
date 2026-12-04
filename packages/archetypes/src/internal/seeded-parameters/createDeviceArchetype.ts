import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeCamera } from "../../props/AutoMovieArchetypeCamera";

import { AutoMovieArchetypePhone } from "../../props/AutoMovieArchetypePhone";

import { AutoMovieArchetypeRadio } from "../../props/AutoMovieArchetypeRadio";

import { AutoMovieArchetypeRemote } from "../../props/AutoMovieArchetypeRemote";

import { AutoMovieArchetypeTablet } from "../../props/AutoMovieArchetypeTablet";

import { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";

/** Build the saved phone, camera, remote, tablet or two-way radio. */
export function createDeviceArchetype(
  params: AutoMovieArchetypeDevice.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDevice.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const kind: AutoMovieArchetypeDevice.Kind = params.kind;

  // Saved model inputs are a wider union. The selected draw checks them with the selected kind's table.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeDevice.Kind,
      (
        params: AutoMovieArchetypeDevice.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeDevice.Affordance,
        AutoMovieArchetypeDevice.Dimension
      >
    >
  > = {
    phone: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypePhone.create(rest, s),
    camera: (p, s) =>
      AutoMovieArchetypeCamera.create(
        {
          ...p,
          model: admitVariantOption("device", "model", p.model, [
            "grIII",
            "x100vi",
          ] as const),
        },
        s,
      ),
    remote: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeRemote.create(rest, s),
    tablet: (p, s) =>
      AutoMovieArchetypeTablet.create(
        {
          ...p,
          model: admitVariantOption("device", "model", p.model, [
            "wifi",
            "cellular",
          ] as const),
        },
        s,
      ),
    walkieTalkie: (p, s) =>
      AutoMovieArchetypeRadio.create(
        {
          ...p,
          model: admitVariantOption("device", "model", p.model, [
            "nimh1400",
            "liIon1600",
            "liIon2250",
            "liIon2900",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
