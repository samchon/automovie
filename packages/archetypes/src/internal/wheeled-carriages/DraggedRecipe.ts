import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDragged } from "../../vehicles/AutoMovieArchetypeDragged";

/*
 * The recipe values AutoMovieArchetypeDragged publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DraggedRecipe {
  /* Every dimension, in declaration order. */
  export const DIMENSIONS: readonly AutoMovieArchetypeDragged.Dimension[] = [
    "length",
    "width",
    "height",
    "handleHeight",
    "handleSpread",
    "mass",
  ];

  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeDragged.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    width: "m",
    height: "m",
    handleHeight: "m",
    handleSpread: "m",
    mass: "kg",
  };

  /*
   * Construction estimates per kind, none read from a maker: a walking plough
   * about 2.4 m over its handles with a 0.25 m share and 1.15 m high grips 0.45
   * m apart, about a walker's waist when the share is in the ground; a 1.2 by
   * 1.5 m harrow; a 4 m log 0.4 m through; a 2 m by 0.9 m sledge.
   */
  export const SIZES: Readonly<
    Record<
      AutoMovieArchetypeDragged.Kind,
      Readonly<Record<AutoMovieArchetypeDragged.Dimension, number>>
    >
  > = {
    plough: {
      length: 2.4,
      width: 0.25,
      height: 0.45,
      handleHeight: 1.15,
      handleSpread: 0.45,
      mass: 60,
    },
    harrow: {
      length: 1.5,
      width: 1.2,
      height: 0.15,
      handleHeight: 1,
      handleSpread: 1,
      mass: 50,
    },
    log: {
      length: 4,
      width: 0.4,
      height: 0.2,
      handleHeight: 1,
      handleSpread: 1,
      mass: 300,
    },
    sledge: {
      length: 2,
      width: 0.9,
      height: 0.35,
      handleHeight: 1,
      handleSpread: 1,
      mass: 80,
    },
  };
}
