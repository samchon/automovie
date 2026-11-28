import type { AutoMovieArchetypeEquine } from "../AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { EquineEarProfiles } from "../equine/EquineEarProfiles";
import { HORSE_BANDS } from "../equine/HORSE_BANDS";
import type { QuadrupedProportions } from "../quadruped/QuadrupedProportions";

export namespace HorseRecipe {
  export const JENSEN: Readonly<AutoMovieArchetypeEquine.IMeans> = {
    withers: 1.72,
    girth: 2.04,
    mass: 640,
  };

  export const LENGTHS: Readonly<QuadrupedProportions.ILengths> = {
    fore: [0.189, 0.236, 0.173, 0.114],
    hind: [0.221, 0.237, 0.227, 0.113],
    trunk: 0.813,
  };

  export const STANCE: Readonly<QuadrupedProportions.IStance> = {
    fore: [-46.5, 0, 0, 32.6],
    hind: [25, -35, 0, 32.6],
  };

  export const BACK: number = 0.95;

  export const MASS: Readonly<QuadrupedProportions.IMassShares> = {
    trunk: 59.5,
    neck: 7,
    head: 4.4,
    tail: 0.1,
    fore: [4.6, 0.9, 0.3, 0.3],
    hind: [6.9, 1, 0.4, 0.3],
  };

  export const BUTTOCK: number = 185 / 172;

  export const BODY: AutoMovieArchetypeQuadrupedBody.IBody = {
    lengths: LENGTHS,
    stance: STANCE,
    back: BACK,
    buttock: BUTTOCK,
    mass: { ...MASS, withers: 0 },
    withers: 0.05,
    neck: { root: 0.06, radius: 0.08 },
    head: {
      poll: { rise: 0.27, ahead: 0.27 },
      nose: { drop: 0.31, ahead: 0.18 },
      radius: 0.06,
      mouth: 0.03,
      // Krebs et al. 2021's measured ear length with a transferred breadth (`EquineEarProfiles.horse`), an authored coarse jaw inside the head (half its radius, hinged 0.15 of the head's length below the poll) an authored coarse upper lip (0.4 of its radius from 0.75 of its length to the nose) and authored coarse nostrils (0.3 of its radius, set 0.4 back on the nose cap).
      ears: EquineEarProfiles.horse(),
      jaw: { radius: 0.5, hinge: 0.15 },
      lip: { radius: 0.4, root: 0.75 },
      nostrils: { radius: 0.3, back: 0.4 },
    },
    tail: { radius: 0.02, drop: 0.4, back: 0.1, dock: 0.65 },
    bones: {
      upperLimb: 0.055,
      lowerLimb: 0.035,
      cannon: 0.022,
      pastern: 0.022,
    },
    inset: 0.08,
    colors: { coat: "#8a5a3a", tail: "#3a2a1e" },
    foot: "hoof",
  };

  export const PROFILE: AutoMovieArchetypeEquine.IProfile = {
    archetype: "horse",
    names: {
      saddle: "saddle horse",
      harness: "driving horse",
      both: "postilion horse",
      pack: "pack horse",
      bare: "untacked horse",
      bareback: "bareback horse",
      sidesaddle: "side-saddle horse",
      surcingle: "vaulting horse",
    },
    bands: HORSE_BANDS,
    girth: (withers: number): number =>
      (withers * JENSEN.girth) / JENSEN.withers,
    body: BODY,
  };
}
