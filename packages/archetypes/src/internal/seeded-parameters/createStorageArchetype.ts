import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeBookcase } from "../../furniture/AutoMovieArchetypeBookcase";

import { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";

import { AutoMovieArchetypeHingedCabinet } from "../../furniture/AutoMovieArchetypeHingedCabinet";

import { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";

/** Replay a saved wardrobe, chest, filing cabinet, locker or bookcase. */
export function createStorageArchetype(
  params: AutoMovieArchetypeStorage.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStorage.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const kind: AutoMovieArchetypeStorage.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeStorage.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeStorage.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeStorage.Affordance,
          AutoMovieArchetypeStorage.Dimension
        >
      >
    >
  > = {
    wardrobe: { build: AutoMovieArchetypeHingedCabinet.create },
    chest: { build: AutoMovieArchetypeDrawerUnit.create },
    filingCabinet: { build: AutoMovieArchetypeDrawerUnit.create },
    locker: { build: AutoMovieArchetypeHingedCabinet.create },
    bookcase: { build: AutoMovieArchetypeBookcase.create },
  };
  return variants[kind].build(params, seed);
}
