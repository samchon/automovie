import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeStageFencingProp } from "../../props/AutoMovieArchetypeStageFencingProp";

import { AutoMovieArchetypeStagePracticeSwordProp } from "../../props/AutoMovieArchetypeStagePracticeSwordProp";

import { AutoMovieArchetypeStageTwoHandedSwordProp } from "../../props/AutoMovieArchetypeStageTwoHandedSwordProp";

import { AutoMovieArchetypeStageBladeProp } from "../../props/AutoMovieArchetypeStageBladeProp";

/** A digital padded blade silhouette for sport or theatrical staging. */
export function createStageBladePropArchetype(
  params: AutoMovieArchetypeStageBladeProp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageBladeProp.Affordance,
  AutoMovieArchetypeStageBladeProp.Dimension
> {
  const kind: AutoMovieArchetypeStageBladeProp.Kind = params.kind;
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeStageBladeProp.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeStageBladeProp.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeStageBladeProp.Affordance,
          AutoMovieArchetypeStageBladeProp.Dimension
        >
      >
    >
  > = {
    foil: { build: AutoMovieArchetypeStageFencingProp.create },
    epee: { build: AutoMovieArchetypeStageFencingProp.create },
    sabre: { build: AutoMovieArchetypeStageFencingProp.create },
    shinai: { build: AutoMovieArchetypeStagePracticeSwordProp.create },
    longsword: { build: AutoMovieArchetypeStageTwoHandedSwordProp.create },
  };
  return variants[kind].build(params, seed);
}
