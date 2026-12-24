import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";

/**
 * The stays behind a goal's mouth and the four nets between them: over the top,
 * down the rear and one on each side.
 *
 * Behind each drawn net lies an undrawn panel as thick as its twine, the net's id
 * with `-stop`, which holds a ball. It weighs nothing, since the twine is weighed
 * already. The nets hang still: a ball ends at them and they do not give.
 *
 * @param x A post's middle on `+X` for `1` and on `-X` for `-1`.
 */
export function declareGoalPocket(
  { base, crest, pitch, twine, stay }: AutoMovieArchetypeFieldGoal.IPocket,
  x: (side: 1 | -1) => Bound<number>,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
} {
  const height = { dimension: "height" } as const;
  const slope = { dimension: "slope" } as const;
  const steel = "#c9ccd0";
  // The lowest twine of a net lies on the ground.
  const foot: number = twine / 2;
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  const rod = (
    id: string,
    from: Bound<{ x: number; y: number; z: number }>,
    to: Bound<{ x: number; y: number; z: number }>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: steel,
    shape: {
      type: "strut",
      radius: stay,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
    },
  });
  const net = (
    id: string,
    corners: readonly Bound<IAutoMovieVector2>[],
  ): Node<IAutoMovieModelElement>[] => [
    {
      id,
      color: "#f2f2f2",
      shape: { type: "net", corners, pitch, width: twine, depth: twine },
    },
    {
      id: `${id}-stop`,
      color: "#f2f2f2",
      opacity: 0,
      density: 0,
      shape: { type: "extrusion", outer: corners, depth: twine },
    },
  ];
  /** The same place for a net and for its panel. */
  const hung = (
    connection: Node<IAutoMovieModelConnection>,
  ): Node<IAutoMovieModelConnection>[] => [
    connection,
    {
      ...connection,
      child: { ...connection.child, part: `${connection.child.part}-stop` },
    },
  ];
  return {
    parts: [
      ...sides.flatMap(([side, sign]) => [
        rod(`stay-top-${side}`, { x: x(sign), y: height, z: 0 }, { x: x(sign), y: height, z: -crest }),
        rod(`stay-rear-${side}`, { x: x(sign), y: stay, z: -base }, { x: x(sign), y: height, z: -crest }),
        // Along the ground, resting on it.
        rod(`stay-foot-${side}`, { x: x(sign), y: stay, z: 0 }, { x: x(sign), y: stay, z: -base }),
        ...net(`net-${side}`, [
          { x: 0, y: foot },
          { x: base, y: foot },
          { x: crest, y: height },
          { x: 0, y: height },
        ]),
      ]),
      rod("stay-foot-rear", { x: x(-1), y: stay, z: -base }, { x: x(1), y: stay, z: -base }),
      ...net("net-top", [
        { x: x(-1), y: -crest },
        { x: x(1), y: -crest },
        { x: x(1), y: 0 },
        { x: x(-1), y: 0 },
      ]),
      ...net("net-rear", [
        { x: x(-1), y: foot },
        { x: x(1), y: foot },
        { x: x(1), y: slope },
        { x: x(-1), y: slope },
      ]),
    ],
    connections: [
      // A side's net runs back from its post.
      ...sides.map(([side, sign]): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: { x: x(sign) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        child: { part: `net-${side}` },
      })),
      {
        parent: { part: null, offset: { y: height }, turn: { x: 90 } },
        child: { part: "net-top" },
      },
      {
        // Up from the ground to the back of the top. The leaning net's lower edge
        // is that of its front face, half a twine ahead of its middle.
        parent: {
          part: null,
          offset: { z: foot - base },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { to: { part: null, offset: { y: height, z: foot - crest } } },
          },
          reach: { z: foot },
        },
        child: {
          part: "net-rear",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ].flatMap(hung),
  };
}
type Bound<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeGoal.Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeGoal.Dimension>;
