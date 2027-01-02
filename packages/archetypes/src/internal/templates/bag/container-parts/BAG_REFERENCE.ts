import type { AutoMovieArchetypeBag } from "../../../../templates/props/AutoMovieArchetypeBag";

export const BAG_REFERENCE: Readonly<
  Record<AutoMovieArchetypeBag.Kind, Readonly<Partial<Record<AutoMovieArchetypeBag.Dimension, number>>>>
> = {
  tote: {
    width: 0.34,
    height: 0.32,
    depth: 0.16,
    handleDrop: 0.18,
    strapDrop: 0.58,
    handleDiameter: 0.025,
    mass: 0.6,
  },
  backpack: {
    width: 0.3,
    height: 0.42,
    depth: 0.18,
    handleDiameter: 0.025,
    mass: 0.45,
  },
  suitcase: {
    handleDiameter: 0.028,
    mass: 3.6,
  },
  briefcase: {
    width: 0.43,
    height: 0.37,
    depth: 0.11,
    handleDiameter: 0.028,
    mass: 2.6,
  },
  toolbox: {
    handleDiameter: 0.028,
    mass: 1.5,
  },
  handbag: {
    handleDrop: 0.115,
    handleDiameter: 0.024,
    mass: 0.3,
  },
  duffel: {
    width: 0.635,
    height: 0.355,
    depth: 0.355,
    handleDiameter: 0.028,
    mass: 1.62,
  },
};
