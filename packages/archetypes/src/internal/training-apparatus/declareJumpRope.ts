import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_CORD } from "./JUMP_ROPE_CORD";
import type { JumpRopeDrawDimension } from "./JumpRopeDrawDimension";

/**
 * Two handles along X joined by a cord.
 *
 * Without a swing the cord lies straight on the floor. With one, two straight
 * legs and a half circle rise over the handles' common axis, about which they
 * turn.
 */
export function declareJumpRope(
  dimensions: IAutoMovieModelDimensions<
    JumpRopeDrawDimension,
    {
      cable: AutoMovieArchetypeJumpRope.Cable;
      handle: AutoMovieArchetypeJumpRope.Handle;
    }
  >,
  params: AutoMovieArchetypeJumpRope.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeJumpRope.Dimension, number>
  >;
  const { handleLength, gripDiameter, mass } = values;
  const { swing } = params;
  const { cable, handle } = dimensions.choices;
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<JumpRopeDrawDimension>[]
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, values);
  // Half the width between the cord's ends: a loop's, or the straight cord's.
  const half: IAutoMovieModelLaw.ITerm<JumpRopeDrawDimension> = {
    factor: 1 / 2,
    powers: swing === undefined ? { length: 1 } : { separation: 1 },
  };
  const inner: number = sum(half);
  const thick: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { gripDiameter: 1 } }] },
    { gripDiameter },
  );
  const level: number = swing === undefined ? thick : 0;
  const leg: number =
    swing === undefined
      ? 0
      : sum(
          { factor: 1, powers: { reach: 1 } },
          { factor: -1 / 2, powers: { separation: 1 } },
        );
  // Each side's cord end and handle tip, mirrored about the middle.
  const sides = (
    [
      { grip: "leftGrip", part: "leftHandle", sign: 1 },
      { grip: "rightGrip", part: "rightHandle", sign: -1 },
    ] as const
  ).map((side) => ({
    ...side,
    end: sum({ ...half, factor: side.sign / 2 }),
    tip: sum(
      { ...half, factor: side.sign / 2 },
      { factor: side.sign, powers: { handleLength: 1 } },
    ),
  }));
  const hasLegs = AutoMovieCoreModelCompiler.fits(leg, {
    minimum: 0,
    open: "minimum",
  });
  const legs: IAutoMovieModelElement[] = hasLegs
    ? sides.map(({ sign, end }) => ({
        id: `cordLeg${sign}`,
        color: "#d4a017",
        shape: {
          type: "strut",
          radius: JUMP_ROPE_CORD / 2,
          from: { part: null, offset: { x: end } },
          to: { part: null, offset: { x: end, y: leg } },
        },
      }))
    : [];
  return {
    id: params.id,
    name: `skipping rope ${handle}, ${cable} cable`,
    dimensions,
    ...(swing === undefined
      ? {}
      : {
          derived: {
            // Two legs of `reach - separation / 2` and a half circle.
            length: sum(
              { factor: 2, powers: { reach: 1 } },
              { factor: Math.PI / 2 - 1, powers: { separation: 1 } },
            ),
          },
        }),
    parts: [
      ...(swing === undefined
        ? [
            {
              id: "cord",
              color: "#d4a017",
              shape: {
                type: "strut" as const,
                radius: JUMP_ROPE_CORD / 2,
                from: {
                  part: null,
                  offset: {
                    x: sum({ ...half, factor: -1 / 2 }),
                    y: level,
                  },
                },
                to: { part: null, offset: { x: inner, y: level } },
              },
            },
          ]
        : [
            ...legs,
            {
              id: "cordArc",
              color: "#d4a017",
              shape: {
                type: "torus" as const,
                radius: inner,
                tube: JUMP_ROPE_CORD / 2,
                arc: { from: 0, to: 180 },
              },
            },
          ]),
      ...sides.map(
        ({ part, end, tip }): IAutoMovieModelElement => ({
          id: part,
          color: "#2c2f33",
          shape: {
            type: "strut",
            radius: thick,
            from: { part: null, offset: { x: end, y: level } },
            to: { part: null, offset: { x: tip, y: level } },
          },
        }),
      ),
    ],
    connections:
      swing === undefined
        ? []
        : [
            {
              // The arc rises from its plane's +X, over +Y, to -X.
              parent: { part: null, offset: { y: leg }, turn: { x: -90 } },
              child: { part: "cordArc" },
            },
          ],
    joints:
      swing === undefined
        ? []
        : [
            {
              id: "ropeTurn",
              kind: "crank",
              at: {
                part: null,
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              radius: swing.reach,
              carries: [...legs.map(({ id }) => id), "cordArc"],
            },
          ],
    sites: [
      ...sides.map(({ grip, part }) => ({
        id: grip,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power" as const,
        aperture: gripDiameter,
        length: handleLength,
      })),
      ...(swing === undefined
        ? []
        : [
            {
              id: "cordTop" as const,
              kind: "surface" as const,
              at: {
                part: null,
                offset: {
                  y: sum(
                    { factor: 1, powers: { reach: 1 } },
                    { factor: JUMP_ROPE_CORD / 2 },
                  ),
                },
              },
              rides: "ropeTurn" as const,
            },
          ]),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
