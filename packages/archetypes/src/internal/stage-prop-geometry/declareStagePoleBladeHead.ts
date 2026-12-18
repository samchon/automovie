import type {
  IAutoMovieModelElement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeStagePoleBladeProp } from "../../props/equipment/AutoMovieArchetypeStagePoleBladeProp";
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
  height: number,
  shaft: number,
): IStageWeaponHead {
  const { sections, edge }: IStagePoleBladePropBlade =
    STAGE_POLE_BLADE_PROP_BLADES[kind];
  const ratio: number = sections[0]![0];
  const half: number = 0.012 * height;
  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const blade = (
    id: string,
    outline: readonly StagePoleBladePropSection[],
  ): IAutoMovieModelElement => ({
    id,
    color: "#968ccc",
    shape: {
      type: "loft",
      outer: outline.map(([y, left, right]): readonly IAutoMovieVector3[] => [
        { x: left * height, y: y * height, z: -half },
        { x: right * height, y: y * height, z: -half },
        { x: right * height, y: y * height, z: half },
        { x: left * height, y: y * height, z: half },
      ]),
    },
  });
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
          station: { section: sections.length - 1 },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      {
        id: "edge",
        kind: "surface",
        direction: "normal",
        at: { part: "blade", station: { section: edge + 0.5, angle: 0 } },
      },
      {
        id: "rear",
        kind: "surface",
        direction: "normal",
        at: { part: "blade", station: { section: edge + 0.5, angle: 180 } },
      },
      ...(sided
        ? ([
            {
              id: "side-edge",
              kind: "surface",
              direction: "normal",
              at: { part: "sideBlade", station: { section: 0.5, angle: 0 } },
            },
          ] as const)
        : []),
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: { part: "shaft", facing: behind },
        grip: "two-hand",
        aperture: 2 * shaft,
        length: ratio * height,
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
              offset: { y: at * ratio * height },
              facing: behind,
            },
            grip: "power",
            aperture: 2 * shaft,
            length: Math.min(0.14, 0.18 * ratio * height),
          }) as const,
      ),
    ],
  };
}
