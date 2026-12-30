import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareMixerDeckPart } from "../../../internal/part-templates/declareMixerDeckPart";
import { declareMixerPart } from "../../../internal/part-templates/declareMixerPart";

/**
 * Reusable deck-mounted plumbing mixer and deck-fixture templates (AC33).
 *
 * The `tap` hinge turns an empty coordinate frame (carrying zero solid
 * and zero mass) which in turn carries the serial `lift` hinge and moving lever.
 * The spout and its `mouth` site stay fixed on the mixer body and never rotate
 * when `tap` turns.
 */
export namespace AutoMovieArchetypeMixer {
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Optional stream output emitted from the fixed spout mouth when enabled. */
  export interface IStream {
    /** Greatest volume flow in cubic metres per second at `pouring = 1`. */
    readonly flow: number;

    /** Exit speed along downward `-Y` in metres per second. */
    readonly speed: number;

    /** Vertical fall distance below the mouth in metres. */
    readonly falls: number;

    /** Stream material identifier. Default `"water"`. */
    readonly material?: string;
  }

  /** Dimensions and options for a reusable two-axis deck mixer. */
  export interface IParams {
    /** Vertical body height above the deck mount in metres. Default `0.16`. */
    readonly bodyHeight?: Measure;

    /** Vertical body outer diameter in metres. Default `0.048`. */
    readonly bodyDiameter?: Measure;

    /** Spout outlet height above the deck mount in metres. Default `0.11`. */
    readonly outletHeight?: Measure;

    /** Forward horizontal reach of the spout mouth from the body axis in metres. Default `0.14`. */
    readonly spoutReach?: Measure;

    /** Spout outer diameter in metres. Default `0.024`. */
    readonly spoutDiameter?: Measure;

    /** Lever handle width along X in metres. Default `0.036`. */
    readonly leverWidth?: Measure;

    /** Lever handle height along Y in metres. Default `0.016`. */
    readonly leverHeight?: Measure;

    /** Lever handle length forward along +Z in metres. Default `0.11`. */
    readonly leverDepth?: Measure;

    /** Turn limit in degrees from the selected origin. Default `45`. */
    readonly leverTurn?: Measure;

    /** Upward lift limit in degrees (`[0, leverLift]`). Default `30`. */
    readonly leverLift?: Measure;

    /**
     * With `"cold"`, the lever turns from zero to `leverTurn` and publishes
     * `lever` and `leverGrip`. The default `"center"` publishes `tap` and
     * `grip` with equal travel in each direction.
     */
    readonly leverOrigin?: "center" | "cold";

    /** High-detail forms keyed by member and solid, such as `lift-lever`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;

    /** Material of the mixer. Default `"brass"`. */
    readonly material?: "aluminium" | "brass" | "stainlessSteel" | "steel";

    /** Mass of the whole hollow mixer in kilograms. Default `1.5`, an estimate. */
    readonly mass?: number;

    /** Optional water stream channel and output. Omitting produces no stream channel. */
    readonly stream?: IStream;

    /** High-detail body form overriding the corresponding entry in `drawings`. */
    readonly bodyDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Reusable sink or washbasin deck hosting a caller-supplied mixer without resampling siblings. */
  export interface IDeckParams {
    /** Deck width along X in metres. Default `0.6`. */
    readonly width?: Measure;

    /** Deck depth along Z in metres. Default `0.48`. */
    readonly depth?: Measure;

    /** Deck slab thickness along Y in metres. Default `0.04`. */
    readonly thickness?: Measure;

    /** Distance from back edge (`-Z`) to the mixer mount axis in metres. Default `0.06`. */
    readonly mixerInset?: Measure;

    /** Deck material. Default `"ceramic"`. */
    readonly material?: string;

    /** Replaceable mixer assembly exposing `mount`, `mouth`, `grip`, `tap` and `lift`. Default `compose()`. */
    readonly mixer?: IAutoMoviePart | IAutoMoviePartUse;

    /** Whether the supplied mixer exposes a `pouring` water channel to forward. Default `false`. */
    readonly hasStream?: boolean;

    /** Optional high-detail replacement form for the deck slab. */
    readonly slabDrawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a deck-mounted mixer with an empty turning frame carrying `lift`
   * while keeping the `spout` and its `mouth` fixed on the body.
   */
  export function compose(params: IParams = {}): IAutoMoviePartAssembly {
    return declareMixerPart(params);
  }

  /** Mount a reusable mixer onto a basin or kitchen sink deck of stated dimensions. */
  export function deck(params: IDeckParams = {}): IAutoMoviePartAssembly {
    return declareMixerDeckPart(compose, params);
  }
}
