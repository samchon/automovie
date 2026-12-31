import type { HumanBoneBreadth } from "./HumanBoneBreadth";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanMark } from "./IHumanMark";

/**
 * Anatomy that every person's trunk or limb shares: where its tapes are taken,
 * where its muscles and bones lift the skin, and where it joins its neighbour.
 * It holds no length. Every size is a share of the person's girths.
 *
 * A place counts the bones along the limb: 0 is the first joint, 1 the second
 * one. A direction turns about the bones in degrees, from the side axis towards
 * the front. The side axis of the trunk, which runs up, points to the left. That
 * of a left limb, which runs down, points to the body: 0 is its inner side and
 * 180 its outer one.
 */
export interface IHumanLimbForm {
  /** Skin at the levels of the tapes, in the order of the limb. */
  readonly stations: readonly IHumanLimbForm.IStation[];
  readonly swellings: Readonly<Record<string, IHumanLimbForm.ISwelling>>;
  /** Fat under the skin, from the first station it is stated at to the last one. Swellings with a tissue need it. */
  readonly layer?: readonly IHumanLimbForm.ILayer[];
  readonly breast?: IHumanLimbForm.IBreast;
  /** Shoulder line of a fitted trunk, shared with both arms in the standing frame. */
  readonly shoulder?: IHumanLimbForm.IShoulder;
  /** Where the levels of the hip lie, which `layHumanHipLevels` takes to the person's heights. */
  readonly hip?: IHumanLimbForm.IHip;
  readonly reach: IHumanLimbForm.IReach;
}

export namespace IHumanLimbForm {
  /** Standing shoulder shared by the trunk and either arm. */
  export interface IShoulder {
    /** Half the distance between the side neck points, in millimetres. */
    readonly half: number;
    /** Inward slope at the side neck point as a share of the mean slope. */
    readonly turn: number;
    /** Height of the base of a rising shoulder when the acromion could not be used. */
    readonly base?: number;
    /** Heights and forward coordinates of the fitted trunk's side in millimetres. */
    readonly depths?: readonly (readonly [height: number, forward: number])[];
  }

  /** Point of the neck base whose height the person states. */
  export type Level = "suprasternale" | "sideNeck" | "cervicale";

