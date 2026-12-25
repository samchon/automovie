import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { STAGE_FENCING_PROP_KINDS } from "../../../internal/stage-prop-geometry/STAGE_FENCING_PROP_KINDS";
import { STAGE_FENCING_PROP_SABRE_EDGE } from "../../../internal/stage-prop-geometry/STAGE_FENCING_PROP_SABRE_EDGE";
import type { StageBladeConstructionSpan } from "../../../internal/stage-prop-geometry/StageBladeConstructionSpan";
import { createStageBladePropArchetype } from "../../../internal/stage-prop-geometry/createStageBladePropArchetype";
import { type AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";

/** Declares a padded foil, épée or sabre. */
export namespace AutoMovieArchetypeStageFencingProp {
  /**
   * A padded foil, épée or sabre.
   *
   * A bell guard hangs round the fingers on the one-hand grip, and a sabre adds
   * a knuckle bow. The selected profile determines guard, blade and colour, and
   * any size may be the author's. Every profile
   * declares its point; the sabre, which also touches with its blade, declares
   * the edge of its whole blade above the guard.
   *
   * @param params Scene identity, size in metres and complete mass in kilograms.
   * @returns The padded prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageFencingProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageFencingProp.Affordance,
    AutoMovieArchetypeStageFencingProp.Dimension
  > {
    return createStageBladePropArchetype(params, seed);
  }

  /** The sizes of `AutoMovieArchetypeStageBladeProp.Dimension`. */
  export type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;

  /**
   * The affordance ids. The weapon stands along `+Y` from the handle's end at
   * the origin:
   *
   * - `grip`: the handle from its end, a handle one hand holds in a power grip,
   *   framed at its middle with `+X` up the weapon and `+Y` toward `-Z`; any
   *   turn about it is the same grasp.
   * - `tip`: the blade's tip at the weapon's `length`, a working surface whose
   *   `+Y` runs out along the blade, where a touch lands.
   * - `edge`: a sabre's striking edge on the `+Z` side over `SABRE_EDGE`, or from
   *   the author's `edgeStart`, the
   *   blade above the guard, a ledge whose `+Y` faces out along `+Z`. Only the
   *   sabre builds it.
   */
  export type Affordance = "grip" | "tip" | "edge";

  /**
   * The sabre's striking part, as shares of its length from the handle's end:
   * its whole blade above the guard, which a sabre touch may land with (FIE
   * Technical Rules, the sabre's valid hit), taken from the guard's end at
   * 0.2.
   */
  export const SABRE_EDGE: StageBladeConstructionSpan =
    STAGE_FENCING_PROP_SABRE_EDGE;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_FENCING_PROP_KINDS;

  /** The selected profile within this form. */
  export type Kind = "foil" | "epee" | "sabre";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Omit<
    AutoMovieArchetypeStageBladeProp.IParams,
    "kind"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
