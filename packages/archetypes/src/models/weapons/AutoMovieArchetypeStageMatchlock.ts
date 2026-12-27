import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

import type { IMatchlockSizes } from "../../internal/firearm-geometry/IMatchlockSizes";
import { MATCHLOCK_SIZES } from "../../internal/firearm-geometry/MATCHLOCK_SIZES";
import type { IStagePeriodGunBuild } from "../../internal/stage-prop-geometry/IStagePeriodGunBuild";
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
  export type Lock = "pan" | "serpentine" | "match" | "cock";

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

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for an inert stage matchlock prop. */
  export interface IPartParams {
    /** Overall length along Z in metres; defaults to `1.45`. */
    readonly length?: PartMeasure;

    /** Measured mass in kilograms; defaults to `4.2`. */
    readonly kg?: PartMeasure;

    /** Serpentine travel in degrees; defaults to `45`. */
    readonly cockTravel?: PartMeasure;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable stage matchlock assembly with `cock` serpentine hinge and `trigger`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const length: PartMeasure = params.length ?? 1.45;
    const halfLen: PartMeasure = scaled(0.5, length);

    const stock: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.048, height: 0.13, depth: length },
      material: "wood",
      weight: { type: "measured", kg: params.kg ?? 4.2 },
      ports: {
        base: partPort([0, -0.065, 0], "base"),
        triggerPivot: partPort([0, -0.04, scaled(-0.2, length)], "support", PART_FRAMES.Y_TO_POS_X),
        serpentinePivot: partPort([-0.025, 0.02, scaled(-0.14, length)], "support", PART_FRAMES.Y_TO_NEG_X),
      },
      sites: {
        grip: { frame: partFrame([0, -0.03, scaled(-0.26, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.036, depth: 0.09 } },
        foreEnd: { frame: partFrame([0, -0.04, scaled(0.18, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "rectangle", width: 0.04, depth: 0.25 } },
        butt: { frame: partFrame([0, 0, scaled(-0.5, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.045, depth: 0.12 } },
        mouth: { frame: partFrame([0, 0.04, halfLen], PART_FRAMES.Y_TO_POS_Z), surface: { type: "round", radius: 0.009 } },
        pan: { frame: partFrame([-0.03, 0.04, scaled(-0.1, length)]), surface: { type: "point" } },
        slingFront: { frame: partFrame([0, -0.065, scaled(0.32, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "point" } },
        slingRear: { frame: partFrame([0, -0.065, scaled(-0.4, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "point" } },
      },
    });

    const serpentine: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.01, height: 0.06, depth: 0.05 },
      material: "steel",
      weight: { type: "allocated", share: 0.1 },
      ports: { pivot: partPort([0, -0.03, 0], "base", PART_FRAMES.Y_TO_NEG_X) },
      sites: {
        serpentine: { frame: partFrame([0, 0.01, -0.015]), surface: { type: "point" } },
        match: { frame: partFrame([0, 0.03, 0.025]), surface: { type: "point" } },
      },
    });

    const triggerLeaf: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.008, height: 0.03, depth: 0.01 },
      material: "steel",
      weight: { type: "allocated", share: 0.05 },
      ports: { pivot: partPort([0, 0.015, 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });

    return declareArticulatedPart({
      base: "stock",
      parts: { stock, serpentine, trigger: triggerLeaf },
      joins: {
        cock: Part.hinge(Part.ref("stock", "serpentinePivot"), Part.ref("serpentine", "pivot"), [0, params.cockTravel ?? 45]),
        trigger: Part.hinge(Part.ref("stock", "triggerPivot"), Part.ref("trigger", "pivot"), [0, 22]),
      },
      ports: { base: Part.ref("stock", "base") },
      controls: {
        cock: { joint: "cock" },
        trigger: { joint: "trigger" },
      },
      sites: {
        grip: Part.ref("stock", "grip"),
        foreEnd: Part.ref("stock", "foreEnd"),
        butt: Part.ref("stock", "butt"),
        mouth: Part.ref("stock", "mouth"),
        pan: Part.ref("stock", "pan"),
        slingFront: Part.ref("stock", "slingFront"),
        slingRear: Part.ref("stock", "slingRear"),
        serpentine: Part.ref("serpentine", "serpentine"),
        match: Part.ref("serpentine", "match"),
      },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
