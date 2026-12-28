import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IPercussionLockSizes } from "../../internal/firearm-geometry/IPercussionLockSizes";
import { PERCUSSION_LOCK_SIZES } from "../../internal/firearm-geometry/PERCUSSION_LOCK_SIZES";
import { declarePercussionRiflePart } from "../../internal/firearm-parts/declarePercussionRiflePart";
import type { IStagePeriodGunBuild } from "../../internal/stage-prop-geometry/IStagePeriodGunBuild";
import type { IStagePeriodGunPartParams } from "../../internal/stage-prop-geometry/IStagePeriodGunPartParams";
import type { IStagePeriodGunSizes } from "../../internal/stage-prop-geometry/IStagePeriodGunSizes";
import { STAGE_PERCUSSION_RIFLE_COLORS } from "../../internal/stage-prop-geometry/STAGE_PERCUSSION_RIFLE_COLORS";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "../../internal/stage-prop-geometry/STAGE_PERCUSSION_RIFLE_PROFILE";
import type { StagePeriodGunConstructionContact }from "../../internal/stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../../internal/stage-prop-geometry/StagePeriodGunConstructionDimension";
import { createStagePercussionRifleArchetype } from "../../internal/stage-prop-geometry/createStagePercussionRifleArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a rifle whose hammer falls on a percussion cap. */
export namespace AutoMovieArchetypeStagePercussionRifle {
  /**
   * An inert percussion rifle silhouette for the screen.
   *
   * The gun lies along `+Z` from its butt plate to its muzzle. Its lock is a
   * side hammer on the right of the breech that falls on the `nipple`, the cone
   * a percussion cap sits on; the `hammer` is the thumb's place on its spur. The
   * trigger pulls, the hammer cocks and the ramrod under the barrel draws out
   * over the muzzle. The barrel is bored down to its breech plug; the prop holds
   * no charge.
   *
   * @param params Another rifle's sizes, build or lock, and a cap; the recorded
   *   rifle's without a cap when absent.
   * @returns The inert model and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStagePercussionRifle.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStagePercussionRifle.Affordance,
    AutoMovieArchetypeStagePercussionRifle.Dimension
  > {
    return createStagePercussionRifleArchetype(params);
  }

  /**
   * The lock's contacts: the nipple a cap sits on, the hammer's spur, the
   * hammer's hinge and the ramrod's slide.
   */
  export type Lock = "nipple" | "hammer" | "cock" | "ramrod";

  /**
   * The affordance ids. The rifle lies along `+Z` from its butt plate at the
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
   * - `mouth`: the barrel's mouth at the rifle's overall length, a socket whose
   *   `+Y` points out along `+Z`.
   * - `slingFront`, `slingRear`: the sling swivels under the fore-stock's front
   *   and the butt's toe, sockets whose `+Y` points down.
   * - `nipple`, `hammer`: the nipple a percussion cap sits on and the hammer's
   *   spur (see `Lock`).
   * - `cock`: the hammer's hinge, its `+Y` along `-X`; 0 rests the nose on the
   *   nipple and its travel is full cock.
   * - `ramrod`: the rod's slide along `+Z`; 0 lies under the barrel and its travel
   *   draws the tail out of the pipe.
   */
  export type Affordance = StagePeriodGunConstructionContact | Lock;

  /** The overall and barrel lengths and the mass. */
  export type Dimension = StagePeriodGunConstructionDimension;

  /**
   * The parts that have a color of their own:
   *
   * - `stock`: the stock, the wrist and the fore-stock.
   * - `steel`: the barrel and the trigger.
   * - `lock`: the hammer, the nipple, the ramrod and its pipe.
   * - `cap`: a cap on the nipple.
   */
  export type Colored =
    | "stock"
    | "steel"
    | "lock"
    | "cap";

  /** The authored colors of a rifle whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_PERCUSSION_RIFLE_COLORS;

  /** The sizes a record of one rifle gives. */
  export type ISizes = IStagePeriodGunSizes;

  /** How a rifle is built where no record says, an estimate. */
  export type IBuild = IStagePeriodGunBuild;

  /** The sizes of its lock and its ramrod, estimates. */
  export type ILock = IPercussionLockSizes;

  /** The recorded rifle's sizes, its stock's depth and width estimated. */
  export const SIZES: Readonly<ISizes> = STAGE_PERCUSSION_RIFLE_PROFILE.sizes;

  /** The build where the author gives none, its bore the recorded calibre. */
  export const BUILD: Readonly<IBuild> = STAGE_PERCUSSION_RIFLE_PROFILE.build;

  /** The lock's sizes where the author gives none. */
  export const LOCK: Readonly<ILock> = PERCUSSION_LOCK_SIZES;

  /** The rifle's sizes, its build, its lock and its cap, each of them optional. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `stagePercussionRifle` when absent. */
    id?: string;

    /** Another rifle's sizes, whole; `SIZES` when absent. */
    sizes?: Readonly<ISizes>;

    /** Measures of the build that differ from `BUILD`. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Sizes of the lock that differ from `LOCK`. */
    lock?: Readonly<Partial<ILock>>;

    /** Whether a cap sits on the nipple; `false` when absent. */
    cap?: boolean;
  }

  /** What differs from the recorded rifle and from {@link BUILD} and {@link LOCK}. */
  export interface IPartParams extends IStagePeriodGunPartParams<ILock> {
    /** Whether a cap sits on the nipple; `false` when absent. */
    readonly cap?: boolean;
  }

  /**
   * Declare an inert percussion rifle along `+Z` from its butt plate, its barrel's line through
   * the origin.
   *
   * It carries every place of {@link Affordance}. The move `cock` draws the hammer back from the
   * nipple, where it waits until `trigger` lets it go, and `ramrod` draws the rod out over the
   * muzzle.
   *
   * @param params What differs from the recorded rifle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePercussionRiflePart(params);
  }
}
