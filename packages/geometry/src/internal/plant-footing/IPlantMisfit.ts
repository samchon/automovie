/** One measure at a plant's foot that lies outside what the plant states. */
export interface IPlantMisfit {
  /** The field of the footing. */
  measure: "slope" | "depth" | "dry";

  /** What was measured, degrees or metres. */
  measured: number;

  /** How far it lies past the nearer bound. */
  excess: number;

  /** The stated range and the measure in words. */
  reason: string;
}
