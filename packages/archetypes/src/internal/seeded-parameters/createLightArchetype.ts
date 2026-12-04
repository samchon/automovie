import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeCandle } from "../../props/AutoMovieArchetypeCandle";

import { AutoMovieArchetypeFireTorch } from "../../props/AutoMovieArchetypeFireTorch";

import { AutoMovieArchetypeLantern } from "../../props/AutoMovieArchetypeLantern";

import { AutoMovieArchetypePendantLamp } from "../../props/AutoMovieArchetypePendantLamp";

import { AutoMovieArchetypeStandingLamp } from "../../props/AutoMovieArchetypeStandingLamp";

import { AutoMovieArchetypeLight } from "../../props/AutoMovieArchetypeLight";

/** Build the selected practical-light prop from a saved recipe. */
export function createLightArchetype(
  params: AutoMovieArchetypeLight.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLight.Affordance,
  AutoMovieArchetypeLight.Dimension
> {
  const kind: AutoMovieArchetypeLight.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeLight.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeLight.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeLight.Affordance,
          AutoMovieArchetypeLight.Dimension
        >
      >
    >
  > = {
    candle: { build: AutoMovieArchetypeCandle.create },
    fireTorch: { build: AutoMovieArchetypeFireTorch.create },
    pendant: { build: AutoMovieArchetypePendantLamp.create },
    tableLamp: { build: AutoMovieArchetypeStandingLamp.create },
    floorLamp: { build: AutoMovieArchetypeStandingLamp.create },
    lantern: { build: AutoMovieArchetypeLantern.create },
  };
  return variants[kind].build(params, seed);
}