  /** Shares of the mean radius of the skin at the level. */
  export interface IStation {
    readonly place: number;
    /** Girth at the level as a sum of shares of the person's girths. A girth that is taken here has the share 1. Towards a free end it is that of the skin before it closes. */
    readonly girth: Readonly<Partial<Record<HumanLimbTape | "headCircumference" | "proximalElbowGirth", number>>>;
    /** The tape is the least one from the level on over this way, as that of the ankle is. */
    readonly least?: number;
    /** The person's own girth at the level. Where it is stated, it takes the place of the sum. */
    readonly own?: "highHipCircumference";
    /** The girth of a person of the usual weight, as a share of the stature. With it `padHumanStation` lays any other flesh beside and behind the bones. */
    readonly usual?: number;
    /**
     * The girth, the one measure of this station, is taped square to the bone, though the section still leans from the bend of a joint beside
     * it. Every station with a share of the measure gives way with it. A number is the place of the tape on the bone. Beside a joint it differs
     * from the place of the section, which counts along the middle line.
     */
    readonly across?: true | number;
    /** Depth against breadth of the skin without its swellings. */
    readonly ratio: number;
    /** Multiplies the ratio where the sexes differ. `layHumanNeckBase` applies that of the neck, `layHumanShoulder` that of the arm and `padHumanStation` that of the leg. */
    readonly sex?: { readonly female: number; readonly male: number };
    /** How far the skin between the axes stands out of the ellipse. */
    readonly square: number;
    /** The same before the bones alone, where it differs. The hollow over a collar bone lies before the ridge of the shoulder. */
    readonly squareAhead?: number;
    /** From the bone to the middle of the skin. */
    readonly side: number;
    readonly front: number;
    /**
     * Skin of the outer side of a hanging limb from the bone, in millimetres, where the
     * person's own points set it. It is the farthest point of the section against the side axis, as a calliper meets it. The section
     * moves sideways to it, and `side` only starts the search. Only a form that is laid on a
     * person has it.
     */
    readonly outside?: number;
    /** Upper bound on the outer side where the arm lies under the shoulder ridge, in millimetres from the bone. */
    readonly ceiling?: number;
    /** Skin at the end of the side axis from the bone, in millimetres, where the person's own points set the half breadth. Together with `outside` the two are the farthest points of the section to either side. Only a form that is laid on a person has it. */
    readonly beside?: number;
    /** The station gives this side of the skin and nothing else. The lines of the others run on past it. */
    readonly alone?: "front" | "side" | "behind";
    /** Slope with which the line of the half breadths passes the station, in millimetres for a bone. The search for the tapes sets it where the section is the least one, for the marks beside it lean on it. */
    readonly lean?: number;
    /** The breadth can keep falling past this tape to a hollow before the next station. */
    readonly through?: true;
    /**
     * The person's own breadth and depth, where they are stated, set the section
     * here. `ratio` and `square` then only start the search. The depth of the chest is
     * taken over the breasts, and its breadth over the ribs alone. A section with `calipers` takes those.
     */
    readonly section?: "waist" | "chest" | "forearm" | "hip";
    /** Independent calipers in local side, front order. The palm turns the wrist axes. */
    readonly calipers?: readonly ["thumbBreadth" | "heelBreadth" | "ballBreadth" | "knuckleBreadth" | "bimalleolarBreadth" | "elbowSkinBreadth"] |
      readonly ["hipBreadth", "buttockDepth"] | readonly ["wristSkinBreadth", "wristDepth"] | readonly ["wristDepth", "wristSkinBreadth"];
    /**
     * From the bone back to the skin without its swellings. The sections of a sharp
     * bend lie close together on its inner side, so what shapes the skin before the
     * bone within a hand's breadth would be a step behind it. Without it the skin
     * behind goes by the ratio and the front.
     */
    readonly behind?: number;
    /** Point of the neck base at the level. `layHumanNeckBase` takes the station to the person's own one. */
    readonly level?: Level;
    /** A side neck point in the section that also holds cervicale. */
    readonly also?: "sideNeck";
    /**
     * Side of the median on which the skin bends here, as in front where the throat rises from the breastbone. The
     * line of that side ends here and another begins. Only a form that is laid on a person has it.
     */
    readonly corner?: "front" | "behind";
    /**
     * Skin of the median from the bone, in millimetres to the front, where the person's
     * own points set it. Only a form that is laid on a person has it. With `null` behind,
     * the skin of the back runs on between the neighbours, and with `null` in front that of the front. With a front
     * and either of the two behind, the station has no tape and gives its breadth. Without `behind` the
     * whole section moves with its front. Without `front` the front goes by its share,
     * and the tape still sizes the section, as it does with `null`. `middle` is where the section is broadest, and its
     * front and its back part there. Without it the depth of the form lies behind the front.
     */
    readonly median?: { readonly front?: number | null; readonly behind?: number | null; readonly middle?: number };
  }

  /** Share of the section's area that is fat, for each hundredth of the body that is. */
  export interface ILayer {
    readonly place: number;
    readonly female: number;
    readonly male: number;
  }

  /**
   * The breasts of a woman. The points stand as far apart as the person's bust
   * points, and the chest girth sets how far they stand out.
   */
  export interface IBreast {
    readonly place: number;
    /** Half of the base round the chest, in degrees. */
    readonly half: number;
    /** From the point down to the fold and up to the end of the base, in bones. */
    readonly fold: number;
    readonly upper: number;
  }

  /** Places of the levels at which the trunk and the thigh lie side by side. */
  export interface IHip {
    readonly crotch: number;
    /** Where the buttocks stand out farthest. */
    readonly seat: number;
    readonly highHip: number;
    readonly waist: number;
    /** Nothing from here on moves with the levels. */
    readonly end: number;
  }

