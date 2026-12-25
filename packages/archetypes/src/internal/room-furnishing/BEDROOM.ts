import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createPlatformBedArchetype } from "../bed-geometry/createPlatformBedArchetype";
import { createDrawerUnitArchetype } from "../storage-mechanisms/createDrawerUnitArchetype";
import { createHingedCabinetArchetype } from "../storage-mechanisms/createHingedCabinetArchetype";
import { ROOM_CLEARANCES } from "./ROOM_CLEARANCES";

/**
 * A bed with its head centred on the `-z` wall, and a wardrobe and a chest one
 * after the other on the `+z` wall facing the bed's foot.
 *
 * The bed keeps floor free beside both long sides, and the wardrobe and the chest
 * keep it free in front.
 */
export const BEDROOM: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "bed" | "wardrobe" | "chest",
  "bedSideDepth" | "bedSideWidth" | "approachDepth" | "approachWidth" | "chestGap"
> = {
  models: {
    bed: { create: createPlatformBedArchetype },
    wardrobe: { create: createHingedCabinetArchetype, sizes: { kind: "wardrobe" } },
    chest: { create: createDrawerUnitArchetype, sizes: { kind: "chest" } },
  },
  measures: {
    bedSideDepth: ROOM_CLEARANCES.bedSide.depth,
    bedSideWidth: ROOM_CLEARANCES.bedSide.width,
    approachDepth: ROOM_CLEARANCES.clearFloor.depth,
    approachWidth: ROOM_CLEARANCES.clearFloor.width,
  },
  pieces: [
    {
      id: "bed",
      model: "bed",
      relation: { type: "wall", wall: "-z", along: { align: "center" }, gap: 0 },
      // Left is that of a person who faces the bed from its foot.
      clear: [
        {
          name: "left side",
          side: "right",
          depth: { measure: "bedSideDepth" },
          width: { measure: "bedSideWidth" },
        },
        {
          name: "right side",
          side: "left",
          depth: { measure: "bedSideDepth" },
          width: { measure: "bedSideWidth" },
        },
      ],
    },
    {
      id: "wardrobe",
      model: "wardrobe",
      relation: { type: "wall", wall: "+z", along: { align: "start" }, gap: 0 },
      clear: [
        {
          name: "forward approach",
          side: "front",
          depth: { measure: "approachDepth" },
          width: { measure: "approachWidth" },
        },
      ],
    },
    {
      id: "chest",
      model: "chest",
      relation: { type: "next", piece: "wardrobe", gap: { measure: "chestGap" }, minimumGap: 0 },
      clear: [
        {
          name: "forward approach",
          side: "front",
          depth: { measure: "approachDepth" },
          width: { measure: "approachWidth" },
        },
      ],
    },
  ],
};
