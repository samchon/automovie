import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { declareHalter } from "../../../internal/equine-equipment/declareHalter";

/** A halter fitted to one equid's head. */
export namespace AutoMovieArchetypeHalter {
  /**
   * A halter: a crown loop behind the poll, a noseband loop round the nose and
   * a cheek strap down each side between them.
   *
   * The halter stands in its head's own frame, the frame its `seat` names: the
   * origin at the poll, `+Y` along the head from the poll to the nose, `+X` to
   * the animal's left. Each loop is four flat straps round a square that just
   * clears the head's radius. A halter is sized to its horse: Schockemöhle's
   * Fremont lists an 11.5 in noseband and 27 in crown for a full horse, a cob's
   * smaller. `grip` is the crown's top, where a hand carries the halter. Strap
   * width and thickness, the noseband's place and the mass are authored.
   *
   * @param head The head it is fitted to: the head capsule's length from poll
   *   to nose and its radius, metres, with the optional model id.
   * @param params Source location and optional model id.
   * @returns The head-sized halter declaration.
   */
  export function create(
    head: AutoMovieArchetypeHalter.IHead,
    params: AutoMovieArchetypeHalter.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHalter.Affordance,
    AutoMovieArchetypeHalter.Dimension
  > {
    return declareHalter(head, params);
  }

  /**
   * The contacts: `grip`, the crown's top a hand carries it by; `seat`, the
   * halter's own head frame, laid on the horse's `headgear`.
   */
  export type Affordance = "grip" | "seat";

  /** The measures a halter is fitted to, metres. */
  export type Dimension = keyof IHead;

  /** The head a halter is fitted to. */
  export interface IHead {
    /** The head capsule's length from poll to nose, metres. */
    length: number;

    /** The head capsule's radius, metres. */
    radius: number;
  }

  /** The model's scene id. */
  export interface IParams {
    readonly location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `halter` when absent. */
    id?: string;
  }
}
