import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieCompilerLocation, IAutoMovieDressing, IAutoMovieGarmentCoverage, IAutoMovieGarmentDeclaration, IAutoMovieGarmentSupport, IAutoMovieHumanUnderwear } from "@automovie/interface";
import { UNDERWEAR_BLOCKS } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/UNDERWEAR_BLOCKS";
import { UNDERWEAR_COVERAGE } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/UNDERWEAR_COVERAGE";
import { UNDERWEAR_CUTS } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/UNDERWEAR_CUTS";
import { declareUnderwear } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/declareUnderwear";
import { underwearPanels } from "../../internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/underwearPanels";

/** Opaque knitted garments next to the skin: a bra, briefs and boxer briefs. */
export namespace AutoMovieArchetypeUnderwear {
  /** Girth in metres or the name of the wearer's section on each side. */
  export interface IThighs {
    readonly left: number | string;
    readonly right: number | string;
  }

  /** Names in the wearer's `rings` for placing panels before sewing. */
  export interface IRings {
    /** Support the bra and its band together. */
    readonly trunk?: string;
    /** Support the left pieces of either lower garment. */
    readonly leftLeg?: string;
    /** Support the right pieces of either lower garment. */
    readonly rightLeg?: string;
  }

  /** Use section names for wearer girths or metres for an independent draft. */
  export interface IMeasures {
    /** Girth of the waist. */
    readonly waist: number | string;

    /** Girth of the hips, where a low waistband sits. */
    readonly hips: number | string;

    /** Fullest girth of the seat. */
    readonly seat: number | string;

    /** Girth of the thigh just below the crotch, shared by both legs unless `thighs` is given. */
    readonly upperLeg: number;

    /**
     * Individual thigh girths or wearer sections for boxer briefs. The inset
     * and back keep the common `upperLeg` cut. Each side panel takes the
     * remaining width of its leg, leaving the crotch and waist unchanged.
     */
    readonly thighs?: IThighs;

    /** Fullest girth of the chest. A named section keeps all four arcs. */
    readonly chest: number | string;

    /** Girth of the neck. */
    readonly neck: number;

    /** Between the tips of the shoulders, over the back when the anatomical slope is given. */
    readonly shoulderToShoulder: number;

    /** Degrees the shoulder falls from the neck in front view, distinct from the flat seam angles. */
    readonly shoulderSlope?: number;

    /** Degrees a shoulder seam falls from the neck in flat cloth over the front. */
    readonly shoulderSlopeFront: number;

    /** The same over the back. */
    readonly shoulderSlopeBack: number;

    /** Tape from the high point of the shoulder over the front down to the bust line. */
    readonly hpsToBust: number;

    /** The same tape from the bust line straight on to the waist. */
    readonly hpsToWaistFront: number;

    /** Tape from the high point of the shoulder over the back down to the waist. */
    readonly hpsToWaistBack: number;

    /** Waist up to the armpit. */
    readonly waistToArmpit: number;

    /**
     * Waist up to the line where a bra's band sits, below the breasts. `"block"` cuts
     * the bra to the pattern's own line for an unmeasured wearer, a sixth of
     * the length of its back above the waist.
     */
    readonly waistToUnderbust: number | "block";

    /** Waist down to the hips. */
    readonly waistToHips: number;

    /** Waist down to the seat. */
    readonly waistToSeat: number;

    /** Tape over the side from the waist down to the seat, for shaping a close cut. */
    readonly waistToSeatSide?: number;

    /** Waist down to the top of the thigh. */
    readonly waistToUpperLeg: number;

    /** Along the skin from the back waist between the legs to the front one. */
    readonly crossSeam: number;

    /** The front part of `crossSeam`, up to the middle between the legs. */
    readonly crossSeamFront: number;
  }

  /** How a bra is cut. A width is a share of the wearer's own, below 1 for a cloth that stretches. */
  export interface IBraCut {
    /** Width round the chest, of the chest's girth. */
    readonly chest: number;

    /** Width round the waist, of the waist's girth. */
    readonly waist: number;

    /** Least width at the waist, of the width at the chest. */
    readonly leastWaist: number;

