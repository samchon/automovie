import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { combine } from "../model-laws/combine";
import { CANNON_PIECES_ESTIMATES } from "../stage-mechanisms/CANNON_PIECES_ESTIMATES";
import { CANNON_PIECES_MORTAR_ELEVATION } from "../stage-mechanisms/CANNON_PIECES_MORTAR_ELEVATION";

/** A mortar on its bed, its tube fixed at 45 degrees about its middle. */
export function declareMortar(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const { length, bore, bedLength, bedWidth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCannon.Dimension, number>
    >;
  const trunnions = {
    part: "bed",
    align: { y: "max" },
    offset: {
      y: combine([CANNON_PIECES_ESTIMATES.mortar, bedWidth]),
    },
    turn: { x: combine([1, 90], [-1, CANNON_PIECES_MORTAR_ELEVATION]) },
  } as const;
  const half: number = combine([0.5, length]);
  return {
    id,
    name: "mortar",
    dimensions,
    parts: [
      {
        id: "bed",
        color: "#6b5a3e",
        shape: {
          type: "box",
          width: bedWidth,
          height: combine([CANNON_PIECES_ESTIMATES.bed, bedWidth]),
          depth: bedLength,
        },
      },
      {
        id: "tube",
        color: "#3f4246",
        shape: {
          type: "strut",
          radius: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 0.5, powers: { tube: 1, bore: 1 } }] },
            { tube: CANNON_PIECES_ESTIMATES.tube, bore },
          ),
          from: { ...trunnions, reach: { y: -half } },
          to: { ...trunnions, reach: { y: half } },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "bed", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: { part: "tube", align: { y: "max" } },
      },
      {
        id: "vent",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          align: { y: "min" },
          offset: {
            y: combine([CANNON_PIECES_ESTIMATES.vent, length]),
          },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
