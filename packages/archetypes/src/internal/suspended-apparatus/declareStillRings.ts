import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";

/** Two wooden rings on straps and cables, each swinging from a frame's beam. */
export function declareStillRings(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStillRings.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStillRings.Dimension, number>
  >;
  const { diameter, innerHeight, strapLength, strapWidth, mass } = values;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeStillRings.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const pivot: number = sum(
    { factor: 1, powers: { innerHeight: 1 } },
    { factor: 1, powers: { suspension: 1 } },
  );
  const tube: number = sum({ factor: 0.5, powers: { diameter: 1 } });
  // The ring's centre line lies half a rim outside its opening.
  const radius: number = sum(
    { factor: 0.5, powers: { opening: 1 } },
    { factor: 0.5, powers: { diameter: 1 } },
  );
  // From the ring's centre: its outer edge, and its inner edge at the bottom.
  const outer: number = sum(
    { factor: 0.5, powers: { opening: 1 } },
    { factor: 1, powers: { diameter: 1 } },
  );
  const inner: number = sum({ factor: -0.5, powers: { opening: 1 } });
  const apart: number = sum({ factor: 0.5, powers: { spacing: 1 } });
  // The grip hangs below the ring's centre by its centre line's radius.
  const hung: number = sum(
    { factor: -0.5, powers: { opening: 1 } },
    { factor: -0.5, powers: { diameter: 1 } },
  );
  const sections: number = 12;
  const posts = [
    { name: "left", end: "max" },
    { name: "right", end: "min" },
  ] as const;
  const rings = [
    { name: "left", x: apart },
    { name: "right", x: sum({ factor: -0.5, powers: { spacing: 1 } }) },
  ] as const;
  return {
    id,
    name: "still rings",
    dimensions,
    parts: [
      {
        id: "beam",
        color: "#929ba2",
        shape: { type: "box", width: 3.24, height: 0.1, depth: 0.12 },
      },
      ...posts.flatMap(({ name }): IAutoMovieModelElement[] => [
        {
          id: `${name}-post`,
          color: "#929ba2",
          shape: { type: "box", width: 0.1, height: pivot, depth: 0.1 },
        },
        {
          id: `${name}-foot`,
          color: "#626d75",
          shape: { type: "box", width: 0.18, height: 0.08, depth: 2.8 },
        },
        ...[-1, 1].map(
          (side: number): IAutoMovieModelElement => ({
            id: `${name}-brace-${side}`,
            color: "#929ba2",
            shape: {
              type: "strut",
              radius: 0.021,
              from: {
                part: `${name}-foot`,
                align: { y: "max" },
                offset: { z: side * 1.3 },
              },
              to: {
                part: `${name}-post`,
                align: { y: "min" },
                offset: { y: 2.3 },
              },
            },
          }),
        ),
      ]),
      ...rings.flatMap(({ name, x }): IAutoMovieModelElement[] => [
        {
          id: `${name}-cable`,
          color: "#45474b",
          shape: {
            type: "strut",
            radius: 0.006,
            from: { part: `${name}-strap`, align: { y: "max" } },
            to: { part: "beam", align: { y: "min" }, offset: { x } },
          },
        },
        {
          id: `${name}-strap`,
          color: "#62646b",
          shape: {
            type: "box",
            width: strapWidth,
            height: strapLength,
            depth: 0.006,
          },
        },
        {
          id: `${name}-ring`,
          color: "#b58755",
          shape: {
            type: "torus",
            radius,
            tube,
            sides: 8,
            segments: sections,
            // The first section lies level at the bottom, where a hand holds it.
            arc: { from: 270 - 180 / sections, to: 630 - 180 / sections },
            radii: "face",
          },
        },
      ]),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: pivot } },
        child: { part: "beam", align: { y: "min" } },
      },
      ...posts.flatMap(({ name, end }): IAutoMovieModelConnection[] => [
        {
          // Each post stands under an end of the beam.
          parent: { part: "beam", align: { x: end, y: "min" } },
          child: { part: `${name}-post`, align: { x: end, y: "max" } },
        },
        {
          parent: { part: `${name}-post`, align: { y: "min" } },
          child: { part: `${name}-foot`, align: { y: "min" } },
        },
      ]),
      ...rings.flatMap(({ name, x }): IAutoMovieModelConnection[] => [
        {
          parent: {
            part: null,
            offset: { x, y: innerHeight },
            turn: { x: -90 },
          },
          child: { part: `${name}-ring`, offset: { z: inner } },
        },
        {
          parent: {
            part: `${name}-ring`,
            offset: { z: outer },
            turn: { x: 90 },
          },
          child: { part: `${name}-strap`, align: { y: "min" } },
        },
      ]),
    ],
    joints: rings.map(
      ({
        name,
        x,
      }): IAutoMovieModelJoint<AutoMovieArchetypeStillRings.Affordance> => ({
        id: `${name}Pivot`,
        kind: "hinge",
        at: {
          part: "beam",
          align: { y: "min" },
          offset: { x },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: 80,
        reverse: 80,
        carries: [`${name}-cable`, `${name}-strap`, `${name}-ring`],
      }),
    ),
    sites: rings.map(
      ({
        name,
      }): IAutoMovieModelSite<AutoMovieArchetypeStillRings.Affordance> => ({
        id: `${name}Grip`,
        kind: "handle",
        symmetry: "round",
        // On the bottom section, whose straight run gives the grip's length.
        at: { part: `${name}-ring`, offset: { z: hung }, turn: { x: 90 } },
        aperture: diameter,
      }),
    ),
    physics: { mass, material: "steel" },
  };
}
