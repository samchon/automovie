import type { AutoMovieArchetypeAshtray } from "../../../templates/props/AutoMovieArchetypeAshtray";

export const ASHTRAY_BUILD: Readonly<AutoMovieArchetypeAshtray.IBuild> = {
  wall: 0.005,
  floor: 0.005,
  foot: 1,
  roughness: 0.12,
  material: "glass",
  notches: { count: 4, turn: 12, depth: 0.25 },
};
