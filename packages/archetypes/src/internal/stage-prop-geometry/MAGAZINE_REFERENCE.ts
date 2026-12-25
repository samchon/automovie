import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";

/**
 * What a magazine prop measures where its author says nothing, by kind, metres.
 * The makers publish its outer size and mass alone, so all of it is an
 * estimate.
 */
export const MAGAZINE_REFERENCE = {
  pistol: {
    wall: 0.0015,
    basePlate: 0.006,
    flange: 0.001,
    curve: 0,
    lip: 0.004,
    lipLength: 0.02,
    front: 0.012,
    follower: 0.004,
    followerDrop: 0.003,
  },
  rifle: {
    wall: 0.0015,
    basePlate: 0.01,
    flange: 0.0015,
    curve: 0.006,
    lip: 0.005,
    lipLength: 0.035,
    front: 0.012,
    follower: 0.005,
    followerDrop: 0.003,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeMagazine.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeMagazine.Dimension, number>>>
  >
>;