  /** A muscle, a bone or a hollow that the skin follows. */
  export interface ISwelling {
    readonly place: number;
    /** Point of the neck base at which it lies. `layHumanNeckBase` takes it to the person's own one. */
    readonly level?: Level;
    readonly direction: number;
    /** What it is made of. Its height is then a positive share of the size that `raiseHumanMark` names. */
    readonly tissue?: IHumanMark["tissue"];
    /** The paired rectus, the fat over it and the navel share the local abdominal measurements. */
    readonly abdomen?: true;
    /** It lies beside the ribs, and the calliper of the chest's breadth closes inside it. */
    readonly besideRibs?: true;
    /** The bone whose breadth sets the height of a bony mark. */
    readonly bone?: HumanBoneBreadth;
    /** Without a tissue a share of the mean radius of the skin at the place. A hollow is then negative. */
    readonly height: number;
    /** Where the height has fallen to 1/e: towards the first joint and away from it in bones, and round the limb in degrees. */
    readonly above: number;
    readonly below: number;
    readonly width: number;
    /** The trunk carries it on both sides. */
    readonly paired?: true;
    /** Sex-specific height multiplier for dimorphic anatomy (defaults to 1 for both sexes). */
    readonly sex?: { readonly female: number; readonly male: number };
  }

  /**
   * Places at which the skin ends. An end dives under the skin of its
   * neighbour. The lengths of the join are shares of the mean radius at the
   * station next to it.
   */
  export interface IReach {
    readonly from: number;
    readonly to: number;
    /** The dive to the first end starts here. Where the trunk's starts, the leg of the person says. */
    readonly root: number;
    /** The dive to the last end starts here. The hand and the foot go on without one. */
    readonly tip?: number;
    /** The first end dives at its sides alone, where the legs leave the trunk. */
    readonly sides?: true;
    /** The first station is the greatest section: the skin before it runs as it does behind it. */
    readonly even?: true;
    /**
     * Way on the side axis from each joint to a plane that the skin does not pass, in
     * millimetres, as from one thigh to the other. The skin lies flat against it and keeps
     * its tapes. Only a form that is laid on a person has it.
     */
    readonly wall?: readonly number[];
    /** How deep an end dives. */
    readonly depth: number;
    /** The same of the last end, where it differs. */
    readonly tipDepth?: number;
    /** The limb has left the trunk here. The station next to it sizes the join. Without it the end of the band or the root does. */
    readonly seat?: number;
    /** Where the skin passes into its neighbour's. */
    readonly band?: IBand;
    /**
     * The back of a digit goes on from the skin of its hand or foot where that begins to close, which it meets between these places, and
     * has fallen to its own at the second one.
     */
    readonly crest?: { readonly from: number; readonly to: number };
    /** Free ends, which close round instead of diving. */
    readonly round?: readonly IRound[];
    /** The sections turn onto a line across the limb between these places, as the heads of the metacarpals lie. */
    readonly lean?: ILean;
    /** A limb that stands has level sections, as the tapes round it are, however its bones lean. */
    readonly upright?: true;
    /** Up to the first place the sections lie level, as the tapes round the trunk do. From there they turn to those across the bones, which they reach at the second one. */
    readonly level?: { readonly until: number; readonly turned: number };
  }

  /** The skin narrows from the first place to nothing at the second one, as a superellipse of the power does. */
  export interface IRound {
    readonly from: number;
    readonly to: number;
    readonly power: number;
    /** Power of the closing curve on the front half, where it differs from the back. */
    readonly front?: number;
  }

  export interface ILean {
    readonly from: number;
    readonly to: number;
  }

  /**
   * The skin takes that of its neighbour at the first place and has its own from
   * the second one on. The second place comes before the first one where the limb
   * ends in its neighbour, as the leg does in the foot.
   */
  export interface IBand {
    readonly from: number;
    readonly to: number;
    /** Rate at which a digit leaves the base halfway through the band, relative to the mean. A single cubic gives 1.5. */
    readonly middleSlope?: 1;
    /** Two skins farther apart than this are two surfaces. A digit has no such limit, for it rises out of its base wherever that lies. */
    readonly near?: number;
  }
}
