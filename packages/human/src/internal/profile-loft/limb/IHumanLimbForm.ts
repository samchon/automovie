import type { HumanLimbTape } from "./HumanLimbTape";

/**
 * Anatomy that every person's trunk or limb shares: where its tapes are taken,
 * where its muscles and bones lift the skin, and where it joins its neighbour.
 * It holds no length. Every size is a share of the person's girths.
 *
 * A place counts the bones along the limb: 0 is the first joint, 1 the second
 * one. A direction turns about the bones in degrees, from the side axis towards
 * the front.
 */
export interface IHumanLimbForm {
  /** Skin at the levels of the tapes, in the order of the limb. */
  readonly stations: readonly IHumanLimbForm.IStation[];
  readonly swellings: Readonly<Record<string, IHumanLimbForm.ISwelling>>;
  readonly reach: IHumanLimbForm.IReach;
}

export namespace IHumanLimbForm {
  /** Shares of the mean radius of the skin at the level. */
  export interface IStation {
    readonly place: number;
    /** Girth at the level as a sum of shares of the person's girths. A girth that is taken here has the share 1. Towards a free end it is that of the skin before it closes. */
    readonly girth: Readonly<Partial<Record<HumanLimbTape | "headCircumference", number>>>;
    /** Depth against breadth of the skin without its swellings. */
    readonly ratio: number;
    /** How far the skin between the axes stands out of the ellipse. */
    readonly square: number;
    /** From the bone to the middle of the skin. */
    readonly side: number;
    readonly front: number;
  }

  /** A muscle, a bone or a hollow that the skin follows. */
  export interface ISwelling {
    readonly place: number;
    readonly direction: number;
    /** Share of the mean radius of the skin at the place. A hollow is negative. */
    readonly height: number;
    /** Two girths, the larger one first. The height is then a share of the difference of their radii. */
    readonly over?: readonly [HumanLimbTape, HumanLimbTape];
    /** Where the height has fallen to 1/e: towards the first joint and away from it in bones, and round the limb in degrees. */
    readonly above: number;
    readonly below: number;
    readonly width: number;
    /** The trunk carries it on both sides. */
    readonly paired?: true;
  }

  /**
   * Places at which the skin ends. An end dives under the skin of its
   * neighbour. The lengths of the join are shares of the mean radius at the
   * station next to it.
   */
  export interface IReach {
    readonly from: number;
    readonly to: number;
    /** The dive to the first end starts here. */
    readonly root: number;
    /** The dive to the last end starts here. The hand and the foot go on without one. */
    readonly tip?: number;
    /** The first end dives at its sides alone, where the legs leave the trunk. */
    readonly sides?: true;
    /** How deep an end dives. */
    readonly depth: number;
    /** Two skins farther apart than this are two surfaces. */
    readonly near: number;
    /** Where a limb and the trunk are one skin. */
    readonly band?: IBand;
    /** Free ends, which close round instead of diving. */
    readonly round?: readonly IRound[];
    /** The sections turn onto a line across the limb between these places, as the heads of the metacarpals lie. */
    readonly lean?: ILean;
  }

  /** The skin narrows from the first place to nothing at the second one, as a superellipse of the power does. */
  export interface IRound {
    readonly from: number;
    readonly to: number;
    readonly power: number;
  }

  export interface ILean {
    readonly from: number;
    readonly to: number;
  }

  /**
   * The limb takes the trunk's skin at the first place and has its own from the
   * second one on. The second place comes before the first one where the limb ends
   * in its trunk, as the leg does in the foot.
   */
  export interface IBand {
    readonly from: number;
    readonly to: number;
    /** Bones past the band over which the trunk dives under the limb, in the direction of the band. Without it the trunk ends by its own dive. */
    readonly past?: number;
    /** Bones by which the trunk lasts longer at the side of the limb that faces it. */
    readonly late?: number;
  }
}
