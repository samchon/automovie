import type { IAutoMovieGarmentClosure } from "../../../garment/IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentTopology } from "../../../garment/IAutoMovieGarmentTopology";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";
import type { IAutoMovieMotionMovementClothClosureButton } from "./IAutoMovieMotionMovementClothClosureButton";
import type { IAutoMovieMotionMovementClothClosureButtons } from "./IAutoMovieMotionMovementClothClosureButtons";
import type { IAutoMovieMotionMovementClothClosureRelease } from "./IAutoMovieMotionMovementClothClosureRelease";
import type { IAutoMovieMotionMovementClothClosureZip } from "./IAutoMovieMotionMovementClothClosureZip";
import type { IAutoMovieMotionMovementClothClosureZipper } from "./IAutoMovieMotionMovementClothClosureZipper";

/**
 * Buttons or a zipper of a garment worked by a person's hands.
 *
 * It states which closure sites engage or open, from which film second and by
 * which hand. The cloth's service finds the contacts on the displayed cloth,
 * passes each button through its aperture, draws the slider along the teeth and
 * balances the impulse on the two panels. It refuses a stroke that cannot pass
 * and a cloth that has come apart.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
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
   * The strokes in order. Before the first, the sites that the dressing fastened are
   * shut and all others open.
   *
   * @minItems 1
   */
  readonly strokes: readonly IAutoMovieMotionMovementClothClosure.IStroke[];
}

/** Parts of {@link IAutoMovieMotionMovementClothClosure}. */
export namespace IAutoMovieMotionMovementClothClosure {
  /** What the closure sites are. */
  export type IMechanism = IAutoMovieMotionMovementClothClosureButtons | IAutoMovieMotionMovementClothClosureZipper;

  /** One hand's work on the closures. */
  export interface IHands {
    /** The hand that holds the button or the slider. */
    readonly grip: AutoMovieHumanSide;

    /** The hand that braces the cloth behind it. */
    readonly brace: AutoMovieHumanSide;
  }

  /** One stroke of the closures. */
  export type IStroke = IAutoMovieMotionMovementClothClosureButton | IAutoMovieMotionMovementClothClosureZip | IAutoMovieMotionMovementClothClosureRelease;
}
