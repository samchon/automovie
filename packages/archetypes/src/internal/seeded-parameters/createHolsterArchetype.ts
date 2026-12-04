import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeStageBladeCarrier } from "../../weapons/AutoMovieArchetypeStageBladeCarrier";

import { AutoMovieArchetypeStageHolster } from "../../weapons/AutoMovieArchetypeStageHolster";

import { AutoMovieArchetypeStagePouch } from "../../weapons/AutoMovieArchetypeStagePouch";

import { AutoMovieArchetypeStageQuiver } from "../../weapons/AutoMovieArchetypeStageQuiver";

import { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";

export function createHolsterArchetype(
  params: AutoMovieArchetypeHolster.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  const kind: AutoMovieArchetypeHolster.Kind = params.kind ?? "holster";
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeHolster.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeHolster.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeHolster.Affordance,
          AutoMovieArchetypeHolster.Dimension
        >
      >
    >
  > = {
    holster: { build: AutoMovieArchetypeStageHolster.create },
    scabbard: { build: AutoMovieArchetypeStageBladeCarrier.create },
    sheath: { build: AutoMovieArchetypeStageBladeCarrier.create },
    quiver: { build: AutoMovieArchetypeStageQuiver.create },
    pouch: { build: AutoMovieArchetypeStagePouch.create },
  };
  return variants[kind].build(params, seed);
}
