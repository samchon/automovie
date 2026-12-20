import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createPlatformBedArchetype } from "../bed-geometry/createPlatformBedArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createHingedCabinetArchetype } from "../storage-mechanisms/createHingedCabinetArchetype";
import { BEDROOM_CHEST_GAP } from "./BEDROOM_CHEST_GAP";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";
import { declareFurnishing } from "./declareFurnishing";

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
  location: IAutoMovieCompilerLocation,
  params: AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams,
  seed?: number,
): IAutoMovieEnvironmentFurnishing {
  const bed: IAutoMovieModelDeclaration = createPlatformBedArchetype({ location, kind: params.bed ?? "double", thickness: params.bedThickness, mass: params.bedMass }, seed);
  const wardrobe: IAutoMovieModelDeclaration = createHingedCabinetArchetype({ location, kind: "wardrobe", ...params.wardrobe }, seed);
  const chest: IAutoMovieModelDeclaration = createDrawerUnitArchetype({ location, kind: "chest", ...params.chest }, seed);
  const front: IAutoMovieEnvironmentFreeSpace = {
    name: "forward approach",
    side: "front",
    depth: ROOM_CLEARANCES.clearFloor.depth,
    width: ROOM_CLEARANCES.clearFloor.width!,
  };
  const gap: number = params.chestGap ?? BEDROOM_CHEST_GAP;
  return declareFurnishing(params,
    [
      {
        id: "bed",
        model: bed,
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
        model: wardrobe,
        relation: { type: "wall", wall: "+z", along: { align: "start" } },
        clear: [front],
      },
      {
        id: "chest",
        model: chest,
        relation: { type: "next", piece: "wardrobe", gap, minimumGap: 0 },
        clear: [front],
      },
    ],
  );
}
