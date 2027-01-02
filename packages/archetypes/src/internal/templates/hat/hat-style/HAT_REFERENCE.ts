import type { AutoMovieArchetypeHat } from "../../../../templates/props/AutoMovieArchetypeHat";

export const HAT_REFERENCE: Readonly<{
  brimHat: Readonly<
    Pick<AutoMovieArchetypeHat.IBrimHat, "headRound" | "brim" | "height" | "thickness" | "mass">
  >;
  baseballCap: Readonly<
    Pick<AutoMovieArchetypeHat.ICap, "depth" | "height" | "thickness" | "visorLength" | "mass">
  >;
  beanie: Readonly<
    Pick<AutoMovieArchetypeHat.IBeanie, "depth" | "height" | "thickness" | "cuffHeight" | "mass">
  >;
}> = {
  brimHat: {
    headRound: 0.58,
    brim: 0.07,
    height: 0.11,
    thickness: 0.003,
    mass: 0.14,
  },
  baseballCap: {
    depth: 0.176,
    height: 0.11,
    thickness: 0.003,
    visorLength: 0.07,
    mass: 0.09,
  },
  beanie: {
    depth: 0.176,
    height: 0.19,
    thickness: 0.004,
    cuffHeight: 0.05,
    mass: 0.08,
  },
};
