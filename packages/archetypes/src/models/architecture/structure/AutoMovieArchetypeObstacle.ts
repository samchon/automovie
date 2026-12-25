import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { TIE_SIZES } from "../../../internal/mounted-fixtures/TIE_SIZES";
import { createObstacleArchetype } from "../../../internal/mounted-fixtures/createObstacleArchetype";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { OBSTACLE_BANDS } from "../../../internal/outdoor-structures/OBSTACLE_BANDS";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeJerseyBarrier } from "./AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

/** Declares any obstacle by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeObstacle {
  /**
   * Read a saved obstacle recipe and call the corresponding fixed producer.
   *
   * @param params The saved kind and its recorded model, dimensions or
   *   identifier.
   * @param seed The seed used by the selected producer under the original draw
   *   key.
   * @returns The declaration of the selected obstacle.

   */
  export function create(
    params: AutoMovieArchetypeObstacle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeObstacle.Affordance,
    AutoMovieArchetypeObstacle.Dimension
  > {
    return createObstacleArchetype(params, seed);
  }

  /**
   * The kinds of obstacle, each built by its own producer:
   *
   * - `crosstie`: a timber railway crosstie, `AutoMovieArchetypeCrosstie`.
   * - `sandbag`: a laid sandbag, `AutoMovieArchetypeSandbag`.
   * - `jerseyBarrier`: a concrete Jersey barrier,
   *   `AutoMovieArchetypeJerseyBarrier`.
   * - `crowdBarrier`: a steel crowd barrier, `AutoMovieArchetypeCrowdBarrier`.
   * - `ropeAndPosts`: two stanchions and a rope,
   *   `AutoMovieArchetypeRopeStanchions`.
   */
  export type Kind =
    | "crosstie"
    | "sandbag"
    | "jerseyBarrier"
    | "crowdBarrier"
    | "ropeAndPosts";
  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    crosstie: true,
    sandbag: true,
    jerseyBarrier: true,
    crowdBarrier: true,
    ropeAndPosts: true,
  });
  /**
   * The affordance ids, by kind:
   *
   * - Crosstie, sandbag, jerseyBarrier: `top` (surface), `edge` (ledge, the top's
   *   front edge);
   * - Sandbag: also `leftEnd`, `rightEnd` (handles on its ends' tops, at `+X` and
   *   `-X`);
   * - CrowdBarrier: `rail` (bar, the top rail);
   * - RopeAndPosts: `rope` (bar), `leftPost`, `rightPost` (bars, the posts at
   *   `+X` and `-X`, each along `+Y`).
   */
  export type Affordance =
    | "top"
    | "edge"
    | "leftEnd"
    | "rightEnd"
    | "rail"
    | "rope"
    | "leftPost"
    | "rightPost";
  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: along `X`; for the stanchions, the rope's.
   * - `height`: the top above the ground; for the stanchions, a post's.
   * - `width`: along `Z`, a crosstie's face or a sandbag's laid width; a concrete
   *   barrier's base.
   * - `top`, `curb`, `lowerFace`, `lowerAngle`: a concrete barrier's top width, its
   *   vertical curb, and the height of its lower sloped face with its angle from
   *   the ground, degrees. `lowerRun` is how far that face leans in by then, which
   *   follows from the two.
   * - `tube`, `spacing`: a crowd barrier's tube and its pickets' spacing.
   * - `edge`: what a sandbag's long edges are cut back by.
   * - `post`, `base`, `ropeDiameter`, `sag`: a stanchion's post and base
   *   diameters, the rope's diameter and how far its middle hangs down.
   * - `mass`: kilograms; `massPerMetre`: a concrete barrier's, kilograms per
   *   metre of length.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "top"
    | "curb"
    | "lowerFace"
    | "lowerAngle"
    | "lowerRun"
    | "foot"
    | "bottomRail"
    | "picket"
    | "plate"
    | "tube"
    | "spacing"
    | "post"
    | "base"
    | "ropeDiameter"
    | "edge"
    | "sag"
    | "mass"
    | "massPerMetre";
  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = fixtureDrawObstacle;
  /**
   * A crosstie's sections read, depth by face in inches: FOR-108's most common
   * 7 x 9 and its 6 x 8 and 7 x 8.
   */
  export type Section = keyof typeof TIE_SIZES.section;
  /**
   * A crosstie's lengths read: FOR-108's most common 8 ft 6 in, its standard 8
   * ft and its 9 ft.
   */
  export type TieLength = keyof typeof TIE_SIZES.length;
  /** The saved obstacle kind and optional authored dimensions. */
  export type IParams = ICrosstieParams | IOtherObstacleParams;
  /**
   * A crosstie of a read section and length, or of its author's: `height` and
   * `width` in place of a section, `length` in place of a read length.
   */
  export interface ICrosstieParams extends ISharedParams {
    /** Which obstacle. */
    kind: "crosstie";
    /** A crosstie's section, depth by face; drawn from the seed when neither it nor a `height` or `width` is stated. */
    section?: Section;
    /** A crosstie's length; drawn from the seed when neither it nor a `length` is stated. */
    tieLength?: TieLength;
  }
  /** Any other obstacle, which reads no tie section or length. */
  export interface IOtherObstacleParams extends ISharedParams {
    /** Which obstacle. */
    kind: Exclude<Kind, "crosstie">;
    /** Only a crosstie reads a section. */
    section?: never;
    /** Only a crosstie reads a length. */
    tieLength?: never;
  }
  /**
   * The published angle of a concrete barrier's lower face from the ground,
   * degrees, as FHWA-RD-89-036 Figure 1 gives it.
   */
  export const LOWER_FACE: number = AutoMovieArchetypeJerseyBarrier.LOWER_FACE;
  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = OBSTACLE_BANDS;
  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    crosstie: AutoMovieArchetypeCrosstie.create,
    sandbag: AutoMovieArchetypeSandbag.create,
    jerseyBarrier: AutoMovieArchetypeJerseyBarrier.create,
    crowdBarrier: AutoMovieArchetypeCrowdBarrier.create,
    ropeAndPosts: AutoMovieArchetypeRopeStanchions.create,
  } as const;
  /**
   * The parameters every obstacle shares: its id and its own size for any of its
   * dimensions, in that dimension's unit, inside its published range or not. Each
   * dimension left out is drawn from the seed.
   */
  interface ISharedParams
    extends Partial<Record<Exclude<Dimension, "lowerRun">, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `obstacle` when absent. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
