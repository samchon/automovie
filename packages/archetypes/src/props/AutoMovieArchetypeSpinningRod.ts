import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

import { SPINNING_ROD_CRANK_SOURCE } from "../internal/hand-tool-geometry/SPINNING_ROD_CRANK_SOURCE";
import { SPINNING_ROD_RETRIEVE_SOURCE } from "../internal/hand-tool-geometry/SPINNING_ROD_RETRIEVE_SOURCE";
import { SPINNING_ROD_ROD_SOURCE } from "../internal/hand-tool-geometry/SPINNING_ROD_ROD_SOURCE";
import { createSpinningRodArchetype } from "../internal/handheld-accessories/createSpinningRodArchetype";

/** Constructs the spinning rod archetype from its recipe. */
export namespace AutoMovieArchetypeSpinningRod {
  /**
   * A spinning rod with its reel: the rod standing on its butt along `+Y`, the
   * reel hanging under it toward `-Z` just above the grip, its handle on the
   * left (`-X`) turning about the reel's axis across the rod.
   *
   * - `grip`: the rod's grip the rod hand takes.
   * - `tip`: the rod's end the line runs from.
   * - `crank`: the reel's handle articulation, turning in degrees about its
   *   frame's `+Y`, the axis across the rod; the arm and the knob turn with
   *   it.
   * - `handle`: the knob the other hand turns, riding `crank`.
   *
   * @param params Any dimension the author fixes inside its band, and an
   *   optional scene id.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, the middle of each band.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSpinningRod.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSpinningRod.Affordance,
    AutoMovieArchetypeSpinningRod.Dimension
  > {
    return createSpinningRodArchetype(params, seed);
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y` with the reel
   * under it toward `-Z`:
   *
   * - `grip`: the rod's lowest 0.12 m from the butt, a handle the rod hand holds
   *   in a power grip round its 25 mm. Its frame sits on the axis at the grip's
   *   middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about it is
   *   the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, where the line leaves.
   * - `crank`: the reel's handle articulation at its hub on the reel's `-X` side,
   *   turning without limit about its `+Y` axis along `+Z`, in degrees; the arm
   *   and the knob turn with it.
   * - `handle`: the knob at the arm's end, `crank` below the hub at rest, a 25 mm
   *   handle the other hand turns in a precision grip round its 16 mm, with
   *   `+X` along `X` and `+Y` toward `-Z`. It rides `crank`.
   */
  export type Affordance = "grip" | "tip" | "crank" | "handle";

  /** The dimensions the author may fix inside their bands. */
  export type Dimension = "length" | "mass" | "retrieve" | "crank";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    mass: "kg",
    retrieve: "m",
    crank: "m",
  };

  /** The dimensions fixed by the author, and an optional scene id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the family name. */
    id?: string;
  }

  /** The sourced bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      1.5,
      2.4,
      SPINNING_ROD_ROD_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.3,
      0.5,
      SPINNING_ROD_ROD_SOURCE,
    ),
    retrieve: AutoMovieArchetypeBand.metres(
      0.6,
      0.95,
      SPINNING_ROD_RETRIEVE_SOURCE,
    ),
    crank: AutoMovieArchetypeBand.metres(
      0.045,
      0.055,
      SPINNING_ROD_CRANK_SOURCE,
    ),
  };
}
