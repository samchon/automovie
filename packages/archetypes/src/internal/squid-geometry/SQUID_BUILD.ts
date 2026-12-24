import type { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";

/** A squid's build; no specimen was measured, and every value is a choice that its author may replace. */
export const SQUID_BUILD: AutoMovieArchetypeSquid.IBuild = {
  jet: 0.3,
  finBeat: 45,
  finBow: 40,
  mantle: [
    [0, 0.9],
    [0.35, 1],
    [0.75, 0.66],
    [1, 0.05],
  ],
  finRoot: 0.55,
  finWidest: 0.8,
  finThickness: 0.06,
  headRadius: 0.36,
  headBack: 0.3,
  eyeRadius: 0.1,
  eyeOut: 0.33,
  funnelRadius: 0.1,
  funnelRoot: [-0.34, 0],
  funnelMouth: [-0.42, -0.4],
  mouth: 0.8,
  arms: 8,
  armLinks: 4,
  armRadius: 0.055,
  armRoot: 0.18,
  armSpread: 0.26,
  tentacleLinks: 6,
  tentacleRadius: 0.035,
  tentacleRoot: 0.07,
  tentacleSpread: 0.1,
};