    /** Width across the shoulders, of `shoulderToShoulder`. */
    readonly shoulder: number;

    /** Height of the armhole's lowest point above the waist, of `waistToArmpit`. At most 1, where it meets the armpit. */
    readonly underarm: number;

    /**
     * Where the hem's width lies from the waist's at 0 to the chest's at 1, with a side
     * that tapers straight to it. `"block"` ends the block's own side at the hem.
     */
    readonly taper: number | "block";

    /** Height of the band, of the neck to the hips. */
    readonly bandHeight: number;

    /** Length of the band, of the hem it is sewn to. */
    readonly bandLength: number;

    /** Where the strap begins, of the shoulder from the neck to its tip. */
    readonly strapFrom: number;

    /** Width of the strap, of the shoulder from the neck to its tip. */
    readonly strapWidth: number;

    /** Depth of the front neckline, of the way to the bust line. */
    readonly neckFront: number;

    /** Depth of the back neckline, of the way to the bust line. */
    readonly neckBack: number;
  }

  /** How briefs are cut. A size is a share of the wearer's own. */
  export interface IBriefsCut {
    /** Every width, of the body's. */
    readonly width: number;

    /** Every height, of the body's. */
    readonly height: number;

    /** Level of the waistband, from the seat at 0 to the hips at 1. */
    readonly rise: number;

    /** Width of the crotch at its narrowest, of the cross seam. */
    readonly gusset: number;

    /** How far the front leg is cut in, of the height above the crotch. */
    readonly frontExposure: number;

    /** How much the back leg shows, from full coverage at 0 to the plain curve at 0.5. */
    readonly backExposure: number;
  }

  /** How boxer briefs are cut. A size is a share of the wearer's own. */
  export interface IBoxerBriefsCut {
    /** Width round the hips and the seat, of the greater girth of both. */
    readonly hips: number;

    /** Width round the thigh. */
    readonly leg: number;

    /**
     * Height below the hips, of half the cross seam below them. `"thigh"` ends the crotch
     * at the level of `waistToUpperLeg`.
     */
    readonly height: number | "thigh";

    /**
     * Share of each measured centre seam below the held waistband. Used only
     * on a close cut with a side tape and numeric height. Defaults to `height`.
     *
     * @exclusiveMinimum 0
     */
    readonly crossSeam?: number;

    /** What the front widens downward, of the height it widens over. */
    readonly flare: number;

    /**
     * Height of the waistband above the hips as a share of the depth below them.
     * Use "waist" to extend the chart to the measured waist and hold it there.
     */
    readonly rise: number | "waist";

    /** Width of the crotch piece, of the hips' girth. */
    readonly gusset: number;
  }

  /** The cut of each garment. */
  export interface ICuts {
    readonly bra: IBraCut;
    readonly briefs: IBriefsCut;
    readonly boxerBriefs: IBoxerBriefsCut;
  }

  /** The proportions of a bra that no cut names. */
  export interface IBraBlock {
    /** The neck's girth, of its half width. */
    readonly collar: number;

    /** Height of the underbust line above the waist where it was not measured, of `hpsToWaistBack`. */
    readonly underbust: number;

    /** Least depth of the hem, of the underarm's. */
    readonly hem: number;

    /** Distance of the armhole's narrowest place from the centre, of the shoulder's. */
    readonly pitch: number;

    /** Roundness of the neckline. */
    readonly bend: number;

    /**
     * How long the handles of the curves are, each a share:
     *
     * - `bust`: the side's below the bust line, of that line's level; at least as long
     *   as the way up to the underarm.
     * - `taper`: the same with a stated `taper`, of the way down to the underbust line.
     * - `waist`: the side's above the waist, of the way up to the underarm.
     * - `hem`: the side's above the hem, of the way up to the bust line.
     * - `underarm`: the armhole's in from the underarm, of the way to its narrowest place.
     * - `strap`: the armhole's down from the strap, of the height of the strap over the
     *   underarm.
     * - `neck`: the neckline's down from the shoulder, of its depth, to which `bend` is
     *   added.
     */
    readonly handles: Readonly<
      Record<"bust" | "taper" | "waist" | "hem" | "underarm" | "strap" | "neck", number>
    >;

