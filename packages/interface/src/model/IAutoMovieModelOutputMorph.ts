/** The weight of a morph target, 0 at rest. */
export interface IAutoMovieModelOutputMorph {
  /** The variant. */
  type: "morph";

  /** Name of the target. Every mesh of the model that has it takes the weight. */
  target: string;
}
