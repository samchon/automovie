import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../gym/AutoMovieArchetypeStillRings";

/** Two wooden rings on straps and cables, each swinging from a frame's beam. */
export function declareStillRings(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeStillRings.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const {
    opening,
    diameter,
    innerHeight,
    suspension,
    spacing,
    strapLength,
    strapWidth,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStillRings.Dimension, number>
  >;
  const pivot: number = innerHeight + suspension;
  const tube: number = diameter / 2;
  const radius: number = opening / 2 + tube;
  const bevel: number = tube * Math.SQRT1_2;
  const sections: number = 12;
  const posts = [
    { name: "left", x: 1.57 },
    { name: "right", x: -1.57 },
  ] as const;
  const rings = [
    { name: "left", x: spacing / 2 },
    { name: "right", x: -spacing / 2 },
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
            type: "ring",
            profile: [
              { x: radius - tube, y: 0 },
              { x: radius - bevel, y: -bevel },
              { x: radius, y: -tube },
              { x: radius + bevel, y: -bevel },
              { x: radius + tube, y: 0 },
              { x: radius + bevel, y: bevel },
              { x: radius, y: tube },
              { x: radius - bevel, y: bevel },
            ],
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
      ...posts.flatMap(({ name, x }): IAutoMovieModelConnection[] => [
        {
          parent: { part: "beam", align: { y: "min" }, offset: { x } },
          child: { part: `${name}-post`, align: { y: "max" } },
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
          child: { part: `${name}-ring`, offset: { z: tube - radius } },
        },
        {
          parent: {
            part: `${name}-ring`,
            offset: { z: radius + tube },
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
          facing: { out: { x: 1, y: 0, z: 0 } },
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
        at: { part: `${name}-ring`, offset: { z: -radius }, turn: { x: 90 } },
        aperture: diameter,
        // The straight run of the bottom section.
        length: 2 * radius * Math.tan(Math.PI / sections),
      }),
    ),
    physics: { mass, material: "steel" },
  };
}
