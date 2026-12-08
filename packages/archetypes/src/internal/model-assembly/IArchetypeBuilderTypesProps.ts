import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";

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
   * Physical reference material, separate from optical colours. Every
   * producer declares it; build also refuses missing or unknown names
   * received from an untyped caller rather than inferring them.
   */
  material: AutoMovieArchetypeMaterial.Kind;

  /**
   * The class the model sounds as when struck. A homogeneous material
   * already gives it (AutoMovieArchetypeMaterial.ACOUSTIC); a `composite`
   * producer declares the class of what a contact strikes, its heaviest or
   * outermost rigid member, since no single material speaks for the whole.
   */
  acoustic?: AutoMovieAcousticMaterial;
}
