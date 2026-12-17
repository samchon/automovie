import type { AutoMovieAcousticMaterial } from "../../material/AutoMovieAcousticMaterial";
import type { IAutoMovieBodyContact } from "../IAutoMovieBodyContact";
import type { IAutoMovieBodyDrag } from "../IAutoMovieBodyDrag";
import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";

/** A model's total mass, material and measured contact data. */
export interface IAutoMovieModelPhysics {
  /**
   * Total mass of the declared parts and lines, kilograms, without nested
   * assemblies.
   *
   * @minimum 0
   */
  mass: number;

  /** The material the model is made of. */
  material: AutoMovieModelMaterial;

  /**
   * The class it sounds as when struck, for a `composite`. Absent, its material
   * gives the class.
   */
  acoustic?: AutoMovieAcousticMaterial;

  /** The material it rests on its support with; absent, its friction is unknown. */
  rests?: AutoMovieModelMaterial;

  /** The support's material; concrete when absent. */
  ground?: AutoMovieModelMaterial;

  /**
   * Measured normal restitution; unknown when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  restitution?: number;

  /** Air drag in flight; none when absent. */
  drag?: IAutoMovieBodyDrag;

  /** How it ends a flight against what it strikes. */
  outcome?: IAutoMovieBodyContact;
}
