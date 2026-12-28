import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareBenchPart } from "../../internal/gym-parts/declareBenchPart";
import { BENCH_BANDS } from "../../internal/load-models/BENCH_BANDS";
import { BENCH_UNITS } from "../../internal/load-models/BENCH_UNITS";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
import { createBenchArchetype } from "../../internal/load-models/createBenchArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A weight bench, flat or adjustable, to lie or sit on for a press. */
export namespace AutoMovieArchetypeBench {
  /**
   * A weight bench, lain on for a press or sat on.
   *
   * It stands on the floor, its length along `Z` and the sitter's front toward
   * `+Z`. A flat bench is one padded top on four legs, the middle of its
   * footprint at the origin. A bench with a `back` of its own has that pad and a seat pad
   * with the middle between them over the origin. At rest both lie level. The
   * joint `backAngle` raises the head end by up to `incline` or lowers it by up
   * to `decline`, and `seatAngle` raises the seat's front edge by up to `tilt`.
   * The sites on a pad go with it.
   *
   * Use `detail: "high"` for upholstered pads on boards, with a welt round their sides,
   * and a frame of rolled tube. A pad with a `squeeze` keeps its plain form.
   *
   * @param params The sizes of a flat bench or of an adjustable one.
   * @param seed Draws a flat bench's width and height within the powerlifting
   *   rule where the author states none.
   * @returns A bench declaration.
   */
  export function create(
    params: AutoMovieArchetypeBench.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBench.Affordance,
    AutoMovieArchetypeBench.Dimension
  > {
    const { detail, ...bench } = params;
    return dressModel(
      createBenchArchetype(bench, seed),
      detail,
      LOAD_DRESSES.bench,
    );
  }

  /**
   * The affordance ids:
   *
   * - `top`: the top, lain on along `Z`; the back pad of an adjustable bench.
   * - `seat`: the top's `+Z` end, sat on facing `+Z`; the seat pad of an
   *   adjustable bench.
   * - `edge`: the middle of the long `+X` side of the top or the back pad, which
   *   the upper back leans on across the bench with the body out along `+X`.
   *
   * On an adjustable bench only:
   *
   * - `leftHeadGrip`, `rightHeadGrip`: each half of the back pad's head end, held behind
   *   the head. The left one lies on `+X`.
   * - `legRest`: the padded roller ahead of the seat, which the shins hook behind.
   * - `backAngle`: the back pad's hinge, degrees, positive with the head end up.
   * - `seatAngle`: the seat pad's hinge, degrees, positive with the front edge up.
   */
  export type Affordance =
    | "top" | "seat" | "edge"
    | "leftHeadGrip" | "rightHeadGrip" | "legRest"
    | "backAngle" | "seatAngle";

  /**
   * Every dimension of either bench, described at the parameters of each. The last
   * row follows from the others: the axles' depth under the pads' top, how far an
   * inner corner of each pad lies from its axle, and the length of the post.
   */
  export type Dimension =
    | "length" | "width" | "height" | "mass" | "leg" | "pad" | "inset" | "seat"
    | "back" | "gap" | "axle" | "tube" | "backInset" | "seatInset"
    | "frontFoot" | "rearFoot" | "front" | "rear" | "prop" | "propFoot"
    | "incline" | "decline" | "tilt" | "padMass"
    | "rollerLength" | "rollerDiameter" | "rollerHeight" | "rollerReach"
    | "drop" | "backNose" | "seatNose" | "post";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BENCH_UNITS;

  /** The parameters of a flat bench, or of an adjustable one, which has a `back`. */
  export type IParams = IFlatParams | IAdjustableParams;

  /**
   * The parts that have a color of their own:
   *
   * - `pads`: what the body lies on.
   * - `frame`: an adjustable bench's beams.
   * - `metal`: its axles and supports, and a flat bench's legs.
   */
  export type Colored = "metal" | "frame" | "pads";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LOAD_COLORS.bench;

  /** What both state. Lengths are in metres. */
  export interface ICommonParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `bench` when absent. */
    id?: string;

    /** The whole bench, kilograms. */
    mass: number;

    /** Thickness of a pad. */
    pad: number;

    /** How deep a pad gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;
  }

  /** A flat bench. An absent width or height is drawn from its band. */
  export interface IFlatParams extends ICommonParams {
    /** The pad's length along `Z`. */
    length: number;

    /** The pad's width along `X`. */
    width?: number;

    /** From the floor to the top of the pad. */
    height?: number;

    /** Radius of a leg. */
    leg: number;

    /** From each end of the pad to the axis of its legs. */
    inset: number;

    /** Usable depth of the seat. */
    seat: number;
  }

  /**
   * An adjustable bench, every measure taken from the bench itself. Angles are
   * in degrees from level.
   */
  export interface IAdjustableParams extends ICommonParams {
    /** Length of the back pad. */
    back: number;

    /** Length of the seat pad. */
    seat: number;

    /** Free length between the two level pads; 0 when they touch. */
    gap: number;

    /** Width of both pads. */
    width: number;

    /** From the floor to the top of the level pads. */
    height: number;

    /** Farthest the head end rises; 90 is upright. */
    incline: number;

    /** Farthest the head end drops; 0 for a bench that does not decline. */
    decline: number;

    /** Farthest the seat's front edge rises; 0 for a fixed seat. */
    tilt: number;

    /** From the back pad's inner edge to its axle, along the pad. */
    backInset: number;

    /** From the seat pad's inner edge to its axle, along the pad. */
    seatInset: number;

    /** Diameter of the axles and of the supports. */
    axle: number;

    /** Side of the square steel tube of the base. */
    tube: number;

    /** From the middle between the pads forward to the front foot's middle. */
    front: number;

    /** From the middle between the pads back to the rear foot's middle. */
    rear: number;

    /** Length of the front foot across the bench. */
    frontFoot: number;

    /** Length of the rear foot across the bench. */
    rearFoot: number;

    /** From the back pad's axle to where its support meets the pad. */
    prop: number;

    /** From the middle between the pads back to where that support stands. */
    propFoot: number;

    /** Both pads together, kilograms. */
    padMass: number;

    /** Length of the leg roller. Absent, the bench has none. */
    rollerLength?: number;

    /** Diameter of the leg roller, stated with its length. */
    rollerDiameter?: number;

    /** From the floor to the leg roller's axis, stated with its length. */
    rollerHeight?: number;

    /** From the seat's front edge to the leg roller's axis, stated with its length. */
    rollerReach?: number;
  }

  /** The band of each free dimension of a flat bench. An adjustable one has none. */
  export const BANDS: Readonly<
    Record<"flat" | "adjustable", Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BENCH_BANDS;

  /** Reference flat bench measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 1.25,
    mass: 30,
    pad: 0.05,
    leg: 0.03,
    inset: 0.15,
    seat: 0.3,
  } as const;

  /** What both benches state as a part, metres, degrees and kilograms. */
  export interface ICommonPartParams {
    /** Matter of the pads' cover; `leather` when absent. */
    readonly padMaterial?: string;

    /** Matter of the legs or of the base; `steel` when absent. */
    readonly frameMaterial?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A flat bench. An absent size is that of {@link REFERENCE} or the middle of its band. */
  export interface IFlatPartParams
    extends
      ICommonPartParams,
      Readonly<
        Partial<
          Record<
            "length" | "width" | "height" | "pad" | "leg" | "inset" | "seat",
            PartMeasure
          >
        >
      > {
    /** The whole bench. */
    readonly massKg?: PartMeasure;
  }

  /** An adjustable bench, each size as {@link IAdjustableParams} describes it. */
  export interface IAdjustablePartParams
    extends
      ICommonPartParams,
      Readonly<
        Record<
          | "back" | "seat" | "gap" | "width" | "height" | "pad"
          | "incline" | "decline" | "tilt" | "backInset" | "seatInset"
          | "axle" | "tube" | "front" | "rear" | "frontFoot" | "rearFoot",
          PartMeasure
        >
      > {
    /** The whole bench. */
    readonly massKg: PartMeasure;

    /** Both pads together, each by its length. */
    readonly padKg: PartMeasure;

    /** A padded roller for the shins; none when absent. */
    readonly roller?: ILegRoller;
  }

  /** The padded roller ahead of a seat. */
  export interface ILegRoller {
    readonly length: PartMeasure;
    readonly diameter: PartMeasure;

    /** From the floor to its axis. */
    readonly height: PartMeasure;

    /** From the seat's front edge to its axis. */
    readonly reach: PartMeasure;
  }

  /** The parameters of either bench; one with a `back` is adjustable. */
  export type PartParams = IFlatPartParams | IAdjustablePartParams;

  /**
   * Declare a weight bench as one part that stands on the floor at `base`, its length along `Z`.
   *
   * The sites and the two hinges are those of the bench that {@link create} makes; `seat`
   * begins at the middle of its front edge, and `edge` looks out toward `+X`. The supports that
   * telescope under the pads are not declared, and the pads do not give.
   *
   * @param params The sizes; a flat bench of {@link REFERENCE} when absent.
   */
  export function part(params?: PartParams): IAutoMoviePartAssembly {
    return declareBenchPart(params);
  }
}
