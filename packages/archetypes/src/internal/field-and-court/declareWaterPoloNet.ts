import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { scaled } from "../authored-measures/scaled";
import { WATER_POLO_GOAL_NET } from "./WATER_POLO_GOAL_NET";
import { declareNetPanel } from "./declareNetPanel";
import { netHem } from "./netHem";

/**
 * The limp netting of a floating goal: down from the crossbar to the rail behind it,
 * from there to the water and on each side. Its lower edge hangs free in the water.
 *
 * @param props.rear The height of the rail above the water, metres.
 * @param props.deep How far a tie reaches over the edges of the net, metres.
 * @param props.post A post's middle on `+X` for `1` and on `-X` for `-1`.
 */
export function declareWaterPoloNet({ mesh, twine, rear, deep, post }: {
  readonly mesh: AutoMovieArchetypeWaterPoloGoal.IMesh;
  readonly twine: number;
  readonly rear: number;
  readonly deep: number;
  readonly post: (side: number) => Bound<number>;
}): {
  readonly parts: Node<IAutoMovieModelElement>[];
  readonly connections: Node<IAutoMovieModelConnection>[];
  readonly sites: Node<IAutoMovieModelSite<AutoMovieArchetypeWaterPoloGoal.Hem>>[];
} {
  const height = { dimension: "height" } as const;
  const bar = { dimension: "bar" } as const;
  const depth = { dimension: "depth" } as const;
  const slope = { dimension: "slope" } as const;
  const behind = scaled<Dimension>(-1, bar);
  const back = scaled<Dimension>(-1, depth);
  const net = {
    color: WATER_POLO_GOAL_NET,
    pitch: mesh.pitch,
    twine,
    mesh,
  } as const;
  const sides = [
    ["left", "Left", 1],
    ["right", "Right", -1],
  ] as const;
  const panels = [
    ...sides.map(([side, name, sign]) =>
      declareNetPanel<Dimension>(
        {
          ...net,
          id: `net-${side}`,
          // Back from the post's rear face to the rear stay.
          corners: [
            { x: bar, y: 0 },
            { x: depth, y: 0 },
            { x: depth, y: rear },
            { x: bar, y: height },
          ],
          held: [`hemPost${name}`, `hemTop${name}`, `hemRear${name}`],
        },
        {
          parent: {
            part: null,
            offset: { x: post(sign) },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
          },
        },
      ),
    ),
    declareNetPanel<Dimension>(
      {
        ...net,
        id: "net-top",
        corners: [
          { x: post(-1), y: 0 },
          { x: post(1), y: 0 },
          { x: post(1), y: slope },
          { x: post(-1), y: slope },
        ],
        held: ["hemRail", "hemCrossbar", "hemTopLeft", "hemTopRight"],
      },
      {
        // Up from the rail to the crossbar.
        parent: {
          part: null,
          offset: { y: rear, z: back },
          facing: {
            out: { x: 1, y: 0, z: 0 },
            along: { to: { part: null, offset: { y: height, z: behind } } },
          },
        },
        child: {
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
      },
    ),
    declareNetPanel<Dimension>(
      {
        ...net,
        id: "net-back",
        corners: [
          { x: post(-1), y: 0 },
          { x: post(1), y: 0 },
          { x: post(1), y: rear },
          { x: post(-1), y: rear },
        ],
        held: ["hemRail", "hemRearLeft", "hemRearRight"],
      },
      { parent: { part: null, offset: { z: back } } },
    ),
  ];
  return {
    parts: panels.flatMap(({ parts }) => parts),
    connections: panels.flatMap(({ connections }) => connections),
    sites: [
      netHem("hemCrossbar", { x: post(-1), y: height, z: behind }, { x: post(1), y: height, z: behind }, { x: 0, y: 1, z: 0 }, deep),
      netHem("hemRail", { x: post(-1), y: rear, z: back }, { x: post(1), y: rear, z: back }, { x: 0, y: 1, z: -1 }, deep),
      ...sides.flatMap(([, name, sign]): Node<IAutoMovieModelSite<AutoMovieArchetypeWaterPoloGoal.Hem>>[] => [
        netHem(`hemPost${name}`, { x: post(sign), y: 0, z: behind }, { x: post(sign), y: height, z: behind }, { x: sign, y: 0, z: 0 }, deep),
        netHem(`hemTop${name}`, { x: post(sign), y: height, z: behind }, { x: post(sign), y: rear, z: back }, { x: sign, y: 1, z: 0 }, deep),
        netHem(`hemRear${name}`, { x: post(sign), y: 0, z: back }, { x: post(sign), y: rear, z: back }, { x: sign, y: 0, z: -1 }, deep),
      ]),
    ],
  };
}
type Dimension = AutoMovieArchetypeWaterPoloGoal.Dimension;

type Bound<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
