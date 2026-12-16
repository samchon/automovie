import { compileSupportedGrip } from "../part-composition/compileSupportedGrip";

export const prepareAnimalLeadGrip: ReturnType<typeof compileSupportedGrip<"approach" | "hold" | "letGo">> =
  compileSupportedGrip<"approach" | "hold" | "letGo">({ decisive: "grip", overlay: true });
