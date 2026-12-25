import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";

/** What a place or a joint of a model bears and holds, declared or compiled. */
export interface IAutoMovieModelPlaceContact<Id extends string = string> {
  /** Stable id, unique within the model; action targets cite it by this. */
  id: Id;

  /**
   * What a relation with it holds when the relation does not state it, as
   * `IAutoMovieRigSite.holds`. Absent holds all six directions.
   */
  holds?: IAutoMovieDirections;

  /**
   * Id of the model part carrying this material site; its frame and dimensions
   * locate the site on that part throughout its motion. Absent for contacts
   * without a declared material owner.
   */
  materialPart?: string;

  /**
   * Id of the joint of this model that opens and closes a room, such as a lid's
   * hinge or a drawer's slider. Absent, nothing closes it.
   */
  gate?: string;

  /**
   * What keeps a load in a room: nothing but its own weight (`open`), the closed
   * `gate` (`lid-closed`), or a fitted tray or foam (`insert`). Absent, it is no
   * room that holds a load.
   */
  retention?: "open" | "lid-closed" | "insert";

  /**
   * Most weight it bears at its frame before it fails, newtons. Absent, it is
   * unknown and nothing is told of a heavier one.
   *
   * @exclusiveMinimum 0
   */
  load?: number;

  /**
   * How the place repeats as what touches it turns: `round` at any turn, `half`
   * after half a turn, `none` or absent at one turn only. It turns about `+X` where
   * it is a line or states an `aperture`, and about `+Y` elsewhere.
   */
  symmetry?: "round" | "half" | "none";
}
