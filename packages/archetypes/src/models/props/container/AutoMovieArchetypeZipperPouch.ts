import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createZipperPouchArchetype } from "../../../internal/handheld-accessories/createZipperPouchArchetype";

/** Constructs the stationary zipper pouch from its recipe. */
export namespace AutoMovieArchetypeZipperPouch {
  /**
   * A stationary accessory pouch whose straight zipper opens a hollow interior.
   *
   * The origin is beneath the centre of the base and the tab travels along +X.
   * The built example uses the Kokka lined zipper pouch's 21 cm opening, 12 cm
   * height, 10 cm gusset and nominal 20 cm zipper
   * (https://kokka-fabric.com/en/wp-content/uploads/sites/2/2024/11/CS583_Zipper_Pouch_E.pdf).
   * The model sets its own inward stop allowances. Four short pairs of lips
   * swing clear independently, behind the moving tab. This approximates a
   * flexible pouch mouth with rigid pieces.
   *
   * @param params Source location and optional scene id.
   * @returns A closed pouch declaration with tab, brace, stops and lip articulation.
   */
  export function create(
    params: AutoMovieArchetypeZipperPouch.IParams,
  ): IAutoMovieModelDeclaration<string, never> {
    return createZipperPouchArchetype(params);
  }

  /** Authorable parameters for the zipper pouch producer. */
  export interface IParams {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** The model id, unique in a scene; `zipper-pouch` when absent. */
    id?: string;
  }
}
