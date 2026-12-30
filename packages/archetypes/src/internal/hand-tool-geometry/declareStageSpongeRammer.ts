import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSpongeRammer } from "../../models/props/equipment/AutoMovieArchetypeStageSpongeRammer";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FIELD_IMPLEMENTS_ASH } from "./FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_HEAD_WOODS } from "./FIELD_IMPLEMENTS_HEAD_WOODS";
import type { IStageImplementRod } from "./IStageImplementRod";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { STAGE_SPONGE_RAMMER_BUILD } from "./STAGE_SPONGE_RAMMER_BUILD";
import { STAGE_SPONGE_RAMMER_COLORS } from "./STAGE_SPONGE_RAMMER_COLORS";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * A rammer head and a woollen sponge on one ash staff. The wool carries its
 * measured weight, and the staff and the two wooden heads share the rest by
 * volume and density. The sponge's head lies undrawn inside the wool.
 */
export function declareStageSpongeRammer(
  params: AutoMovieArchetypeStageSpongeRammer.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  LongImplementDrawDimension
> {
  const build = { ...STAGE_SPONGE_RAMMER_BUILD, ...params.build };
  const colors = { ...STAGE_SPONGE_RAMMER_COLORS, ...params.colors };
  const rammerLength = quantity<LongImplementDrawDimension>("rammerLength");
  const spongeLength = quantity<LongImplementDrawDimension>("spongeLength");
  const spongeRadius = scaled<LongImplementDrawDimension>(
    0.5,
    quantity("spongeDiameter"),
  );
  const staff: IStageImplementRod = {
    id: "staff",
    color: colors.staff,
    density: FIELD_IMPLEMENTS_ASH,
    radius: scaled(0.5, quantity("shaftDiameter")),
    height: difference(quantity("length"), sum(rammerLength, spongeLength)),
  };
  const implement = declareStageFieldImplement({
    id: params.id,
    location: params.location,
    name: "spongeRammer",
    draw,
    rods: [
      {
        id: "rammer",
        color: colors.rammer,
        density: FIELD_IMPLEMENTS_HEAD_WOODS.rammer,
        radius: scaled(0.5, quantity("rammerDiameter")),
        height: scaled(difference<LongImplementDrawDimension>(1, build.neck), rammerLength),
      },
      {
        id: "neck",
        color: colors.rammer,
        density: FIELD_IMPLEMENTS_HEAD_WOODS.rammer,
        radius: scaled(0.5, quantity("neckDiameter")),
        height: scaled(build.neck, rammerLength),
      },
      staff,
      {
        id: "sponge",
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
        color: colors.sponge,
        mass: quantity("woolMass"),
        radius: sum(spongeRadius, quantity("loops")),
        height: spongeLength,
      },
    ],
    held: staff,
    mass: { dimension: "mass" },
  });
  const end = { part: "sponge", align: { y: "max" } } as const;
  return {
    ...implement,
    parts: [
      ...implement.parts,
      {
        id: "spongeHead",
        color: colors.sponge,
        opacity: 0,
        density: FIELD_IMPLEMENTS_HEAD_WOODS.sponge,
        shape: {
          type: "cylinder",
          radius: spongeRadius,
          height: spongeLength,
        },
      },
    ],
    connections: [
      ...(implement.connections ?? []),
      { parent: { part: "sponge" }, child: { part: "spongeHead" } },
    ],
    sites: [
      ...(implement.sites ?? []),
      { id: "tip", at: end },
      {
        id: "rammer",
        at: {
          part: "rammer",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      { id: "sponge", at: end },
    ],
  };
}
