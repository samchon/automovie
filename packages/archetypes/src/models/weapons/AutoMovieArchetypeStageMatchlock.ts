import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IMatchlockSizes } from "../../internal/firearm-geometry/IMatchlockSizes";
import { MATCHLOCK_SIZES } from "../../internal/firearm-geometry/MATCHLOCK_SIZES";
import { declareMatchlockPart } from "../../internal/firearm-parts/declareMatchlockPart";
import type { IStagePeriodGunBuild } from "../../internal/stage-prop-geometry/IStagePeriodGunBuild";
import type { IStagePeriodGunPartParams } from "../../internal/stage-prop-geometry/IStagePeriodGunPartParams";
import type { IStagePeriodGunSizes } from "../../internal/stage-prop-geometry/IStagePeriodGunSizes";
import { STAGE_MATCHLOCK_COLORS } from "../../internal/stage-prop-geometry/STAGE_MATCHLOCK_COLORS";
import { STAGE_MATCHLOCK_PROFILE } from "../../internal/stage-prop-geometry/STAGE_MATCHLOCK_PROFILE";
import type { StagePeriodGunConstructionContact }from "../../internal/stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionDimension";
import { createStageMatchlockArchetype } from "../../internal/stage-prop-geometry/createStageMatchlockArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a gun whose serpentine lowers a glowing match. */
export namespace AutoMovieArchetypeStageMatchlock {
  /**
   * An inert matchlock silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * serpentine, the S-shaped arm that lowers the glowing match into the pan, on
   * the right of the breech. The `serpentine` is the thumb's place on the arm
   * and the `match` the cord's burning end over the `pan`. The trigger pulls and
   * the serpentine turns back from the pan with the match and its cord. The
   * barrel is bored down to its breech plug; the prop holds no charge.
   *
   * @param params Another gun's sizes, build or lock; a recorded gun's when
   *   absent.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageMatchlock.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageMatchlock.Affordance,
    AutoMovieArchetypeStageMatchlock.Dimension
  > {
    return createStageMatchlockArchetype(params);
  }

  /**
   * The lock's contacts: the pan, the serpentine's thumb place, the match's
   * burning end and the hinge that turns both.
   */
  export type Lock = "pan" | "serpentine" | "match" | "cock" | "jaw";

  /**
   * The affordance ids. The gun lies along `+Z` from its butt plate at the
   * origin to its muzzle:
   *
   * - `grip`: the stock's wrist behind the breech, a 9 cm handle the trigger hand
   *   holds in a power grip round its 36 mm, with `+X` up and `+Y` toward `-Z`;
   *   the grasp exists at one turn only.
   * - `trigger`: the trigger's front face under the stock, its `+Y` ahead along
   *   `+Z`, where the finger lies and pulls back.
   * - `foreEnd`: the fore-stock under the barrel, whose free length the other hand
   *   holds from below in a power grip round its 40 mm, with `+X` along `+Z`;
   *   any turn about it is the same grasp.
   * - `butt`: the butt plate's face, a working surface whose `+Y` points back
   *   along `-Z`, set against the shoulder.
   * - `mouth`: the barrel's mouth at the gun's overall length, a socket whose
   *   `+Y` points out along `+Z`.
   * - `slingFront`, `slingRear`: the sling swivels under the fore-stock's front
   *   and the butt's toe, sockets whose `+Y` points down.
   * - `pan`, `serpentine`, `match`: the lock's pan, the serpentine's thumb place
   *   and the match's burning end (see `Lock`).
   * - `jaw`: attachment of the loose tail when the lock gives its cord matter.
   * - `cock`: the serpentine's hinge, its `+Y` along `-X`; 0 lowers the match to
   *   the pan and its travel draws it back.
   */
  export type Affordance = StagePeriodGunConstructionContact | Lock;

  /** The overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstructionDimension;

  /**
   * The parts that have a color of their own:
   *
   * - `stock`: the stock, the wrist and the fore-stock.
   * - `steel`: the barrel and the trigger.
   * - `lock`: the pan and the serpentine.
   * - `cord`: the match and its cord.
   */
  export type Colored =
    | "stock"
    | "steel"
    | "lock"
    | "cord";

  /** The authored colors of a matchlock whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_MATCHLOCK_COLORS;

  /** The sizes a record of one matchlock gives. */
  export type ISizes = IStagePeriodGunSizes;

  /** How a matchlock is built where no record says, an estimate. */
  export type IBuild = IStagePeriodGunBuild;

  /** The sizes of its lock, estimates. */
  export type ILock = IMatchlockSizes;

  /** The recorded gun's sizes, its mass estimated. */
  export const SIZES: Readonly<ISizes> = STAGE_MATCHLOCK_PROFILE.sizes;

  /** The build where the author gives none. */
  export const BUILD: Readonly<IBuild> = STAGE_MATCHLOCK_PROFILE.build;

  /** The lock's sizes where the author gives none. */
  export const LOCK: Readonly<ILock> = MATCHLOCK_SIZES;

  /** The gun's sizes, its build and its lock, each of them optional. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stageMatchlock` when absent. */
    id?: string;

    /** Another gun's sizes, whole; `SIZES` when absent. */
    sizes?: Readonly<ISizes>;

    /** Measures of the build that differ from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Sizes of the lock that differ from `LOCK`. */
    lock?: Readonly<Partial<ILock>>;
  }

  /** What differs from the recorded gun and from {@link BUILD} and {@link LOCK}. */
  export type IPartParams = IStagePeriodGunPartParams<ILock>;

  /**
   * Declare an inert matchlock along `+Z` from its butt plate, its barrel's line through the
   * origin.
   *
   * It carries every place of {@link Affordance}. The move `cock` draws the serpentine back from
   * the pan with the match and its cord, and it waits there until `trigger` lets it go.
   *
   * @param params What differs from the recorded gun.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMatchlockPart(params);
  }
}
