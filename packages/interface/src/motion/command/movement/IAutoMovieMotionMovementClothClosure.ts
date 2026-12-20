import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieGarmentClosure } from "../../../garment/IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentTopology } from "../../../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";

/**
 * Buttons or a zipper of a garment worked by a person's hands.
 *
 * It states which closure sites engage or open, from which film second and by
 * which hand. The cloth's service finds the contacts on the displayed cloth,
 * passes each button through its aperture, draws the slider along the teeth and
 * balances the impulse on the two panels. It refuses a stroke that cannot pass
 * and a cloth that has come apart.
 */
export interface IAutoMovieMotionMovementClothClosure {
  /** A garment's closures worked by hand. */
  readonly type: "clothClosure";

  /** The garment's subject, unique in the scene. */
  readonly garment: string;

  /** The subject whose hands work the closures. */
  readonly performer: string;

  /** The garment's sewn mid-surface. */
  readonly topology: IAutoMovieGarmentTopology | IAutoMovieMotionGarmentLayer;

  /**
   * Sites in tooth order from the lower stop. Resolve ids on the declared layer.
   *
   * @minItems 1
   */
  readonly sites: readonly (IAutoMovieGarmentClosure | string)[];

  /** What the sites are. */
  readonly mechanism: IAutoMovieMotionMovementClothClosure.IMechanism;

  /**
   * The strokes in order. The garment is open before the first.
   *
   * @minItems 1
   */
  readonly strokes: readonly IAutoMovieMotionMovementClothClosure.IStroke[];
}

/** Parts of {@link IAutoMovieMotionMovementClothClosure}. */
export namespace IAutoMovieMotionMovementClothClosure {
  /** Spherical buttons that pass through circular apertures. */
  export interface IButtons {
    /** The mechanism's tag. */
    readonly type: "buttons";

    /**
     * The radius shared by all buttons, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
  }

  /** A zipper drawn along its teeth. */
  export interface IZipper {
    /** The mechanism's tag. */
    readonly type: "zipper";

    /**
     * The largest separation the slider accepts between opposing teeth, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
  }

  /** What the closure sites are. */
  export type IMechanism = IButtons | IZipper;

  /** One hand's work on the closures. */
  export interface IHands {
    /** The hand that holds the button or the slider. */
    readonly grip: AutoMovieHumanSide;

    /** The hand that braces the cloth behind it. */
    readonly brace: AutoMovieHumanSide;
  }

  /** One button closed or opened. */
  export interface IButton extends IHands {
    /** The stroke's tag. */
    readonly type: "button";

    /** The site's id. */
    readonly id: string;

    /** Close the button when true, open it when false. */
    readonly close: boolean;

    /** The film second the grip takes the button. */
    readonly start: number;

    /** The film second the stroke ends, after `start`. */
    readonly end: number;
  }

  /** The slider drawn to a travel along the teeth. */
  export interface IZip extends IHands {
    /** The stroke's tag. */
    readonly type: "zip";

    /**
     * The slider's travel from the first tooth in material metres, either way.
     *
     * @minimum 0
     */
    readonly travel: number;

    /** The film second the grip takes the slider. */
    readonly start: number;

    /** The film second the stroke ends, after `start`. */
    readonly end: number;
  }

  /**
   * Both hands let go. The engaged sites stay engaged, and the cloth follows
   * what carries it.
   */
  export interface IRelease {
    /** The stroke's tag. */
    readonly type: "release";

    /** The film second the hands let go. */
    readonly start: number;

    /** The film second the pause ends, after `start`. */
    readonly end: number;
  }

  /** One stroke of the closures. */
  export type IStroke = IButton | IZip | IRelease;
}
