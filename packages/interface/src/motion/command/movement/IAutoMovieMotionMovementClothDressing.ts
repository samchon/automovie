import type { IAutoMovieGarmentClosure } from "../../../garment/IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentTopology } from "../../../garment/IAutoMovieGarmentTopology";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";

/**
 * A soft shirt or pair of trousers handed from hanger to grip to wearer and
 * back, with each hand or foot passing its own cuff.
 *
 * It states which holder has the cloth between which film seconds and which
 * limb passes which opening. The cloth's service keeps one material history
 * through every change of holder, matches the velocity of the contact at each
 * take-up and refuses a cuff that the limb cannot pass.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionMovementClothDressing {
  /** A garment dressed and undressed. */
  readonly type: "clothDressing";

  /** The garment's subject, unique in the scene. */
  readonly item: string;

  /** What the garment is. */
  readonly garment: "shirt" | "trousers";

  /** The garment's sewn mid-surface. */
  readonly topology: IAutoMovieGarmentTopology | IAutoMovieMotionGarmentLayer;

  /**
   * The holders in order: the hanger, the dressing grip, the wearer, the
   * removal grip and the hanger. The cloth always has one, and a take-up
   * overlaps the holder before it.
   *
   * @minItems 1
   */
  readonly supports: readonly IAutoMovieMotionMovementClothDressing.ISupport[];

  /**
   * The cuffs passed. Each hand or foot has one entering and one removing.
   *
   * @minItems 1
   */
  readonly passages: readonly IAutoMovieMotionMovementClothDressing.IPassage[];
}

/** Parts of {@link IAutoMovieMotionMovementClothDressing}. */
export namespace IAutoMovieMotionMovementClothDressing {
  /** Who has the cloth. */
  export type Owner = "hanger" | "grip" | "wearer";

  /** The limb that passes a cuff. */
  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  /** One holder of the cloth over an interval. */
  export interface ISupport {
    /** Who holds. */
    readonly owner: Owner;

    /** The film second it takes the cloth. */
    readonly start: number;

    /** The film second it lets go, after `start`. */
    readonly end: number;

    /** Physical index or a retained panel point, resolved once against the cut. */
    readonly particle: number | IAutoMovieGarmentClosure.ISite;

    /** Where the particle is held: the hook, the grip or the wearer's bone. */
    readonly anchor: IAutoMovieMotionFrameTarget;
  }

  /** One limb through one opening. */
  export interface IPassage {
    /** The limb that passes. */
    readonly limb: Limb;

    /** The opening, named by the garment. */
    readonly opening: string;

    /** Whether the limb goes in or comes out. */
    readonly direction: "enter" | "remove";

    /** The film second the limb reaches the opening. */
    readonly start: number;

    /** The film second the limb's centre crosses it, after `start`. */
    readonly time: number;

    /** The film second the limb is clear, after `time`. */
    readonly end: number;
  }
}
