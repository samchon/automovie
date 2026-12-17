import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSpongeRammer } from "../../props/equipment/AutoMovieArchetypeStageSpongeRammer";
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
  const { length, shaftDiameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageSpongeRammer.Dimension, number>
  >;
  const { rammer, rammerDiameter, sponge, spongeDiameter, loops, wool } =
    FIELD_IMPLEMENTS_SPONGE_RAMMER;
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    density: FIELD_IMPLEMENTS_ASH,
    radius: shaftDiameter / 2,
    height: length - rammer - sponge,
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
        radius: rammerDiameter / 2,
        height: rammer,
      },
      staff,
      {
        id: "sponge",
        color: "#3b3631",
        share: wool / mass,
        radius: spongeDiameter / 2 + loops,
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
          radius: spongeDiameter / 2,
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
