import type {
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createPlatformBedArchetype } from "../bed-geometry/createPlatformBedArchetype";
import { declareModelSource } from "../environment-declaration/declareModelSource";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createHingedCabinetArchetype } from "../storage-mechanisms/createHingedCabinetArchetype";
import { BEDROOM_CHEST_GAP } from "./BEDROOM_CHEST_GAP";
import type { FurnishingResult } from "./FurnishingResult";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";
import { refuseFurnishingGap } from "./refuseFurnishingGap";

/**
 * Furnish a bedroom: a bed with its head centred on the `-z` wall, and a
 * wardrobe and a chest on the `+z` wall facing the bed's foot.
 *
 * The roles are `bed`, `wardrobe` and `chest`. The bed keeps the clear floor of
 * ROOM_CLEARANCES.bedSide beside both long sides, the 2010 ADA Standards'
 * parallel approach of 806.2.3, named `left side` and `right side`. The wardrobe
 * starts at the `+z` wall's run corner and the chest follows it `chestGap`
 * metres along the run; each keeps the forward-approach clear floor of
 * ROOM_CLEARANCES.clearFloor in front, named `forward approach`. The figures are
 * a coarse layout rule, not an accessibility or code compliance claim.
 *
 * @param params The room layout, the bed size and the wardrobe-to-chest gap.
 * @param seed Seeds the models.
 * @returns What stands in the room.
 */
export function createBedroomKit(
  params: AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams,
  seed?: number,
): FurnishingResult {
  const draw = (role: string): number | undefined =>
    seed === undefined ? undefined : deriveArchetypeSeed(seed, role);
  const bed: IAutoMovieModel = requireStockArchetype(
    createPlatformBedArchetype({ kind: params.bed ?? "double" }, draw("bed")),
  );
  const wardrobe: IAutoMovieModel = requireStockArchetype(
    createHingedCabinetArchetype({ kind: "wardrobe" }, draw("wardrobe")),
  );
  const chest: IAutoMovieModel = requireStockArchetype(
    createDrawerUnitArchetype({ kind: "chest" }, draw("chest")),
  );
  const front: IAutoMovieEnvironmentFreeSpace = {
    name: "forward approach",
    side: "front",
    depth: ROOM_CLEARANCES.clearFloor.depth,
    width: ROOM_CLEARANCES.clearFloor.width!,
  };
  const gap: number = params.chestGap ?? BEDROOM_CHEST_GAP;
  return declareFurnishing(
    "bedroomKit",
    params,
    [
      {
        id: "bed",
        model: declareModelSource(bed),
        relation: { type: "wall", wall: "-z" },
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
            depth: ROOM_CLEARANCES.bedSide.depth,
            width: ROOM_CLEARANCES.bedSide.width!,
          }),
        ),
      },
      {
        id: "wardrobe",
        model: declareModelSource(wardrobe),
        relation: { type: "wall", wall: "+z", along: { align: "start" } },
        clear: [front],
      },
      {
        id: "chest",
        model: declareModelSource(chest),
        relation: { type: "next", piece: "wardrobe", gap },
        clear: [front],
      },
    ],
    [],
    refuseFurnishingGap("chestGap", gap),
  );
}
