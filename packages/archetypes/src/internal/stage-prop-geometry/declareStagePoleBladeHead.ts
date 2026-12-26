import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_POLE_BLADE_PROP_SIDE_BLADE } from "./STAGE_POLE_BLADE_PROP_SIDE_BLADE";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * A flat blade through its authored sections from the shaft's top to the display
 * height, with an ornament beside it where it has a side blade.
 */
export function declareStagePoleBladeHead(
  { sections, edge }: IStagePoleBladePropBlade,
  sided: boolean,
  color: string,
): IStageWeaponHead {
  const dim = quantity<Dimension>;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const top = { part: "shaft", align: { y: "max" } } as const;
  const blade = (
    id: string,
    outline: readonly StagePoleBladePropSection[],
    length: Bind,
    width: Bind,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id,
    color,
    shape: {
      type: "extrusion",
      depth: dim("headDepth"),
      // Ascend the cutting edge, cross the tip and descend the back.
      outer: [
        ...outline.map(([y, , right]) => ({
          x: scaled(right, width),
          y: scaled(y, length),
        })),
        ...[...outline].reverse().map(([y, left]) => ({
          x: scaled(left, width),
          y: scaled(y, length),
        })),
      ],
    },
  });
  return {
    parts: [
      blade("blade", sections, dim("headLength"), dim("headWidth")),
      ...(sided
        ? [
            blade(
              "sideBlade",
              STAGE_POLE_BLADE_PROP_SIDE_BLADE,
              dim("sideLength"),
              dim("sideReach"),
            ),
          ]
        : []),
    ],
    // The blades cross each other over the shaft's end.
    fits: [
      {
        parts: ["shaft", "blade", ...(sided ? ["sideBlade"] : [])],
        depth: scaled(0.5, dim("headDepth")),
      },
    ],
    connections: [
      { parent: top, child: { part: "blade" } },
      ...(sided ? [{ parent: top, child: { part: "sideBlade" } }] : []),
    ],
    sites: [
      {
        id: "tip",
        at: {
          part: "blade",
          station: { edge: sections.length - 1, at: 0.5 },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "edge",
        at: { part: "blade", station: { edge, at: 0.5 } },
      },
      {
        id: "rear",
        at: {
          part: "blade",
          station: { edge: 2 * (sections.length - 1) - edge, at: 0.5 },
        },
      },
      ...(sided
        ? ([
            {
              id: "sideEdge",
              at: { part: "sideBlade", station: { edge: 0, at: 0.5 } },
            },
          ] as const)
        : []),
      {
        id: "shaftGrip",
        symmetry: "round",
        at: { part: "shaft", facing: behind },
        aperture: dim("shaftDiameter"),
        length: dim("shaftLength"),
      },
      ...(
        [
          ["lowerGrip", "gripLower"],
          ["upperGrip", "gripUpper"],
        ] as const
      ).map(
        ([id, at]) =>
          ({
            id,
            symmetry: "round",
            at: {
              part: "shaft",
              align: { y: "min" },
              offset: { y: dim(at) },
              facing: behind,
            },
            aperture: dim("shaftDiameter"),
            length: dim("gripLength"),
          }) as const,
      ),
    ],
  };
}
type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
