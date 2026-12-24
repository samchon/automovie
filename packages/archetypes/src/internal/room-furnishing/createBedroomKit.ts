import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createPlatformBedArchetype } from "../bed-geometry/createPlatformBedArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createHingedCabinetArchetype } from "../storage-mechanisms/createHingedCabinetArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";

/**
 * A bed with its head centred on the `-z` wall, and a wardrobe and a chest one
 * after the other on the `+z` wall facing the bed's foot.
 *
 * The bed keeps floor free beside both long sides, and the wardrobe and the chest
 * keep it free in front.
 */
export function createBedroomKit(
  location: IAutoMovieCompilerLocation | undefined,
  params: AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const { bed, wardrobe, chest } = params;
  const sleeper: IAutoMovieEnvironmentModelSource =
    bed.source === undefined
      ? createPlatformBedArchetype({ ...bed, location }, seed)
      : bed.source;
  const hung: IAutoMovieEnvironmentModelSource =
    wardrobe.source === undefined
      ? createHingedCabinetArchetype(
          { ...wardrobe, location, kind: "wardrobe" },
          seed,
        )
      : wardrobe.source;
  const drawers: IAutoMovieEnvironmentModelSource =
    chest.source === undefined
      ? createDrawerUnitArchetype({ ...chest, location, kind: "chest" }, seed)
      : chest.source;
  const beside = params.bedSide ?? ROOM_CLEARANCES.bedSide;
  const before = params.approach ?? ROOM_CLEARANCES.clearFloor;
  const front: IAutoMovieEnvironmentFreeSpace = {
    name: "forward approach",
    side: "front",
    depth: before.depth,
    width: before.width,
  };
  return declareFurnishing(params, [
    {
      id: "bed",
      model: sleeper,
      relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0 },
      // Left is that of a person who faces the bed from its foot.
      clear: (
        [
          ["left side", "right"],
          ["right side", "left"],
        ] as const
      ).map(
        ([name, side]): IAutoMovieEnvironmentFreeSpace => ({
          name,
          side,
          depth: beside.depth,
          width: beside.width,
        }),
      ),
    },
    {
      id: "wardrobe",
      model: hung,
      relation: { type: "wall", wall: "+z", along: { align: "start" }, gap: 0 },
      clear: [front],
    },
    {
      id: "chest",
      model: drawers,
      relation: { type: "next", piece: "wardrobe", gap: params.chestGap, minimumGap: 0 },
      clear: [front],
    },
  ]);
}
