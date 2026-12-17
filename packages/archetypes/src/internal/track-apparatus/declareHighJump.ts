import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../sport/equipment/AutoMovieArchetypeHighJump";
import { declarePoleVaultBox } from "./declarePoleVaultBox";

/**
 * Two uprights and the crossbar across them. A high jump's uprights carry the
 * bar's ends; a pole vault's stand clear of them and reach in with arms to the
 * pegs, over the box sunk in the runway.
 */
export function declareHighJump(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHighJump.Dimension,
    { kind: AutoMovieArchetypeHighJump.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighJump.Affordance,
  AutoMovieArchetypeHighJump.Dimension
> {
  const { height, length, diameter, span, setback, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeHighJump.Dimension, number>
    >;
  const vault: boolean = dimensions.choices.kind === "poleVault";
  const upright: number = AutoMovieArchetypeHighJump.UPRIGHT;
  const steel: string = "#d8d2c4";
  const z: number = vault ? setback : 0;
  const standing: number = vault ? length / 2 + upright : span / 2;
  const bar: number = height - diameter / 2;
  const peg: number = height - diameter - upright / 4;
  const sides = [
    { name: "left", side: 1 },
    { name: "right", side: -1 },
  ] as const;
  const box = vault ? declarePoleVaultBox(dimensions.values) : undefined;
  return {
    id,
    name: vault ? "pole vault" : "high jump",
    dimensions,
    parts: [
      ...sides.map(
        ({ name, side }): IAutoMovieModelElement => ({
          id: `upright-${name}`,
          color: steel,
          density: 2,
          shape: {
            type: "strut",
            radius: upright / 2,
            from: { part: null, offset: { x: side * standing, z } },
            to: {
              part: null,
              offset: {
                x: side * standing,
                y: height + AutoMovieArchetypeHighJump.ABOVE,
                z,
              },
            },
          },
        }),
      ),
      ...(vault ? sides : []).map(
        ({ name, side }): IAutoMovieModelElement => ({
          id: `arm-${name}`,
          color: steel,
          shape: {
            type: "strut",
            radius: upright / 4,
            from: { part: null, offset: { x: side * standing, y: peg, z } },
            to: { part: null, offset: { x: (side * span) / 2, y: peg, z } },
          },
        }),
      ),
      {
        id: "crossbar",
        color: "#e8c547",
        density: 0.3,
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: -length / 2, y: bar, z } },
          to: { part: null, offset: { x: length / 2, y: bar, z } },
        },
      },
      ...(box?.parts ?? []),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "crossbar",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        aperture: diameter,
        length,
      },
      ...(box?.sites ?? []),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
