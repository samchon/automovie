/** A number of a light of the model. */
export interface IAutoMovieModelOutputLight {
  /** The variant. */
  type: "light";

  /** Id of the light among those of the model. */
  light: string;

  /** Which number: a factor on its stated `intensity`, 1 at rest, or its reach in metres. */
  property: "emission" | "range";
}
