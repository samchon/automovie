import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SEESAW_BANDS } from "../../internal/mounted-fixtures/SEESAW_BANDS";
import { SEESAW_UNITS } from "../../internal/mounted-fixtures/SEESAW_UNITS";
import { beamSeesawArchetype } from "../../internal/mounted-fixtures/beamSeesawArchetype";
import { createSeesawArchetype } from "../../internal/mounted-fixtures/createSeesawArchetype";

/** Constructs the seesaw archetype from its recipe. */
export namespace AutoMovieArchetypeSeesaw {
  /**
   * A playground seesaw: a pivot post with a beam along `z` balanced on it, a
   * seat at each end and a handle inboard of each seat.
   *
   * The pivot axis runs along `x` at `y = pivot`, `z = 0`, above the ground at
   * `y = 0`. This model draws the fixed post. The beam with its seats and
   * handles is a separate rigid model, `AutoMovieArchetypeSeesaw.beam`, whose
   * origin is the pivot, so a rotation of its frame about the pivot axis rocks
   * it.
   *
   * @param params Fixed dimensions.
   * @param seed The seed for any unfixed dimension.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeSeesaw.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeSeesaw.Affordance,
    AutoMovieArchetypeSeesaw.Dimension
  > {
    return createSeesawArchetype(params, seed);
  }

  /* The seesaw's dimensions and its rocking beam. */
  /**
   * The post's affordance id `ground`: the ground under the beam, an unrotated
   * surface frame at the origin with `+Y` up, 1 m along `X` and the beam's
   * `length` along `Z`, where riders stand, push off and land.
   */
  export type Affordance = "ground";

  /** Pivot height and beam length in metres, and post mass in kilograms. */
  export type Dimension = "pivot" | "length" | "mass";

  /**
   * The beam's affordance ids, in the beam's own frame, whose origin is the
   * pivot. Each rider sits facing the pivot:
   *
   * - `frontSeat`, `rearSeat`: the seats near the `+Z` and `-Z` ends, 8 cm above
   *   the beam's axis, each 0.3 m wide and 0.3 m deep. Each frame sits at the
   *   seat's inboard front edge, 0.3 m from its end, with `+Y` up and `+Z`
   *   pointing back toward the end.
   * - `frontLeftHandle`, `frontRightHandle`, `rearLeftHandle`, `rearRightHandle`:
   *   the two hands' places on each end's handle bar, 0.3 m inboard of the seat
   *   and 0.45 m above it, 0.12 m to either side of the beam, named for the
   *   rider's left and right. Each is a 0.1 m handle a hand grips in a power
   *   grip round its 30 mm, with `+X` across the beam and `+Y` pointing toward
   *   that end; any turn about it is the same grasp.
   */
  export type BeamAffordance =
    | "frontSeat"
    | "rearSeat"
    | "frontLeftHandle"
    | "frontRightHandle"
    | "rearLeftHandle"
    | "rearRightHandle";

  /** The beam's length in metres and mass in kilograms. */
  export type BeamDimension = "length" | "mass";

  /** The dimensions the author fixes inside their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The scene's model identifier, `seesaw` when omitted. */
    id?: string;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = SEESAW_UNITS;

  /** The dimensions' bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> =
    SEESAW_BANDS;

  /**
   * The beam with its seats and handles as one rigid model whose origin is the
   * pivot: the front seat at `+z`, the rear seat at `-z`, each rider facing the
   * pivot with a handle inboard of the seat.
   *
   * @param seesaw The seesaw whose beam this is.
   * @returns The beam model.
   */
  export function beam(
    seesaw: Pick<AutoMovieArchetype<Affordance, Dimension>, "dimensions">,
  ): AutoMovieArchetype<BeamAffordance, BeamDimension> {
    return beamSeesawArchetype(seesaw);
  }
}
