import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareWatchPart } from "../../../internal/device-forms/declareWatchPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { WATCH_COLORS } from "../../../internal/wearable-geometry/WATCH_COLORS";
import { WORN_PROP_DRAW_BANDS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../../../internal/wearable-geometry/WORN_PROP_DRAW_UNITS";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createWatchArchetype } from "../../../internal/wearable-geometry/createWatchArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a wristwatch, laid flat or closed round a wrist. */
export namespace AutoMovieArchetypeWatch {
  /**
   * Build a wristwatch resting dial up, with 12 o'clock toward model `-Z`.
   *
   * With `depth` the strap is a straight band along Z. With `wristDiameter` it
   * closes round a wrist whose axis runs along X. `crownDiameter` adds a winding
   * crown on the case's side that turns about its axis, and `minuteLength` two
   * hands that show 12 o'clock until they are turned. Without `minuteLength` the
   * dial is plain, as on a digital watch.
   *
   * A case size or mass left out takes the figure Casio publishes for the F-91W.
   *
   * @param params Source and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip, wearing and reading sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWatch.Affordance,
    AutoMovieArchetypeWatch.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWatchArchetype(own, seed),
      detail,
      PROP_DETAILS.watch,
    );
  }

  /**
   * A wristwatch as a composable part, lying or worn as {@link create} lays it.
   *
   * With `wristDiameter` its strap closes round the wrist, `crownDiameter` adds the winding
   * crown and `minuteLength` the two hands. The places have the names of {@link Affordance},
   * and each hand also has a site at its tip by its own name. The strap is stiff.
   *
   * A case size left out is the F-91W's, and a strap size that of {@link REFERENCE}. The
   * F-91W's mass holds for that watch, and any other one weighs by its matter unless `kg`
   * states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWatchPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The sizes of a watch as a part, each as {@link IParams} explains it. */
  export type PartDimension =
    | Exclude<keyof IBase, "location" | "id" | "colors" | "detail" | "mass">
    | "depth"
    | "wristDiameter"
    | "wristDepth"
    | "crownDiameter"
    | "crownReach"
    | "minuteLength"
    | "hourLength"
    | "handWidth"
    | "handHeight";

  /** What differs from the F-91W on the strap of {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<Partial<Record<PartDimension, PartMeasure>>> {
    /** The case side of the crown, `right` when absent. */
    readonly crownSide?: "right" | "left";

    /** Mass of the whole watch, kilograms. */
    readonly kg?: number;
  }

  /**
   * Places:
   *
   * - `grip`: the case, pinched across its width.
   * - `face`, `bezel`: the dial and the rim toward 12 o'clock.
   * - `wear`: the underside the wrist touches.
   * - `clasp`: the buckle, at the straight strap's end or under the closed one.
   * - `crown`, `crownPinch`: the winding crown's turn and the pinch round it, on
   *   a watch that states `crownDiameter`.
   * - `minuteHand`, `hourHand`: the hands' clockwise turns, on a watch that states
   *   `minuteLength`. The hour hand follows at a twelfth of the minute hand's turn.
   */
  export type Affordance =
    | "face"
    | "grip"
    | "wear"
    | "clasp"
    | "bezel"
    | "crownPinch"
    | "crown"
    | "minuteHand"
    | "hourHand"
    | "minuteHandTip"
    | "hourHandTip";

  /**
   * `width` is the case's width, `height` its thickness and `depth` the strap's
   * length along Z, in metres. `mass` is in kilograms.
   */
  export type Dimension = WornPropDrawDimension;

  /**
   * The parts that have a color of their own:
   *
   * - `case`: the case with its dial.
   * - `strap`: the strap.
   * - `buckle`: its buckle.
   * - `crown`: the winding crown.
   * - `hands`: the hands on the dial.
   */
  export type Colored = "case" | "strap" | "buckle" | "crown" | "hands";

  /** The authored colors of a wristwatch whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = WATCH_COLORS;

  /** Source and measured dimensions shared by both strap forms. */
  export interface IBase extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wearable`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Strap thickness in metres. */
    thickness: number;

    /** Strap width in metres. */
    strapWidth: number;

    /** Case width in metres; the F-91W's when omitted. */
    width?: number;

    /** Case length along the strap in metres; the F-91W's when omitted. */
    caseLength?: number;

    /** Case thickness in metres; the F-91W's when omitted. */
    height?: number;

    /** Whole mass in kilograms; the F-91W's when omitted. */
    mass?: number;

    /** Length of the bezel toward 12 o'clock in metres; a tenth of the case. */
    bezelDepth?: number;

    /** Buckle width in metres; 1.2 strap widths when omitted. */
    buckleWidth?: number;

    /** Buckle length along the strap in metres; half the strap's width. */
    buckleLength?: number;

    /** Buckle thickness in metres; 1.5 strap thicknesses when omitted. */
    buckleThickness?: number;
  }

  /** A dial with an hour and a minute hand. */
  export interface IHanded {
    /** Length of the minute hand from the dial's middle in metres. */
    minuteLength: number;

    /** Length of the hour hand in metres; 0.65 of the minute hand's. */
    hourLength?: number;

    /** Width of both hands in metres; 0.08 of the minute hand's length. */
    handWidth?: number;

    /** Thickness of each hand in metres; 0.03 of the minute hand's length. */
    handHeight?: number;
  }

  /** A plain dial. */
  export interface IUnhanded {
    /** No hand stands on this dial. */
    minuteLength?: undefined;

    /** Hands that are absent have no length. */
    hourLength?: undefined;

    /** Hands that are absent have no width. */
    handWidth?: undefined;

    /** Hands that are absent have no thickness. */
    handHeight?: undefined;
  }

  /** A case with a winding crown. */
  export interface ICrowned {
    /** Winding crown diameter in metres. */
    crownDiameter: number;

    /**
     * The case side the crown stands on: 3 o'clock (`right`, toward `+X`) or 9
     * o'clock (`left`).
     */
    crownSide: "right" | "left";

    /** How far the crown stands out in metres; 0.75 of its diameter. */
    crownReach?: number;
  }

  /** A case without a winding crown. */
  export interface IUncrowned {
    /** No crown stands on this case. */
    crownDiameter?: undefined;

    /** A crown that is absent has no side. */
    crownSide?: undefined;

    /** A crown that is absent has no reach. */
    crownReach?: undefined;
  }

  /** A watch lying with its strap straight. */
  export interface IFlat extends IBase {
    /** Strap length in metres. */
    depth: number;

    /**
     * What was measured of the strap's bending; absent, the strap is stiff. A
     * limp one is fast under the case and at its buckle.
     */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** A flat strap circles no wrist. */
    wristDiameter?: undefined;

    /** A flat strap circles no wrist. */
    wristDepth?: undefined;
  }

  /** A watch with its strap closed round a wrist. */
  export interface IWorn extends IBase {
    /** Width across the wrist the strap circles, in metres. */
    wristDiameter: number;

    /** Depth of that wrist under the dial in metres; its width when omitted. */
    wristDepth?: number;

    /** A closed strap's length follows from the wrist. */
    depth?: undefined;

    /** A closed strap keeps the wrist's round and hangs nowhere. */
    readonly sheet?: undefined;
  }

  /** Spans in metres and mass in kilograms, for a flat or closed strap. */
  export type IParams = (IFlat | IWorn) &
    (ICrowned | IUncrowned) &
    (IHanded | IUnhanded);

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WORN_PROP_DRAW_UNITS;

  /** The published watch's case and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    WORN_PROP_DRAW_BANDS.watch;

  /**
   * Reference flat strap measurements in metres, for display and for callers
   * without a measured watch strap.
   */
  export const REFERENCE: Readonly<
    Pick<IFlat, "depth" | "thickness" | "strapWidth">
  > = {
    depth: 0.22,
    thickness: 0.002,
    strapWidth: 0.018,
  };
}
