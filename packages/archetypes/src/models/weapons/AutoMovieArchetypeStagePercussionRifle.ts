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

import type { IPercussionLockSizes } from "../../internal/firearm-geometry/IPercussionLockSizes";
import { PERCUSSION_LOCK_SIZES } from "../../internal/firearm-geometry/PERCUSSION_LOCK_SIZES";
import type { IStagePeriodGunBuild } from "../../internal/stage-prop-geometry/IStagePeriodGunBuild";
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

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for an inert stage percussion rifle prop. */
  export interface IPartParams {
    /** Overall length along Z in metres; defaults to `1.42`. */
    readonly length?: PartMeasure;

    /** Measured mass in kilograms; defaults to `4.3`. */
    readonly kg?: PartMeasure;

    /** Whether a detachable percussion cap sits on the nipple; defaults to `false`. */
    readonly cap?: boolean;

    /** Hammer cocking travel in degrees; defaults to `60`. */
    readonly cockTravel?: PartMeasure;

    /** Optional assembly total mass budget in kilograms. */
    readonly totalKg?: number;
  }

  /** Declare a pure reusable stage percussion rifle with `cock`, `trigger`, `ramrod` and optional `cap`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const length: PartMeasure = params.length ?? 1.42;
    const halfLen: PartMeasure = scaled(0.5, length);

    const stock: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.048, height: 0.13, depth: length },
      material: "wood",
      weight: { type: "measured", kg: params.kg ?? 4.3 },
      ports: {
        base: partPort([0, -0.065, 0], "base"),
        triggerPivot: partPort([0, -0.04, scaled(-0.2, length)], "support", PART_FRAMES.Y_TO_POS_X),
        hammerPivot: partPort([-0.025, 0.02, scaled(-0.14, length)], "support", PART_FRAMES.Y_TO_NEG_X),
        ramrodPipe: partPort([0, -0.02, 0], "support", PART_FRAMES.Y_TO_POS_Z),
        nippleSeat: partPort([-0.028, 0.045, scaled(-0.1, length)], "support"),
      },
      sites: {
        grip: { frame: partFrame([0, -0.03, scaled(-0.26, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.036, depth: 0.09 } },
        foreEnd: { frame: partFrame([0, -0.04, scaled(0.18, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "rectangle", width: 0.04, depth: 0.25 } },
        butt: { frame: partFrame([0, 0, scaled(-0.5, length)], PART_FRAMES.Y_TO_NEG_Z), surface: { type: "rectangle", width: 0.045, depth: 0.12 } },
        mouth: { frame: partFrame([0, 0.04, halfLen], PART_FRAMES.Y_TO_POS_Z), surface: { type: "round", radius: 0.008 } },
        nipple: { frame: partFrame([-0.028, 0.045, scaled(-0.1, length)]), surface: { type: "point" } },
        slingFront: { frame: partFrame([0, -0.065, scaled(0.32, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "point" } },
        slingRear: { frame: partFrame([0, -0.065, scaled(-0.4, length)], PART_FRAMES.Y_TO_NEG_Y), surface: { type: "point" } },
      },
    });

    const hammerLeaf: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.01, height: 0.05, depth: 0.035 },
      material: "steel",
      weight: { type: "allocated", share: 0.1 },
      ports: { pivot: partPort([0, -0.025, 0], "base", PART_FRAMES.Y_TO_NEG_X) },
      sites: { hammer: { frame: partFrame([0, 0.025, -0.015]), surface: { type: "point" } } },
    });

    const triggerLeaf: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: 0.008, height: 0.026, depth: 0.01 },
      material: "steel",
      weight: { type: "allocated", share: 0.05 },
      ports: { pivot: partPort([0, 0.013, 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });

    const ramrodLeaf: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "tube", stations: [{ y: 0, outer: 0.004, inner: 0 }, { y: scaled(0.65, length), outer: 0.004, inner: 0 }] },
      material: "steel",
      weight: { type: "allocated", share: 0.1 },
      ports: { pipe: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_Z) },
    });

    const parts: Record<string, IAutoMoviePartLeaf> = {
      stock,
      hammer: hammerLeaf,
      trigger: triggerLeaf,
      ramrod: ramrodLeaf,
    };
    const joins: Record<string, ReturnType<typeof Part.hinge> | ReturnType<typeof Part.slide> | ReturnType<typeof Part.fixed>> = {
      cock: Part.hinge(Part.ref("stock", "hammerPivot"), Part.ref("hammer", "pivot"), [0, params.cockTravel ?? 60]),
      trigger: Part.hinge(Part.ref("stock", "triggerPivot"), Part.ref("trigger", "pivot"), [0, 22]),
      ramrod: Part.slide(Part.ref("stock", "ramrodPipe"), Part.ref("ramrod", "pipe"), [0, scaled(0.6, length)]),
    };

    if (params.cap) {
      parts["cap"] = declareSolidPart({
        shape: { type: "tube", stations: [{ y: 0, outer: 0.003, inner: 0.002 }, { y: 0.006, outer: 0.003, inner: 0.002 }] },
        material: "brass",
        weight: { type: "drawing" },
        ports: { seat: partPort([0, 0, 0], "base") },
      });
      joins["capJoin"] = Part.fixed(Part.ref("stock", "nippleSeat"), Part.ref("cap", "seat"));
    }

    return declareArticulatedPart({
      base: "stock",
      parts,
      joins,
      ports: { base: Part.ref("stock", "base") },
      controls: {
        cock: { joint: "cock" },
        trigger: { joint: "trigger" },
        ramrod: { joint: "ramrod" },
      },
      sites: {
        grip: Part.ref("stock", "grip"),
        foreEnd: Part.ref("stock", "foreEnd"),
        butt: Part.ref("stock", "butt"),
        mouth: Part.ref("stock", "mouth"),
        nipple: Part.ref("stock", "nipple"),
        slingFront: Part.ref("stock", "slingFront"),
        slingRear: Part.ref("stock", "slingRear"),
        hammer: Part.ref("hammer", "hammer"),
      },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }
}
