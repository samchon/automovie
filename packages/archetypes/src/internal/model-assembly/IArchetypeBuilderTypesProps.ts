import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/*
 * The builder's producer identity and primitive-part options.
 */
/**
 * A model's identity and its producer's draws.
 */
export interface IArchetypeBuilderTypesProps<Dimension extends string> {
  /**
   * The model's id; the producer's name when absent.
   */
  id?: string;

  /**
   * The model's readable name.
   */
  name: string;

  /**
   * The producer's draws, whose values the archetype records as its
   * dimensions and whose provenance it keeps.
   */
  draw: AutoMovieArchetypeDrawSession<Dimension>;

  /**
   * Physical reference material, separate from optical colours.
   */
  material: AutoMovieModelMaterial;

  /**
   * The class the model sounds as when struck. A homogeneous material
   * already gives it (`AutoMovieCoreModelMaterial.ACOUSTIC`); a `composite`
   * producer declares the class of what a contact strikes, its heaviest or
   * outermost rigid member, since no single material speaks for the whole.
   */
  acoustic?: AutoMovieAcousticMaterial;
}
