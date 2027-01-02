import { describeCommonCall } from "./describeCommonCall.ts";

/** Additional mounting and shirt calls, separate from the original builders. */
export const mountAndShirtCalls = ([
  ["templates/animals", "AnimalTack", "equipment", "QuadrupedEquipment.part", "animal-mounts/attachQuadrupedEquipment"],
  ["templates/animals", "AnimalTack", "lead", "QuadrupedLead.part", "animal-mounts/attachQuadrupedLead"],
  ["templates/animals", "AnimalTack", "halter", "Halter.part", "animal-mounts/attachHalter"],
  ["templates/animals", "AnimalTack", "hobble", "Hobble.part", "animal-mounts/attachHobble"],
  ["templates/animals", "AnimalTack", "packLoad", "PackLoad.part", "animal-mounts/attachPackLoad"],
  ["templates/animals", "LoadCarrier", "part", "LoadMount.part", "animal-mounts/attachLoadMount"],
  ["templates/garments", "ShirtDraft", "draft", "Shirt.draft", "shirt-block/declareShirtBlock"],
  ["templates/garments", "ShirtTrim", "cuffs", "Shirt.cuffs", "garments/AutoMovieArchetypeShirt/garment-shirt/shirtStyle"],
  ["templates/garments", "ShirtTrim", "collar", "Shirt.collar", "garments/AutoMovieArchetypeShirt/garment-shirt/shirtStyle"],
] as const).map(describeCommonCall);
