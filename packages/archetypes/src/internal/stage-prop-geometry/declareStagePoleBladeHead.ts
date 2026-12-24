import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePoleBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStagePoleBladeProp";
import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_POLE_BLADE_PROP_BLADES } from "./STAGE_POLE_BLADE_PROP_BLADES";
import { STAGE_POLE_BLADE_PROP_SIDE_BLADE } from "./STAGE_POLE_BLADE_PROP_SIDE_BLADE";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * A flat blade through its authored sections from the shaft's top to the display
 * height, with an ornament beside it on the side blade.
 */
export function declareStagePoleBladeHead(
  kind: AutoMovieArchetypeStagePoleBladeProp.Kind,
): IStageWeaponHead {
  const dim = quantity<Dimension>;
  const { sections, edge }: IStagePoleBladePropBlade =
    STAGE_POLE_BLADE_PROP_BLADES[kind];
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
    color: "#53575b",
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
  const sided: boolean = kind === "sideBlade";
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
    connections: [
      { parent: top, child: { part: "blade" } },
      ...(sided ? [{ parent: top, child: { part: "sideBlade" } }] : []),
    ],
    sites: [
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: {
          part: "blade",
          station: { edge: sections.length - 1, at: 0.5 },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "edge",
        kind: "surface",
        direction: "normal",
        at: { part: "blade", station: { edge, at: 0.5 } },
      },
      {
        id: "rear",
        kind: "surface",
        direction: "normal",
        at: {
          part: "blade",
          station: { edge: 2 * (sections.length - 1) - edge, at: 0.5 },
        },
      },
      ...(sided
        ? ([
            {
              id: "side-edge",
              kind: "surface",
              direction: "normal",
              at: { part: "sideBlade", station: { edge: 0, at: 0.5 } },
            },
          ] as const)
        : []),
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: { part: "shaft", facing: behind },
        grip: "two-hand",
        aperture: dim("shaftDiameter"),
        length: dim("shaftLength"),
      },
      ...(
        [
          ["grip-lower", "gripLower"],
          ["grip-upper", "gripUpper"],
        ] as const
      ).map(
        ([id, at]) =>
          ({
            id,
            kind: "handle",
            symmetry: "round",
            at: {
              part: "shaft",
              align: { y: "min" },
              offset: { y: dim(at) },
              facing: behind,
            },
            grip: "power",
            aperture: dim("shaftDiameter"),
            length: dim("gripLength"),
          }) as const,
      ),
    ],
  };
}
type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
