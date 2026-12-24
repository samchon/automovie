import type { IAutoMovieRigMass } from "@automovie/interface";

/** The mass of a part that is weighed with the part that carries it. */
export const NO_MASS: IAutoMovieRigMass = {
  mass: 0,
  centre: { x: 0, y: 0, z: 0 },
  moments: { x: 0, y: 0, z: 0 },
  products: { x: 0, y: 0, z: 0 },
};
