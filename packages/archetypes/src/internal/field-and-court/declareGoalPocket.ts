import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { scaled } from "../authored-measures/scaled";
import { declareNetPanel } from "./declareNetPanel";
import { netHem } from "./netHem";

/**
 * The stays behind a goal's mouth and the four nets between them: over the top,
 * down the rear and one on each side.
 *
 * With a measured mesh each net hangs limp from the frame and the stays along all
 * its edges.
 *
 * @param x A post's middle on `+X` for `1` and on `-X` for `-1`.
 * @param colors Those of the stays and of the netting.
 * @param mesh What was measured of the net; absent, it hangs still.
 */
export function declareGoalPocket(
  { base, crest, pitch, twine, stay }: AutoMovieArchetypeFieldGoal.IPocket,
  x: (side: 1 | -1) => Bound<number>,
  colors: Readonly<{ stay: string; net: string }>,
  mesh?: AutoMovieArchetypeFieldGoal.IMesh,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  sites: Node<IAutoMovieModelSite<AutoMovieArchetypeFieldGoal.Hem>>[];
} {
  const back = scaled<AutoMovieArchetypeFieldGoal.Dimension>(-1, base);
  const high = scaled<AutoMovieArchetypeFieldGoal.Dimension>(-1, crest);
  const height = { dimension: "height" } as const;
  const slope = { dimension: "slope" } as const;
  // The lowest twine of a net lies on the ground.
  const foot = { operator: "*", left: 0.5, right: twine } as const;
  const deep = { operator: "*", left: 4, right: stay } as const;
  const sides = [
    ["left", "Left", 1],
    ["right", "Right", -1],
  ] as const;
  const rod = (
    id: string,
    from: Bound<{ x: number; y: number; z: number }>,
    to: Bound<{ x: number; y: number; z: number }>,
  ): Node<IAutoMovieModelElement> => ({
    id,
    color: colors.stay,
    shape: {
      type: "strut",
      radius: stay,
      from: { part: null, offset: from },
      to: { part: null, offset: to },
    },
  });
  const net = { color: colors.net, pitch, twine, mesh } as const;
  const panels = [
    // A side's net runs back from its post.
    ...sides.map(([side, name, sign]) =>
      declareNetPanel<AutoMovieArchetypeFieldGoal.Dimension>(
        {
          ...net,
          id: `net-${side}`,
          corners: [
            { x: 0, y: foot },
            { x: base, y: foot },
            { x: crest, y: height },
            { x: 0, y: height },
          ],
          held: [`hemPost${name}`, `hemTop${name}`, `hemRear${name}`, `hemSide${name}`],
        },
        {
          parent: {
            part: null,
            offset: { x: x(sign) },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
        },
      ),
    ),
    declareNetPanel<AutoMovieArchetypeFieldGoal.Dimension>(
      {
        ...net,
        id: "net-top",
        corners: [
          { x: x(-1), y: high },
          { x: x(1), y: high },
          { x: x(1), y: 0 },
          { x: x(-1), y: 0 },
        ],
        held: ["hemCrossbar", "hemCrest", "hemTopLeft", "hemTopRight"],
      },
      { parent: { part: null, offset: { y: height }, turn: { x: 90 } } },
    ),
    declareNetPanel<AutoMovieArchetypeFieldGoal.Dimension>(
      {
        ...net,
        id: "net-rear",
        corners: [
          { x: x(-1), y: foot },
          { x: x(1), y: foot },
          { x: x(1), y: slope },
          { x: x(-1), y: slope },
        ],
        held: ["hemCrest", "hemFoot", "hemRearLeft", "hemRearRight"],
      },
      {
        // Up from the ground to the back of the top. The leaning net's lower edge
        // is that of its front face, half a twine ahead of its middle.
        parent: {
          part: null,
          offset: { z: { operator: "-", left: foot, right: base } },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { to: { part: null, offset: { y: height, z: { operator: "-", left: foot, right: crest } } } },
          },
          reach: { z: foot },
        },
        child: {
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ),
  ];
  return {
    parts: [
      ...sides.flatMap(([side, , sign]) => [
        rod(`stay-top-${side}`, { x: x(sign), y: height, z: 0 }, { x: x(sign), y: height, z: high }),
        rod(`stay-rear-${side}`, { x: x(sign), y: stay, z: back }, { x: x(sign), y: height, z: high }),
        // Along the ground, resting on it.
        rod(`stay-foot-${side}`, { x: x(sign), y: stay, z: 0 }, { x: x(sign), y: stay, z: back }),
      ]),
      // The net folds down over it from the top to the rear.
      rod("stay-crest", { x: x(-1), y: height, z: high }, { x: x(1), y: height, z: high }),
      rod("stay-foot-rear", { x: x(-1), y: stay, z: back }, { x: x(1), y: stay, z: back }),
      ...panels.flatMap(({ parts }) => parts),
    ],
    connections: panels.flatMap(({ connections }) => connections),
    sites:
      mesh === undefined
        ? []
        : [
            netHem("hemCrossbar", { x: x(-1), y: height, z: 0 }, { x: x(1), y: height, z: 0 }, { x: 0, y: 1, z: 0 }, deep),
            netHem("hemCrest", { x: x(-1), y: height, z: high }, { x: x(1), y: height, z: high }, { x: 0, y: 1, z: -1 }, deep),
            netHem("hemFoot", { x: x(-1), y: foot, z: back }, { x: x(1), y: foot, z: back }, { x: 0, y: 0, z: -1 }, deep),
            ...sides.flatMap((
              [, name, sign],
            ): Node<IAutoMovieModelSite<AutoMovieArchetypeFieldGoal.Hem>>[] => [
              netHem(`hemPost${name}`, { x: x(sign), y: 0, z: 0 }, { x: x(sign), y: height, z: 0 }, { x: sign, y: 0, z: 0 }, deep),
              netHem(`hemTop${name}`, { x: x(sign), y: height, z: 0 }, { x: x(sign), y: height, z: high }, { x: sign, y: 1, z: 0 }, deep),
              netHem(`hemRear${name}`, { x: x(sign), y: 0, z: back }, { x: x(sign), y: height, z: high }, { x: sign, y: 0, z: -1 }, deep),
              netHem(`hemSide${name}`, { x: x(sign), y: foot, z: 0 }, { x: x(sign), y: foot, z: back }, { x: sign, y: 0, z: 0 }, deep),
            ]),
          ],
  };
}
type Bound<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeFieldGoal.Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeFieldGoal.Dimension>;
