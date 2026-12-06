import type { IQuadrupedEquipmentBoxPart } from "./IQuadrupedEquipmentBoxPart";
import type { IQuadrupedEquipmentRodPart } from "./IQuadrupedEquipmentRodPart";

/** An admitted equipment part, kept outside the builder until the plan fits. */
export type QuadrupedEquipmentPart = IQuadrupedEquipmentRodPart | IQuadrupedEquipmentBoxPart;
