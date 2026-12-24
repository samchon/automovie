import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageShaftProp } from "../../models/props/equipment/AutoMovieArchetypeStageShaftProp";
import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IStageWeaponHead } from "./IStageWeaponHead";

/**
 * An upright head with round ends, up to the display height. A halberd has an
 * axe toward `+X` and a hook opposite, both from the head's middle.
 */
export function declareStageShaftHead(
  kind: AutoMovieArchetypeStageShaftProp.Kind,
): IStageWeaponHead {
  const dim = quantity<Dimension>;
  const height = dim("height");
  const radius = scaled(0.5, dim("headWidth"));
  const reach = dim("axeReach");
  const blade = dim("axeLength");
  /** A flat side of the halberd; heights are shares of the axe's length. */
  const side = (
    id: string,
    out: Bind,
    outline: readonly (readonly [x: number, y: number])[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    color: PADDING,
    shape: {
      type: "extrusion",
      depth: dim("headDepth"),
      outer: outline.map(([x, y]) => ({
        x: scaled(x, out),
        y: scaled(y, blade),
      })),
    },
  });
  const halberd: boolean = kind === "halberd";
  const ornament = {
    id: "ornament",
    color: PADDING,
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
    parts: halberd
      ? [
          ornament,
          side("sideOrnament", reach, [
            [0, -0.2],
            [0.85, -0.5],
            [1, -0.2],
            [1, 0.2],
            [0.85, 0.5],
            [0, 0.2],
          ]),
          side("hook", scaled(-1, dim("hookReach")), [
            [0, 0.15],
            [1, -0.05],
            [0, -0.15],
          ]),
        ]
      : [ornament],
    connections: halberd
      ? [
          { parent: beside, child: { part: "sideOrnament" } },
          { parent: beside, child: { part: "hook" } },
        ]
      : [],
    sites: [
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: { part: null, offset: { y: height } },
      },
      ...(halberd
        ? ([
            {
              id: "edge",
              kind: "surface",
              direction: "normal",
              at: { part: "sideOrnament", station: { edge: 2, at: 0.5 } },
            },
            {
              id: "rear",
              kind: "surface",
              direction: "normal",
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

const PADDING = "#53575b";
