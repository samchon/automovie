import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHighJump.Dimension, number>
  >;
  const { length, diameter, setback, mass } = values;
  const vault: boolean = dimensions.choices.kind === "poleVault";
  const upright: number = AutoMovieArchetypeHighJump.UPRIGHT;
  const steel: string = "#d8d2c4";
  const z: number = vault ? setback : 0;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeHighJump.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // A vault's uprights stand a full upright outside the bar's ends.
  const standing = (side: number): number =>
    vault
      ? sum(
          { factor: side * 0.5, powers: { length: 1 } },
          { factor: side * upright },
        )
      : sum({ factor: side * 0.5, powers: { span: 1 } });
  const end = (side: number): number =>
    sum({ factor: side * 0.5, powers: { length: 1 } });
  const radius: number = sum({ factor: 0.5, powers: { diameter: 1 } });
  const bar: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -0.5, powers: { diameter: 1 } },
  );
  const peg: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -1, powers: { diameter: 1 } },
    { factor: -upright / 4 },
  );
  const top: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: AutoMovieArchetypeHighJump.ABOVE },
  );
  // Only a vault has arms, and only a vault draws the span they reach in to.
  const inner = (side: number): number =>
    vault ? sum({ factor: side * 0.5, powers: { span: 1 } }) : 0;
  const sides = [
    { name: "left", x: standing(1), reach: inner(1) },
    { name: "right", x: standing(-1), reach: inner(-1) },
  ] as const;
  const box = vault ? declarePoleVaultBox(values) : undefined;
  return {
    id,
    name: vault ? "pole vault" : "high jump",
    dimensions,
    parts: [
      ...sides.map(
        ({ name, x }): IAutoMovieModelElement => ({
          id: `upright-${name}`,
          color: steel,
          density: 2,
          shape: {
            type: "strut",
            radius: upright / 2,
            from: { part: null, offset: { x, z } },
            to: { part: null, offset: { x, y: top, z } },
          },
        }),
      ),
      ...(vault ? sides : []).map(
        ({ name, x, reach }): IAutoMovieModelElement => ({
          id: `arm-${name}`,
          color: steel,
          shape: {
            type: "strut",
            radius: upright / 4,
            from: { part: null, offset: { x, y: peg, z } },
            to: { part: null, offset: { x: reach, y: peg, z } },
          },
        }),
      ),
      {
        id: "crossbar",
        color: "#e8c547",
        density: 0.3,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: end(-1), y: bar, z } },
          to: { part: null, offset: { x: end(1), y: bar, z } },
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
