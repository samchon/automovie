import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { declarePoleVaultBox } from "./declarePoleVaultBox";

/**
 * Two uprights and the crossbar across them. A high jump's uprights carry the
 * bar's ends; a pole vault's stand clear of them and reach in with arms to the
 * pegs, over the box sunk in the runway.
 */
export function declareHighJump(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHighJump.Dimension>,
  params: AutoMovieArchetypeHighJump.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighJump.Affordance,
  AutoMovieArchetypeHighJump.Dimension
> {
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const setback = { dimension: "setback" } as const;
  const mass = { dimension: "mass" } as const;
  const vault: boolean = (params.kind) === "poleVault";
  const upright: number = params.uprightDiameter;
  const steel: string = "#d8d2c4";
  const z = vault ? setback : 0;
  // A vault's uprights stand a full upright outside the bar's ends.
  const standing = (side: number) =>
    vault
      ? ({ operator: "+", left: { operator: "*", left: { dimension: "length" }, right: side * 0.5 }, right: side * upright } as const)
      : ({ operator: "*", left: { dimension: "span" }, right: side * 0.5 } as const);
  const end = (side: number) => ({ operator: "*", left: { dimension: "length" }, right: side * 0.5 } as const);
  const radius = ({ operator: "*", left: { dimension: "diameter" }, right: 0.5 } as const);
  const bar = ({ operator: "+", left: { dimension: "height" }, right: { operator: "*", left: { dimension: "diameter" }, right: -0.5 } } as const);
  const peg = ({ operator: "+", left: { operator: "+", left: { dimension: "height" }, right: { operator: "*", left: { dimension: "diameter" }, right: -1 } }, right: -upright / 4 } as const);
  const top = ({ operator: "+", left: { dimension: "height" }, right: AutoMovieArchetypeHighJump.ABOVE } as const);
  // Only a vault has arms, and only a vault draws the span they reach in to.
  const inner = (side: number) =>
    vault ? ({ operator: "*", left: { dimension: "span" }, right: side * 0.5 } as const) : 0;
  const sides = [
    { name: "left", x: standing(1), reach: inner(1) },
    { name: "right", x: standing(-1), reach: inner(-1) },
  ] as const;
  const box = vault ? declarePoleVaultBox(params.plateThickness) : undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "highJump",
    name: vault ? "pole vault" : "high jump",
    draw,
    parts: [
      ...sides.map(
        ({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeHighJump.Dimension> => ({
          id: `upright-${name}`,
          color: steel,
          density: params.uprightDensity,
          shape: {
            type: "strut",
            radius: upright / 2,
            from: { part: null, offset: { x, z } },
            to: { part: null, offset: { x, y: top, z } },
          },
        }),
      ),
      ...(vault ? sides : []).map(
        ({ name, x, reach }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeHighJump.Dimension> => ({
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
        density: params.barDensity,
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
