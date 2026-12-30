import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IStageWeaponHead } from "./IStageWeaponHead";

/**
 * An upright head with round ends, up to the display height. An axe stands from its
 * middle toward `+X` and a hook opposite, where it has them.
 *
 * @param axe The outline of the axe and the hook, on a head that has them.
 */
export function declareStageShaftHead(
  axe: Readonly<AutoMovieArchetypeStageWeaponProp.IAxe> | undefined,
  color: string,
): IStageWeaponHead {
  const dim = quantity<Dimension>;
  const height = dim("height");
  const radius = scaled(0.5, dim("headWidth"));
  const reach = dim("axeReach");
  const blade = dim("axeLength");
  /** The flat axe or hook; heights are shares of the axe's length. */
  const side = (
    id: string,
    out: Bind,
    outline: readonly (readonly [x: number, y: Bind])[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    color,
    shape: {
      type: "extrusion",
      depth: dim("headDepth"),
      outer: outline.map(([x, y]) => ({
        x: scaled(x, out),
        y: scaled(y, blade),
      })),
    },
  });
  const ornament = {
    id: "ornament",
    color,
    shape: {
      type: "strut",
      radius,
      round: true,
      from: {
        part: null,
        offset: { y: sum(difference(height, dim("headLength")), radius) },
      },
      to: { part: null, offset: { y: difference(height, radius) } },
    },
  } as const;
  const beside = { part: null, offset: { y: dim("axeHeight") } } as const;
  return {
    parts: axe
      ? [
          ornament,
          side("sideOrnament", reach, [
            [0, scaled<never>(-0.5, axe.root)],
            [axe.corner, -0.5],
            [1, scaled<never>(-0.5, axe.edge)],
            [1, scaled<never>(0.5, axe.edge)],
            [axe.corner, 0.5],
            [0, scaled<never>(0.5, axe.root)],
          ]),
          side("hook", scaled(-1, dim("hookReach")), [
            [0, scaled<never>(0.5, axe.hook)],
            [1, scaled<never>(-1, axe.droop)],
            [0, scaled<never>(-0.5, axe.hook)],
          ]),
        ]
      : [ornament],
    // The padding stands round the shaft's end, and an axe's sides start on its axis.
    fits: [
      { parts: ["shaft", "ornament"], depth: radius },
      ...(axe
        ? [{
            parts: ["shaft", "ornament", "sideOrnament", "hook"],
            depth: {
              operator: "max" as const,
              left: radius,
              right: scaled(0.5, dim("shaftDiameter")),
            },
          }]
        : []),
    ],
    connections: axe
      ? [
          { parent: beside, child: { part: "sideOrnament" } },
          { parent: beside, child: { part: "hook" } },
        ]
      : [],
    sites: [
      {
        id: "tip",
        at: { part: null, offset: { y: height } },
      },
      ...(axe
        ? ([
            {
              id: "edge",
              at: { part: "sideOrnament", station: { edge: 2, at: 0.5 } },
            },
            {
              id: "rear",
              at: {
                part: "hook",
                farthest: { x: -1, y: 0, z: 0 },
                axes: "model",
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
            },
          ] as const)
        : []),
    ],
  };
}
type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
