/** A number of a material. */
export interface IAutoMovieModelOutputMaterial {
  /** The variant. */
  type: "material";

  /** Id of the material among those of the model. */
  material: string;

  /**
   * Which number. `emission` is a factor on the stated `emissive` colour, 1 at rest unless
   * the entry states its `rest`. The others are the numbers of these names, which stay
   * within the bounds that the material states for them.
   */
  property: "emission" | "opacity" | "roughness" | "metallic" | "transmission" | "clearcoat";
}
