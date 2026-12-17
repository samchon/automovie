import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";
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
  const { length, handleLength, gripDiameter, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeJumpRope.Dimension, number>
    >;
  const { swing } = params;
  const { cable, handle } = dimensions.choices;
  const inner: number = (swing?.separation ?? length) / 2;
  const level: number = swing === undefined ? gripDiameter / 2 : 0;
  const leg: number = swing === undefined ? 0 : swing.reach - inner;
  const sides = [
    { grip: "leftGrip", part: "leftHandle", sign: 1 },
    { grip: "rightGrip", part: "rightHandle", sign: -1 },
  ] as const;
  const legs: IAutoMovieModelElement[] =
    leg > 0
      ? sides.map(({ sign }) => ({
          id: `cordLeg${sign}`,
          color: "#d4a017",
          shape: {
            type: "strut",
            radius: JUMP_ROPE_CORD / 2,
            from: { part: null, offset: { x: sign * inner } },
            to: { part: null, offset: { x: sign * inner, y: leg } },
          },
        }))
      : [];
  return {
    id: params.id,
    name: `skipping rope ${handle}, ${cable} cable`,
    dimensions,
    ...(swing === undefined
      ? {}
      : { derived: { length: 2 * leg + Math.PI * inner } }),
    parts: [
      ...(swing === undefined
        ? [
            {
              id: "cord",
              color: "#d4a017",
              shape: {
                type: "strut" as const,
                radius: JUMP_ROPE_CORD / 2,
                from: { part: null, offset: { x: -inner, y: level } },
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
        ({ part, sign }): IAutoMovieModelElement => ({
          id: part,
          color: "#2c2f33",
          shape: {
            type: "strut",
            radius: gripDiameter / 2,
            from: { part: null, offset: { x: sign * inner, y: level } },
            to: {
              part: null,
              offset: { x: sign * (inner + handleLength), y: level },
            },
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
                offset: { y: swing.reach + JUMP_ROPE_CORD / 2 },
              },
              rides: "ropeTurn" as const,
            },
          ]),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
