import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { TRAINING_COLORS } from "./TRAINING_COLORS";

/**
 * Two handles along X joined by a cord.
 *
 * Without a swing the cord lies straight on the floor. With one, two straight
 * legs and a half circle rise over the handles' common axis, about which they
 * turn. A rope of measured `matter` declares its cable as a limp cord held by
 * the two handles so it hangs, lags and whips; without it the cord stays stiff.
 */
export function declareJumpRope(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeJumpRope.Dimension>,
  params: AutoMovieArchetypeJumpRope.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const colors = { ...TRAINING_COLORS.jumpRope, ...params.colors };
  const handleLength = { dimension: "handleLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const reach = { dimension: "reach" } as const;
  const halfSpan = { dimension: "halfSpan" } as const;
  type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeJumpRope.Dimension>;
  const { swing, matter } = params;
  const limp: boolean = matter !== undefined;
  const thin = scaled(
    0.5,
    quantity<AutoMovieArchetypeJumpRope.Dimension>("cord"),
  );
  const inner = swing === undefined
    ? { operator: "*" as const, left: 0.5, right: length }
    : halfSpan;
  const thick = { operator: "*", left: 0.5, right: gripDiameter } as const;
  const level = swing === undefined ? thick : 0;
  const leg = { dimension: "leg" } as const;
  const sides = ([
    { grip: "leftGrip", part: "leftHandle", sign: 1 },
    { grip: "rightGrip", part: "rightHandle", sign: -1 },
  ] as const).map((side) => ({
    ...side,
    end: { operator: "*", left: side.sign, right: inner } as const,
    tip: { operator: "*", left: side.sign, right: { operator: "+", left: inner, right: handleLength } } as const,
  }));
  const legs: Part[] = swing?.reach !== undefined && !limp
    ? sides.map(
        ({ sign, end }): Part => ({
          id: `cordLeg${sign}`,
          color: colors.cord,
          shape: {
            type: "strut",
            radius: thin,
            from: { part: null, offset: { x: end } },
            to: { part: null, offset: { x: end, y: leg } },
          },
        }),
      )
    : [];
  const limpArch: Part[] = swing !== undefined && limp
    ? [
        {
          id: "cord",
          color: colors.cord,
          shape: {
            type: "path",
            radius: thin,
            points: [
              { x: scaled(-1, inner), y: 0, z: 0 },
              ...(swing.reach !== undefined
                ? [{ x: scaled(-1, inner), y: leg, z: 0 }]
                : []),
              { x: 0, y: reach, z: 0 },
              ...(swing.reach !== undefined
                ? [{ x: inner, y: leg, z: 0 }]
                : []),
              { x: inner, y: 0, z: 0 },
            ],
          },
          ...cordOf(matter, ["leftGrip", "rightGrip"]),
        },
      ]
    : [];
  return {
    type: "model", location: params.location, id: params.id ?? "jumpRope",
    name: "skipping rope", draw,
    parts: [
      ...(swing === undefined
        ? [
            {
              id: "cord",
              color: colors.cord,
              shape: {
                type: "strut" as const,
                radius: thin,
                from: {
                  part: null,
                  offset: {
                    x: { operator: "*" as const, left: -1, right: inner },
                    y: level,
                  },
                },
                to: { part: null, offset: { x: inner, y: level } },
              },
              ...cordOf(matter, ["leftGrip", "rightGrip"]),
            },
          ]
        : limp
          ? limpArch
          : [
              ...legs,
              {
                id: "cordArc",
                color: colors.cord,
                shape: {
                  type: "torus" as const,
                  radius: inner,
                  tube: thin,
                  arc: { from: 0, to: 180 },
                },
              },
            ]),
      ...sides.map(
        ({ part, end, tip }): Part => ({
          id: part,
          color: colors.handles,
          shape: {
            type: "strut",
            radius: thick,
            from: { part: null, offset: { x: end, y: level } },
            to: { part: null, offset: { x: tip, y: level } },
          },
        }),
      ),
    ],
    // The cord bends at the handles, whose ends hold it.
    fits: swing === undefined || limp
      ? []
      : [{ parts: ["cordArc", ...legs.map(({ id }) => id), ...sides.map((
        { part },
      ) => part)], depth: thin }],
    connections:
      swing === undefined || limp
        ? []
        : [
            {
              // The arc rises from its plane's +X, over +Y, to -X.
              parent: { part: null, offset: { y: leg }, turn: { x: -90 } },
              child: { part: "cordArc" },
            },
          ],
    joints:
      swing === undefined || limp
        ? []
        : [
            {
              id: "ropeTurn",
              kind: "hinge",
              endless: true,
              at: {
                part: null,
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              radius: reach,
              carries: [...legs.map(({ id }) => id), "cordArc"],
            },
          ],
    sites: touching([
      ...sides.map(({ grip, part }) => ({
        id: grip,
        symmetry: "round" as const,
        at: {
          part,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: gripDiameter,
        length: handleLength,
      })),
      ...(swing === undefined || limp
        ? []
        : [
            {
              id: "cordTop" as const,
              at: {
                part: null,
                offset: {
                  y: { operator: "+" as const, left: reach, right: thin },
                },
              },
              rides: "ropeTurn" as const,
            },
          ]),
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
