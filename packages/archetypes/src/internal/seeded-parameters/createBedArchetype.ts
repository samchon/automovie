import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { IArchetypeDispatch } from "./IArchetypeDispatch";

import { AutoMovieArchetypeBunkBed } from "../../furniture/AutoMovieArchetypeBunkBed";

import { AutoMovieArchetypeCrib } from "../../furniture/AutoMovieArchetypeCrib";

import { AutoMovieArchetypeGurney } from "../../furniture/AutoMovieArchetypeGurney";

import { AutoMovieArchetypeHospitalBed } from "../../furniture/AutoMovieArchetypeHospitalBed";

import { AutoMovieArchetypeMattress } from "../../furniture/AutoMovieArchetypeMattress";

import { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

import { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";

/** Replay a stored platform bed, loose mattress, care bed, crib or bunk. */
export function createBedArchetype(
  params: AutoMovieArchetypeBed.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const kind: AutoMovieArchetypeBed.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // Each variant admits the saved parameters with its own draw, so the table
  // holds its producers as dispatch methods.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeBed.Kind,
      IArchetypeDispatch<
        Omit<AutoMovieArchetypeBed.IParams, "kind">,
        AutoMovieArchetype<
          AutoMovieArchetypeBed.Affordance,
          AutoMovieArchetypeBed.Dimension
        >
      >
    >
  > = {
    single: { build: AutoMovieArchetypePlatformBed.create },
    double: { build: AutoMovieArchetypePlatformBed.create },
    mattress: { build: AutoMovieArchetypeMattress.create },
    hospital: { build: AutoMovieArchetypeHospitalBed.create },
    gurney: { build: AutoMovieArchetypeGurney.create },
    crib: { build: AutoMovieArchetypeCrib.create },
    bunk: { build: AutoMovieArchetypeBunkBed.create },
  };
  return variants[kind].build(params, seed);
}
