import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";

/** No garment storage kind has a sourced sampling range. */
export const GARMENT_STORAGE_BANDS: Readonly<{
  clothesHanger: Readonly<
    Partial<Record<AutoMovieArchetypeGarmentStorage.ClothesHangerDimension, IAutoMovieModelBand>>
  >;
  garmentRack: Readonly<
    Partial<Record<AutoMovieArchetypeGarmentStorage.GarmentRackDimension, IAutoMovieModelBand>>
  >;
}> = {
  clothesHanger: {},
  garmentRack: {},
};
