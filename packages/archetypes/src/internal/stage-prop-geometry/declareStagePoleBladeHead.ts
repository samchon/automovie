import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePoleBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStagePoleBladeProp";
import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";
import type { IStageWeaponHead } from "./IStageWeaponHead";
import { STAGE_POLE_BLADE_PROP_BLADES } from "./STAGE_POLE_BLADE_PROP_BLADES";
import { STAGE_POLE_BLADE_PROP_SIDE_BLADE } from "./STAGE_POLE_BLADE_PROP_SIDE_BLADE";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

type Dimension = AutoMovieArchetypeStageWeaponProp.Dimension;
type Measure = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A flat blade through its authored sections from the shaft's top to the display
 * height, with an ornament beside it on the side blade.
 */
export function declareStagePoleBladeHead(
  kind: AutoMovieArchetypeStagePoleBladeProp.Kind,
  shaft: Measure,
): IStageWeaponHead {
  const height = { dimension: "height" } as const;
  const scaled = (factor: number) =>
    ({ operator: "*", left: factor, right: height }) as const;
  const { sections, edge }: IStagePoleBladePropBlade =
    STAGE_POLE_BLADE_PROP_BLADES[kind];
  const ratio: number = sections[0]![0];
  const length = scaled(ratio);
  const aperture = { operator: "*", left: 2, right: shaft } as const;
  const gripLength = {
    operator: "min",
    left: 0.14,
    right: scaled(0.18 * ratio),
  } as const;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  function blade(
    id: string,
    outline: readonly StagePoleBladePropSection[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
    return {
      id,
      color: "#53575b",
      shape: {
        type: "extrusion",
        depth: scaled(2 * 0.012),
        // Ascend the cutting edge, cross the tip and descend the back.
        outer: [
          ...outline.map(([y, , right]) => ({
            x: scaled(right),
            y: scaled(y),
          })),
          ...[...outline].reverse().map(([y, left]) => ({
            x: scaled(left),
            y: scaled(y),
          })),
        ],
      },
    };
  }
  const sided: boolean = kind === "sideBlade";

  return {
    shaft: ratio,
    parts: [
      blade("blade", sections),
      ...(sided ? [blade("sideBlade", STAGE_POLE_BLADE_PROP_SIDE_BLADE)] : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "blade" } },
      ...(sided
        ? [{ parent: { part: null }, child: { part: "sideBlade" } }]
        : []),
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
        aperture,
        length,
      },
      ...(
        [
          ["grip-lower", 0.3],
          ["grip-upper", 0.7],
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
              offset: { y: scaled(at * ratio) },
              facing: behind,
            },
            grip: "power",
            aperture,
            length: gripLength,
          }) as const,
      ),
    ],
  };
}
