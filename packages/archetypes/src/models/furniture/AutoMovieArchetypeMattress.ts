import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IBedInputs } from "../../internal/bed-geometry/IBedInputs";
import { createMattressArchetype } from "../../internal/bed-geometry/createMattressArchetype";
import { declareMattressPart } from "../../internal/part-templates/furniture/declareMattressPart";

/** Constructs a loose mattress with a UK catalogue footprint. */
export namespace AutoMovieArchetypeMattress {
  /**
   * Build a mattress resting directly on the floor.
   *
   * @param params Optional catalogue `size`, scene ID, thickness and mass. The
   *   ID defaults to `bed`.
   * @param seed Numeric seed for an omitted catalogue size and band values.
   *   Without it an omitted size or value is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeMattress.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMattress.Affordance,
    IBedInputs.Dimension
  > {
    return createMattressArchetype(params, seed);
  }

  /**
   * Catalogue width and length and drawn thickness in metres, plus mass in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";

  /**
   * The affordance ids. The mattress lies on the floor with its head toward
   * `-Z`:
   *
   * - `top`: its top, `thickness` above the floor, an unrotated surface frame
   *   at its centre, `width` along `X` by `length` along `Z`, where a sleeper
   *   lies.
   * - `leftSide`, `rightSide`: its long edges on `+X` and `-X`, seats facing
   *   outward where a person sits on the edge. Each frame sits at the edge's
   *   middle with `+Y` up; the seat runs the `length` and reaches half the
   *   `width` in.
   *
   * - `frontLeftGrip`, `frontRightGrip`: with a stated `footLift`, where a flat hand
   *   lifts its foot edge from below, near the corners on `+X` and `-X`, `+Y` down and
   *   `+Z` in under it. They go along as the edge bends up.
   *
   * It is too thick for a hand to close round, and on a floor no finger gets under it.
   * Two people who carry it tip it up first by the edge at `leftSide` or `rightSide`.
   */
  export type Affordance = "leftSide" | "rightSide" | "top" | "frontLeftGrip" | "frontRightGrip";

  /**
   * Optional ID, thickness in metres, mass in kilograms, how it gives, and a UK
   * catalogue size or a specimen's own width and length.
   *
   * `footLift` is how far a hand can bend its foot edge up, metres: the channel `footLift`
   * does so from 0 to 1, while the rest lies. Absent, the mattress is stiff.
   */
  export type IParams = Pick<
    IBedInputs,
    | "location"
    | "id"
    | "detail"
    | "size"
    | "sizes"
    | "width"
    | "length"
    | "thickness"
    | "mass"
    | "squeeze"
  > & {
    readonly footLift?: number;

    /** Color of the ticking, as `#rrggbb`. */
    color?: string;
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { mass: 20, thickness: 0.2 } as const;

  /** What a mattress part is made to: a UK catalogue size and any size over it. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** The catalogue size, which gives the width and the length. Default `single`. */
    readonly size?: IBedInputs.Mattress;

    /**
     * How far a hand can lift the foot edge, metres. The control `footLift` then turns the
     * section at the foot up about its upper crease, in degrees from 0 to that height. Absent,
     * the mattress is stiff.
     */
    readonly footLift?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Its mass, kilograms. */
    readonly mass?: number;

    /** How deep an indenter sank into the mattress at each load; rigid when absent. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a mattress as a part whose ports and sites carry the names of {@link Affordance}.
   * Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMattressPart(params);
  }
}
