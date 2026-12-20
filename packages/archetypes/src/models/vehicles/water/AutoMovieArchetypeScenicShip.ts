import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SCENIC_SHIP_KINDS } from "../../../internal/watercraft-geometry/SCENIC_SHIP_KINDS";
import { createScenicShipArchetype } from "../../../internal/watercraft-geometry/createScenicShipArchetype";

/** Public operations for Auto Movie Archetype Scenic Ship. */
export namespace AutoMovieArchetypeScenicShip {
  /**
   * A rigid, fictional ship for people on deck. The root sits at the
   * still-water line, with the bow toward +Z and +Y up. The boarding side and
   * its passage are along +X. The deck and boarding frames lie on the deck top.
   * Boarding faces inward along the frame's +Z. Each oared bench's seat frame
   * points its +Z axis toward the ship's aft (−Z), as a rower sits. Each kind
   * has an unobstructed aft work area and helm standing position.
   *
   * Hull solids, fixed oars and sails, and a wheelhouse with an open
   * aft entry model film silhouettes. The model has no interior below deck or
   * propulsion simulation.
   *
   * @param params Source location, profile, scene id and required positive
   *   hull dimensions and mass.
   * @param seed Optional seed forwarded to the model draw.
   * @returns The scenic ship model declaration.
   */
  export function create(
    params: AutoMovieArchetypeScenicShip.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicShip.Affordance,
    AutoMovieArchetypeScenicShip.Dimension
  > {
    return createScenicShipArchetype(params, seed);
  }

  /**
   * The ship's profile:
   *
   * - `oared`: an oared ship with exposed rowing benches.
   * - `squareSail`: a square-rigged ship's deck.
   * - `wheelhouse`: a powered workboat with a wheelhouse forward.
   */
  export type Kind = "oared" | "squareSail" | "wheelhouse";

  /** Kind choices in historical sequence. */
  export const KINDS: readonly Kind[] = SCENIC_SHIP_KINDS;

  /**
   * Hull length, maximum beam, draft below still water and deck freeboard in
   * metres, and provisional total mass in kilograms.
   */
  export type Dimension = "length" | "beam" | "draft" | "freeboard" | "mass";

  /**
   * The affordance ids. The bow points along `+Z`, port is `+X`, and each deck
   * surface lies at the `freeboard` height with `+Y` up:
   *
   * - `deck`: the 1 m walkway along the port side, two thirds of the hull's
   *   `length` long, where crew walk fore and aft.
   * - `boarding`: the entry through the port rail at the walkway's middle, a
   *   surface 1.33 m along the hull and 1 m across, crossed inward to board.
   * - `aftDeck`: the clear work area on the centreline aft of the middle, 38% of
   *   the `beam` wide and 7% of the `length` long.
   * - `helm`: the helmsman's standing area on the centreline, 0.85 m wide and
   *   0.75 m long, near the stern or, on the wheelhouse profile, forward.
   * - `rower-port-0` to `rower-port-3`, `rower-starboard-0` to
   *   `rower-starboard-3`: on the oared profile only, the rowing benches inside
   *   the walkways from aft to fore, each a seat 0.43 m above the deck, 0.7 m
   *   wide and 0.34 m deep, facing aft.
   */
  export type Affordance =
    | "deck"
    | "boarding"
    | "aftDeck"
    | "helm"
    | `rower-${"port" | "starboard"}-${0 | 1 | 2 | 3}`;

  /**
   * The film scene's ship choice, source location and required positive hull
   * dimensions and mass.
   */
  export interface IParams extends Record<Dimension, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Selects the hull and scenery silhouette. */
    kind: Kind;

    /** The model's scene id. */
    id?: string;
  }
}