    /**
     * How far each armhole bows toward its corner, and how far that corner drops, of the
     * way down from the strap.
     */
    readonly armhole: Readonly<Record<"front" | "back", { readonly curve: number; readonly drop: number }>>;
  }

  /** The proportions of briefs that no cut names. */
  export interface IBriefsBlock {
    /** Where the crotch seam lies, of the way from the narrowest place to the back leg. */
    readonly split: number;

    /** Least cloth above the leg opening, of the seat's girth. */
    readonly least: number;

    /** Width the front gives to the back, of a quarter. */
    readonly reduction: number;

    /**
     * How far each waistband falls at the centre, of half the cross seam, and how full its
     * curve is.
     */
    readonly dip: Readonly<Record<"front" | "back", { readonly fall: number; readonly shape: number }>>;

    /** How far the front leg leaves the side level, of the way to the crotch. */
    readonly front: { readonly side: number };

    readonly back: {
      /** How far the back leg leaves the side and the crotch straight. */
      readonly handle: number;

      /** Where the plain curve has its middle, of its length. */
      readonly plain: number;

      /** The middle at full coverage, of the seat's width and height. */
      readonly full: { readonly x: number; readonly y: number };

      /**
       * Degrees the leg runs there at full coverage, and its handles at full coverage and
       * on the plain curve, of the seat's width.
       */
      readonly middle: { readonly turn: number; readonly handle: { readonly full: number; readonly plain: number } };
    };
  }

  /** The proportions of boxer briefs that no cut names. A height is a share of the hips to the upper leg. */
  export interface IBoxerBriefsBlock {
    /** What the waistband rises further at each seam. */
    readonly lift: { readonly centre: number; readonly side: number; readonly front: number };

    /** The front's and the back's share of the width round the hips and the seat. Both sides share the rest. */
    readonly hips: { readonly front: number; readonly back: number };

    /** The inset's and the back's share of the leg. The side takes the rest. */
    readonly leg: { readonly inset: number; readonly back: number };

    /** Share of the crotch seam that is sewn to the front instead of the inset. */
    readonly tusk: number;

    /** Share of the whole height that the inset takes below the front. */
    readonly inset: number;

    /**
     * The seam between the front and the inset, in widths of the crotch piece: its handles
     * on the `front`, at the inset's `top` and at its `tip`. `slant` is where the inset's
     * edge leads one width higher, of its width at the hem.
     */
    readonly curve: { readonly front: number; readonly top: number; readonly tip: number; readonly slant: number };
  }

  /** The proportions of each garment that no cut names. */
  export interface IBlocks {
    readonly bra: IBraBlock;
    readonly briefs: IBriefsBlock;
    readonly boxerBriefs: IBoxerBriefsBlock;
  }

  /** The measures, the cloth and the resolution of a set. */
  export interface IParams {
    readonly measures: IMeasures;

    /**
     * Rings on the wearer for placing the panels and bands before sewing.
     * An omitted ring leaves its panels flat.
     */
    readonly rings?: IRings;

    /**
     * Close sports cut with negative torso ease, a raised armhole
     * and a rise cut from the cross seam. Close briefs have a level waist
     * unless the author supplies `block.briefs.dip`. Omit for the source blocks' usual ease.
     * Neither choice changes the cloth, stretch limit or required coverage.
     */
    readonly fit?: "close";

    /** The author's own figures in place of those of the chosen cut in {@link CUTS}. */
    readonly cut?: { readonly [Garment in keyof ICuts]?: Partial<ICuts[Garment]> };

    /**
     * The author's own proportions in place of those of {@link BLOCKS}. A group is replaced
     * whole, so one that changes in part starts from the group there.
     */
    readonly block?: { readonly [Garment in keyof IBlocks]?: Partial<IBlocks[Garment]> };

