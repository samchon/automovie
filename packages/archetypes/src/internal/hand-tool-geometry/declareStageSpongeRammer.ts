import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSpongeRammer } from "../../models/props/equipment/AutoMovieArchetypeStageSpongeRammer";
import { combine } from "../model-laws/combine";
import { FIELD_IMPLEMENTS_ASH } from "./FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_HEAD_WOODS } from "./FIELD_IMPLEMENTS_HEAD_WOODS";
import { FIELD_IMPLEMENTS_SPONGE_RAMMER } from "./FIELD_IMPLEMENTS_SPONGE_RAMMER";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * A rammer head and a woollen sponge on one ash staff. The wool carries its
 * measured weight, and the staff and the two wooden heads share the rest by
 * volume and density. The sponge's head lies undrawn inside the wool.
 */
export function declareStageSpongeRammer(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageSpongeRammer.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  AutoMovieArchetypeStageSpongeRammer.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageSpongeRammer.Dimension, number>
  >;
  const { mass } = values;
  const { rammer, rammerDiameter, sponge, spongeDiameter, loops, wool } =
    FIELD_IMPLEMENTS_SPONGE_RAMMER;
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    density: FIELD_IMPLEMENTS_ASH,
    radius: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
      values,
    ),
    height: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { length: 1 } },
          { factor: -rammer - sponge },
        ],
      },
      values,
    ),
  };
  const implement = declareStageFieldImplement({
    id,
    name: "spongeRammer",
    dimensions,
    rods: [
      {
        id: "rammer",
        color: "#c8a874",
        density: FIELD_IMPLEMENTS_HEAD_WOODS.rammer,
        radius: combine([0.5, rammerDiameter]),
        height: rammer,
      },
      staff,
      {
        id: "sponge",
        color: "#3b3631",
        mass: wool,
        radius: combine([0.5, spongeDiameter], [1, loops]),
        height: sponge,
      },
    ],
    held: staff,
    face: "normal",
    mass,
  });
  const end = { part: "sponge", align: { y: "max" } } as const;
  return {
    ...implement,
    parts: [
      ...implement.parts,
      {
        id: "spongeHead",
        color: "#c8a874",
        opacity: 0,
        density: FIELD_IMPLEMENTS_HEAD_WOODS.sponge,
        shape: {
          type: "cylinder",
          radius: combine([0.5, spongeDiameter]),
          height: sponge,
        },
      },
    ],
    connections: [
      ...(implement.connections ?? []),
      { parent: { part: "sponge" }, child: { part: "spongeHead" } },
    ],
    sites: [
      ...(implement.sites ?? []),
      { id: "tip", kind: "surface", direction: "along", at: end },
      {
        id: "rammer",
        kind: "surface",
        direction: "normal",
        at: {
          part: "rammer",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "sponge", kind: "surface", direction: "normal", at: end },
    ],
  };
}
