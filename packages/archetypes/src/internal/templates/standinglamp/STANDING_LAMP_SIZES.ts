import type { AutoMovieArchetypeStandingLamp } from "../../../templates/props/AutoMovieArchetypeStandingLamp";

export const STANDING_LAMP_SIZES: Readonly<Record<AutoMovieArchetypeStandingLamp.Kind, Readonly<Record<AutoMovieArchetypeStandingLamp.PartDimension | "mass", number>>>> = {
  tableLamp: { overall: 0.41, stem: 0.3, base: 0.15, height: 0.15, shade: 0.19, shadeMass: 0.19, plate: 0.015, post: 0.012, wall: 0.001, mass: 0.81 },
  floorLamp: { overall: 1.53, stem: 1.3, base: 0.29, height: 0.31, shade: 0.42, shadeMass: 0.49, plate: 0.029, post: 0.0232, wall: 0.001, mass: 3.55 },
};