    /**
     * The knitted cloth on this wearer. Give the centre of the waist as a point
     * or a wearer landmark in `at`. The optional `cutFor` names the wearer whose
     * measurements size the cut. The
     * pieces are cut narrower than the body, the legs of the block's boxer briefs for a
     * stretch of 40%. The actual fit must still respect `stretch` in every direction.
     */
    readonly support: Omit<IAutoMovieGarmentSupport, "wearer" | "at"> &
      Pick<IAutoMovieDressing.ILayer, "at" | "cutFor">;

    /** Bind a selected garment to its own wearer landmark, support and opening state. */
    readonly uses?: Partial<Record<keyof ICuts, Partial<Pick<
      IAutoMovieDressing.ILayer,
      "at" | "cutFor" | "placements" | "fastened" | "holds" | "clearance" | "stretch"
    >>>>;

    /** Opening requirements for each selected layer, in its own cut's names. */
    readonly passages?: Partial<Record<keyof ICuts, IAutoMovieGarmentDeclaration["passages"]>>;

    /**
     * Straight steps of each curved run.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments: number;

    /**
     * Cloth outside every stitch line.
     *
     * @minimum 0
     */
    readonly allowance: number;

    /**
     * Largest distance between neighbouring vertices along the sewn outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /** A cut can be reused without the support or resolution of a particular dressing. */
  export type IBlockDraft = Omit<IParams, "support" | "spacing" | "passages" | "uses">;

  export interface IBlockOptions {
    /** Prefix local names for repeated use. */
    readonly id?: string;
    /** Leave the waistband or lower bra rim for sewing to another block. */
    readonly attachedWaist?: boolean;
  }

  /**
   * Expose the four `waist.<quarter>` ports of briefs or boxer briefs.
   * A bra exposes `band.<quarter>` at its underbust band.
   * The front quarters of boxer briefs include the side panels up to the back joins.
   */
  export function block(
    garment: keyof ICuts,
    params: IBlockDraft,
    options?: IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return underwearPanels(garment, params, options);
  }

  /** The chosen garments as layers of a dressing, inner first, with the skin that they must cover. */
  export interface ISet {
    readonly layers: readonly ILayer[];
    readonly coverage: IAutoMovieGarmentCoverage;
  }

  /** One garment of the set, named by its kind. */
  export interface ILayer extends Omit<IAutoMovieDressing.ILayer, "garment"> {
    readonly garment: IAutoMovieGarmentDeclaration;
  }

  /** The source blocks' own cut and the close sports cut that `fit` names. */
  export const CUTS: Readonly<Record<"block" | "close", ICuts>> = UNDERWEAR_CUTS;

  /**
   * Close jersey for a measured wearer. Keep the armhole depth and the paths
   * from the waistband round the fork. Shortening the latter with the sides
   * pulls the narrow join between the thighs beyond the jersey's stretch.
   */
  export const SPORTS_CUT = {
    bra: { chest: 0.94, waist: 0.94, shoulder: 0.94 },
    boxerBriefs: { hips: 0.94, leg: 0.95, height: 0.94, crossSeam: 1, rise: "waist" },
  } as const satisfies NonNullable<IParams["cut"]>;

  /** Default proportions of the bra, briefs and boxer briefs blocks. */
  export const BLOCKS: Readonly<IBlocks> = UNDERWEAR_BLOCKS;

  /** Both regions required to show an opaque sports set in a capture. */
  export const COVERAGE: IAutoMovieGarmentCoverage = UNDERWEAR_COVERAGE;

  /** A sports set of a bra and boxer briefs. */
  export const SPORTS: Readonly<IAutoMovieHumanUnderwear> = {
    top: "bra",
    bottom: "boxerBriefs",
    color: "#124155",
  };

  /**
   * Declare the chosen garments in dressing order, lower layer first.
   *
   * Draw the layers opaquely, and only in a pose whose coverage report
   * succeeds. The report covers the measured pose and not the motion between
   * poses. Choosing `none` omits the layer and its region request.
   *
   * @param params The wearer's measures and the cloth.
   * @param underwear The garments and their colour.
   * @returns The layers and the coverage that a dressing takes.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
    underwear: IAutoMovieHumanUnderwear,
  ): ISet {
    return declareUnderwear(location, params, underwear);
  }
}
