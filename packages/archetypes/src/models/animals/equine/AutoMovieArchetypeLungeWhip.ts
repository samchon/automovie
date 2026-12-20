import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { declareLungeWhip } from "../../../internal/equine-equipment/declareLungeWhip";

/** The whip a handler points at a lunged equid's quarters. */
export namespace AutoMovieArchetypeLungeWhip {
  /**
   * A lunge whip: a handle from the butt at the origin and a long stock up
   * `+Y`.
   *
   * `grip` is the handle's middle on its surface, its line along the shaft,
   * where the whip hand closes. The lash and popper hang from a real whip's
   * tip; they are not laid, so the whip shows its shaft only.
   *
   * @param params The model's id.
   * @returns The shaft and grip declaration.
   */
  export function create(
    params: AutoMovieArchetypeLungeWhip.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLungeWhip.Affordance,
    never
  > {
    return declareLungeWhip(params);
  }

  /** The contacts: `grip`, the handle a hand closes on. */
  export type Affordance = "grip";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    readonly location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `lungeWhip` when absent. */
    id?: string;
  }
}
