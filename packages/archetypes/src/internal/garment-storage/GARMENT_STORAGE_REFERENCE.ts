import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";

/** One authored layout for each garment storage kind, without a measured product. */
export const GARMENT_STORAGE_REFERENCE: Readonly<{
  clothesHanger: Readonly<
    Record<
      AutoMovieArchetypeGarmentStorage.ClothesHangerDimension | "mass",
      number
    >
  >;
  garmentRack: Readonly<
    Record<
      AutoMovieArchetypeGarmentStorage.GarmentRackDimension | "mass",
      number
    >
  >;
}> = {
  clothesHanger: {
    width: 0.44,
    height: 0.23,
    thickness: 0.014,
    stock: 0.012,
    hookHeight: 0.1,
    hookWire: 0.004,
    hookRadius: 0.024,
    mass: 0.13,
  },
  garmentRack: {
    width: 1.2,
    height: 1.6,
    depth: 0.5,
    postDiameter: 0.032,
    railDiameter: 0.025,
    lowerRailHeight: 0.15,
    mass: 5,
  },
};
