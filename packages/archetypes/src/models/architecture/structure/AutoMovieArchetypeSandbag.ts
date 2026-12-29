import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSandbagPart } from "../../../internal/architecture-parts/declareSandbagPart";
import type { ObstacleDimension } from "../../../internal/mounted-fixtures/ObstacleDimension";
import { createSandbagArchetype } from "../../../internal/mounted-fixtures/createSandbagArchetype";
import { fixtureDrawObstacle } from "../../../internal/mounted-fixtures/fixtureDrawObstacle";
import { OBSTACLE_BANDS } from "../../../internal/outdoor-structures/OBSTACLE_BANDS";

/** Declares a filled sandbag, laid on the ground. */
export namespace AutoMovieArchetypeSandbag {
  /**
   * A filled sandbag with a low crossing surface and a grasp at each end.
   *
   * The laid bag's section defines the crossing rise and depth; end grasps keep
   * their own centres. Its four long edges are cut back. With a `sag` the
   * channel `sandbagSag` lowers its middle by metres while two hands hold its
   * ends. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeSandbag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSandbag.Affordance,
    ObstacleDimension
  > {
    return createSandbagArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `top`: the laid bag's upper face at its centre, `height` above the ground,
   *   an unrotated surface frame with `+Y` up; it is the bag's `length` along
   *   `X` and its `width` less both cut edges along `Z`.
   * - `edge`: the top's front edge on `+Z`, the side the bag is approached from,
   *   a ledge the bag's `length` long with `+Y` up and `+X` along it.
   * - `leftEnd`, `rightEnd`: the top edges of the bag's ends on `+X` and `-X`,
   *   handles a hand on each end grips in a power grip to lift the bag. Each is
   *   the bag's `width` long, framed at the edge's middle with `+Y` up and `+X`
   *   along `+Z`; the grasp exists at one turn only.
   */
  export type Affordance = "edge" | "leftEnd" | "rightEnd" | "top";

  /**
   * The dimensions the author may state, metres unless stated:
   *
   * - `length`: along `X`; that of a published laid bag when absent.
   * - `height`, `width`: the laid bag's; those of one bag of a published stack
   *   when absent.
   * - `edge`: what each long edge is cut back by, both ways; 0.3 of the height
   *   when absent.
   * - `sag`: how far its middle sags at most between two hands at its ends; it
   *   stays straight when absent.
   * - `mass`: the filled bag's, kilograms; always stated.
   */
  export type Dimension =
    | "edge"
    | "height"
    | "length"
    | "mass"
    | "sag"
    | "width";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    fixtureDrawObstacle;

  /** The published figures of a laid sandbag. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = OBSTACLE_BANDS.sandbag;

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"bag", string>>>;
  }

  /** Reference filled mass in kilograms. */
  export const REFERENCE = { mass: 18 } as const;

  /** Parameters for declaring a filled sandbag as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<"bag", string>>>;
  }

  /**
   * Declare a filled laid sandbag as a reusable part exposing `top`, `edge`, `leftEnd` and `rightEnd`
   * sites. With `sag`, `sandbagSag` lowers the middle in metres while the end grasps stay fixed.
   * A rigid bag has a padded high-detail surface. Both detail levels use the deforming surface
   * when `sag` is given.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSandbagPart(params);
  }
}
