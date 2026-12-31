import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentFabric, IAutoMovieGarmentLimit, IAutoMovieGarmentSite, IAutoMovieGarmentSolid } from "@automovie/interface";
import { BRIAN_BLOCK } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/BRIAN_BLOCK";
import { JAEGER_POCKET } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/JAEGER_POCKET";
import { SIMON_COLLAR } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/SIMON_COLLAR";
import { collarPart } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/collarPart";
import { cuffPart } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/cuffPart";
import { declareShirt } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/declareShirt";
import { fitCollarPart } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/fitCollarPart";
import { shirtStyle } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/shirtStyle";
import { upperBlock } from "../../internal/templates/garments/AutoMovieArchetypeShirt/garment-shirt/upperBlock";

/**
 * Shirt, closed T-shirt, or sleeveless vest drafted from measured body arcs and ease.
 * Set `closed: true` for a sewn-front T-shirt or pullover, and `sleeveless: true` for a
 * sleeveless vest (open buttoned or closed pullover). All lengths are in metres.
 */
export namespace AutoMovieArchetypeShirt {
  /** Pieces and their construction in the same chart as the torso. */
  export interface IAddition extends AutoMovieArchetypeGarmentPiece.IPart {
    readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];
  }

  /** What a garment on the shirt's torso and sleeves has besides them. */
  export interface IStyle {
    /** The garment's id and readable name. */
    readonly name: string;

    /** Cloths of each cuff, of each facing down the front and of the turned hem. */
    readonly plies: { readonly cuff: number; readonly placket: number; readonly hem: number };

    /** What is sewn to the whole neck. Absent: the neck stays open. */
    readonly neck?: IAddition;

    /** What lies on the torso, such as a patch pocket or a belt. */
    readonly parts?: readonly IAddition[];

    /** Additional points in a front chart, such as the four corners of a patch on that front. */
    readonly frontPoints?: Partial<
      Readonly<Record<"left" | "right", readonly IAutoMovieGarmentDeclaration.Construction[]>>
    >;

    /** Openings that are cut into each front, such as the mouth of a pocket whose bag is a part. */
    readonly openings?: Readonly<
      Record<"left" | "right", readonly IAutoMovieGarmentDeclaration.IOpening[]>
    >;

    /** Both facings are sewn together, so that the front does not open. */
    readonly closed?: true;

    /**
     * The bottom of the torso is sewn to another part, such as the skirt of a dress.
     * Bottom runs are named `waist` without a `hem` opening.
     */
    readonly attachedWaist?: true;

    /**
     * The button stands lap, each past the centre front by the width of its facing.
     * Under a `stand` the neckline runs on level over the lap. Under a `lapel` it comes
     * down to the front's edge, where the lapel breaks. Absent: both fronts end at the
     * centre front, as those of a zipper do.
     */
    readonly lapped?: "stand" | "lapel";

    /**
     * The fronts have lapels, so their necklines run straight. `gorge` is how far below the
     * sides of the neck a collar meets them that comes down the fronts, and the run
     * `neck.lapel` begins there. Absent: the necklines are round.
     */
    readonly lapel?: { readonly gorge?: number };

    /** Places that hands touch besides those of `neck` and `parts`. */
    readonly sites: readonly IAutoMovieGarmentSite[];

    /** Solids at these sites, such as buttons. */
    readonly solids?: readonly IAutoMovieGarmentSolid[];

    /** Admitted ranges of its own dimensions, besides those of `neck` and `parts`. */
    readonly limits?: readonly IAutoMovieGarmentLimit[];
  }

  /**
   * Arcs from centre front or centre back to the side, one per body
   * quadrant. Give a section name instead to size the cut on a wearer.
   */
  export interface IQuarters<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    readonly frontLeft: Measure;
    readonly frontRight: Measure;
    readonly backLeft: Measure;
    readonly backRight: Measure;
  }

  /** A measured body section between the armhole base and the hem. */
  export interface ILevel<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Distance below the armhole base. */
    readonly drop: Measure;
    /** Skin arcs at this level. */
    readonly arcs: string | IQuarters<Measure>;
    /** Signed addition to each arc. */
    readonly ease: IQuarters<Measure>;
  }

  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    /** Side, shoulder, armhole, sleeve, cuff and centre back seams. */
    readonly seam: number;
    readonly neck: number;
    readonly hem: number;
    /** The cuff rim. */
    readonly cuff: number;
  }

  /** Shoulder measure of one side alone, for a sleeveless garment. */
  export interface IShoulder<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Centre line to shoulder tip. */
    readonly shoulder: Measure;
  }

  /** Measurements on one side of a sleeved garment. */
  export interface ISide<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends IShoulder<Measure> {
    /** Measured upper arm circumference. */
    readonly arm: number;
    /**
     * Additional circumference at the biceps. Fitting the cap to its armhole
     * moves the finished girth a little off the arm with this ease.
     */
    readonly ease: Measure;
    /** Shoulder tip to cuff end along the outer seam. */
    readonly length: Measure;
    /** Finished cuff circumference. */
    readonly cuff: Measure;
    /** Circumference of the largest circular section that must clear the cuff. */
    readonly passage: number;
    /** Fixed-frame passage through the measured cuff aperture in the stated closure state. */
    readonly passageFit?: IAutoMovieGarmentDeclaration.IPassageFit;
    /**
     * Degrees the arm hangs below level in the pose the shirt is put on in. Zero
     * is a level arm.
     */
    readonly lowered: Measure;
    /**
     * Degrees the arm reaches before the body in that pose. The sleeve starts flat
     * before and behind that line, so a bent arm is met best by the line to the
     * middle of its forearm. Zero is an arm out to the side.
     */
    readonly forward: Measure;
    /**
     * Straight distance from the shoulder's tip to where the cuff ends in that pose,
     * shorter than `length` on a bent arm. The sleeve starts drawn up by the rest.
     * Absent: the arm is straight and the cuff ends at `length`.
     */
    readonly reach?: Measure;
    /**
     * Length of the sleeve's end that is turned up over it, from the cuff's rim
     * to the fold. Absent: the sleeve hangs at its full length.
     */
    readonly rolled?: number;
  }

  /** A collar of a standing band and the leaf that turns down over it. */
  export interface ICollar {
    /** Seam at the neck to the fold. */
    readonly standHeight: number;
    /** Fold to the leaf's free edge. */
    readonly leafWidth: number;
    /**
     * The shirt's `spacing` for the band and the leaf. A worn collar needs a finer one,
     * such as a quarter of `standHeight`, to bend round the neck and turn over. Absent:
     * the shirt's own.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
    /** The author's own shares of the leaf's outline in place of those of {@link LEAF}. */
    readonly leaf?: Partial<ILeaf>;
  }

  /** The outline of a collar's leaf. A length is a share of half the collar. */
  export interface ILeaf {
    /** Degrees between the seam and the front edge that runs up to the collar's point. */
    readonly angle: number;
    /** Degrees that the free edge rises from its hinge to that point. */
    readonly flare: number;
    /** How far the seam falls from the centre back to its ends. */
    readonly bend: number;
    /** Where the handle of the seam lies. */
    readonly handle: number;
    /** Where the straight middle of the free edge ends. */
    readonly hinge: number;
    /** How far the handle of the free edge reaches from its hinge. */
    readonly roll: number;
  }

  /** Default proportions of the shirt collar leaf. */
  export const LEAF: Readonly<ILeaf> = SIMON_COLLAR;

  /** A patch pocket on the left chest. */
  export interface IPocket {
    /** The middle of its mouth from the centre front, of the front's width at the chest. */
    readonly centre: number;
    /** Its width, of the front's width at the chest. */
    readonly width: number;
    /** Degrees the mouth rises toward the side. */
    readonly angle: number;
    /** Its depth, of the armhole's. */
    readonly depth: number;
  }

  /** Default placement and proportions of the chest pocket, half as deep as the armhole. */
  export const POCKET: Readonly<IPocket> = JAEGER_POCKET;

  /**
   * The shares by which a torso and its sleeves are drawn from the wearer's measures. An
   * author replaces a whole group, so a group that changes in part starts from the one of
   * {@link BLOCK}.
   */
  export interface IBlock {
    /** Distance of the armhole's narrowest place from the centre, of the shoulder's. */
    readonly pitch: number;
    /** How much deeper the front armhole is cut there, of the chest's girth. */
    readonly deeper: number;
    /** How far the front neckline bows toward its corner, from the centre and from the shoulder. */
    readonly neck: { readonly centre: number; readonly shoulder: number };
    readonly cap: ICap;
  }

  /** The cap of a sleeve. A figure is a share of the sleeve's girth unless it says otherwise. */
  export interface ICap {
    /** Height that the fitting to the armhole starts from. */
    readonly height: number;
    /** Share of the half width that the fitting leaves alone. */
    readonly width: number;
    /** Where the cap turns from hollow to round, `x` of its half width and `y` of its height. */
    readonly pitch: { readonly front: IShare; readonly back: IShare };
    /** The four quadrants from the front underarm over the top to the back one. */
    readonly quadrants: readonly [IQuadrant, IQuadrant, IQuadrant, IQuadrant];
  }

  /** A place by its shares of a width and a height. */
  export interface IShare {
    readonly x: number;
    readonly y: number;
  }

  /** How a quarter of the cap bows from the straight line under it. */
  export interface IQuadrant {
    /** Distance from that line. */
    readonly offset: number;
    /** Length of the handle on the way to it, and of the one behind it. */
    readonly before: number;
    readonly after: number;
  }

  /** Default proportions of the torso and sleeve block. */
  export const BLOCK: Readonly<IBlock> = BRIAN_BLOCK;

  /** How many cloths lie on each other, an interlining counted as one. */
  export interface IPlies {
    /** The cuffs, the armholes without a sleeve and the neck without a collar. */
    readonly cuff: number;
    /** The facing down each front. */
    readonly placket: number;
    /** The turned hem. */
    readonly hem: number;
    /** The collar, where the garment has one. */
    readonly collar: number;
    /** The edges by which the chest pocket is sewn on. */
    readonly pocket: number;
    /** The turned mouth of the chest pocket. */
    readonly pocketMouth: number;
  }

  /** Positive cut dimensions of an open-front sleeved shirt. Without a right side it mirrors the left. */
  export interface IParams<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    readonly left: ISide<Measure>;
    readonly right?: ISide<Measure>;
    /**
     * Additional opening requirements after any sleeve cuffs, such as
     * `left.armhole` and `right.armhole` on a vest. Use names on this block.
     */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
    /** Sew both fronts together down the centre front, as a T-shirt or pullover. Absent or false: open front. */
    readonly closed?: false;
    /** Omit both sleeves and cuffs, leaving open armholes, as a sleeveless vest. Absent or false: set-in sleeves. */
    readonly sleeveless?: false;
    /** Absent: the neckline stays open, without a collar. */
    readonly collar?: ICollar;
    /**
     * Sew a patch pocket to the left chest, as {@link POCKET} or with the author's own
     * figures in place of its. Absent or false: no pocket.
     */
    readonly breastPocket?: boolean | Partial<IPocket>;
    /** The author's own groups of shares in place of those of {@link BLOCK}. */
    readonly block?: Partial<IBlock>;
    /**
     * Cloths of the parts that differ from the usual ones. A shirt has three everywhere, but
     * two where its chest pocket is sewn on. A
     * hoodie has two and down a closed front one. A coat has two at the cuffs and the hem
     * and three down the front, and its collar has three, or one as a shawl.
     */
    readonly plies?: Partial<IPlies>;
    /** Skin arcs at the chest, level with the armhole base. */
    readonly chest: string | IQuarters<Measure>;
    /** Signed addition to each chest arc. */
    readonly chestEase: IQuarters<Measure>;
    /** Skin arcs at the level of the hem. */
    readonly hip: string | IQuarters<Measure>;
    /** Signed addition to each hem arc. */
    readonly hipEase: IQuarters<Measure>;
    /**
     * Sections between the chest and the hem in increasing drop, such as the
     * waist and the widest place of a belly. The side seam curves in or out through each of
     * them, and the hem is no narrower than the lowest.
     */
    readonly levels: readonly ILevel<Measure>[];
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the fabric besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /** What the cuffs are cut from, such as a rib knit. Absent: the same fabric. */
    readonly cuffFabric?: IAutoMovieGarmentFabric;
    /**
     * Depth of a separate hem band sewn along the bottom of the torso, included in `torso`,
     * such as the ribbed waistband of a hoodie, cardigan or jacket. Absent without
     * `hemFabric`: the torso runs straight to the hem. Absent with `hemFabric`: takes `band`.
     */
    readonly hemBand?: number;
    /**
     * What a separate hem band is cut from, such as a rib knit. Stating this cuts a hem band
     * of depth `hemBand ?? band` with `plies.hem` cloths; absent without `hemBand`, the torso
     * runs to the hem in the garment's cloth.
     */
    readonly hemFabric?: IAutoMovieGarmentFabric;
    /** Hem to shoulder tip. */
    readonly torso: Measure;
    /**
     * Vertical distance from the dressing support origin down to the midpoint between
     * the shoulder tips. Shifts piece placements without altering flat charts or sockets.
     */
    readonly anchorDrop?: Measure;
    /**
     * Vertical distance from shoulder tip to armpit. With the shoulder and the
     * chest it also shapes the armhole's hollow.
     */
    readonly depth: Measure;
    /**
     * Degrees below 90 by which the shoulder seam of each face falls from the neck to its tip on the flat cloth, such as
     * `shoulderSlopeFront` and `shoulderSlopeBack` of a person's measures.
     */
    readonly slope: { readonly front: number; readonly back: number };
    readonly halfNeck: Measure;
    /**
     * Neck depth at centre front, below the sides of the neck. Or the length of the whole
     * neckline between both centre fronts, such as the neck's girth with a collar's ease,
     * and the front is cut as deep as that takes.
     */
    readonly frontDrop: Measure | { readonly neckline: Measure };
    /** Neck depth at centre back, below the sides of the neck. */
    readonly backDrop: number;
    /** Width of each facing from centre to the front panel. */
    readonly placket: number;
    /** Cuff band depth, included in sleeve length. */
    readonly band: number;
    /** Button heights above the hem, increasing, strictly inside the facing. */
    readonly stations: readonly Measure[];
    /**
     * Each button, in the frame of a ledge: `+X` along the edge, `+Y` away from the cloth and
     * `+Z` out of it. Absent: an estimated plastic disc 11 mm wide, on a coat 20 mm.
     */
    readonly button?: IAutoMovieGarmentSolid.IBody;
    /**
     * Straight pieces each curve and each half cuff is drawn with.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * A shirt to be worn needs one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Closed-front sleeved shirt (such as a short- or long-sleeved T-shirt): both fronts are
   * sewn together down the centre, with no front buttons or cuff buttons.
   */
  export interface IClosed<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends Omit<IParams<Measure>, "closed" | "stations"> {
    readonly closed: true;
    /** Ignored on a closed front. */
    readonly stations?: readonly Measure[];
  }

  /**
   * Sleeveless torso (vest, waistcoat, or tank top): both sleeves and cuffs are omitted,
   * leaving open armholes. Set `closed: true` for a pullover vest, or omit/false with
   * `stations` for a buttoned vest.
   */
  export interface ISleeveless<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > extends Omit<
      IParams<Measure>,
      | "left"
      | "right"
      | "closed"
      | "sleeveless"
      | "band"
      | "cuffFabric"
      | "allowance"
      | "stations"
    > {
    readonly sleeveless: true;
    /** Sew both fronts together down the centre front. Absent or false: open front with buttons at `stations`. */
    readonly closed?: boolean;
    readonly left: IShoulder<Measure>;
    readonly right?: IShoulder<Measure>;
    readonly allowance: Omit<IAllowance, "cuff"> & { readonly cuff?: number };
    /** Default depth of a hem band if `hemFabric` is stated without `hemBand`. */
    readonly band?: number;
    readonly cuffFabric?: undefined;
    /** Button heights above the hem on an open front; omitted on a closed vest. */
    readonly stations?: readonly Measure[];
  }

  /** Any shirt, closed T-shirt, or sleeveless vest. */
  export type IDraft<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > = IParams<Measure> | IClosed<Measure> | ISleeveless<Measure>;

  /** The draft fields a collar reads. */
  export type ICollarBody = Pick<
    IDraft<IAutoMovieGarmentDeclaration.Formula>,
    "left" | "right" | "torso" | "halfNeck" | "allowance" | "segments" | "plies" | "button"
  >;

  /** A collar to sew to a neck. */
  export interface ICollarOptions {
    readonly body: ICollarBody;
    readonly collar: ICollar;
    /** How far both ends of the band lap past the centre front. */
    readonly lap?: number;
  }

  /** A collar fitted to a neckline with lapels in both fronts. */
  export interface IFitCollarOptions {
    readonly body: Pick<
      IParams<IAutoMovieGarmentDeclaration.Formula>,
      "left" | "right" | "torso" | "halfNeck"
    >;
    /** The second word of the front pieces' names. */
    readonly front: string;
    /** The back piece. */
    readonly back: string;
    /** Whether the back piece comes down the fronts to meet the lapels. */
    readonly down: boolean;
  }

  /** The side fields that a cuff site reads, and its optional button. */
  export interface ICuffsOptions {
    readonly left: Pick<ISide, "rolled">;
    readonly right?: Pick<ISide, "rolled">;
    readonly button?: IAutoMovieGarmentSolid.IBody;
  }

  /** A standing band with a leaf on top, sewn to the neck. */
  export function collar(params: ICollarOptions): IAddition {
    return collarPart(params);
  }

  /** Fit a collar with lapels in the fronts to the neckline and sew it on. */
  export function fitCollar(params: IFitCollarOptions): Required<
    Pick<AutoMovieArchetypeGarmentPiece.IPart, "figures" | "unknowns" | "solve" | "seams">
  > {
    return fitCollarPart(params);
  }

  /** Where hands take the cuffs, with an optional button on each. */
  export function cuffs(params: ICuffsOptions): Required<
    Pick<AutoMovieArchetypeGarmentPiece.IPart, "sites" | "solids">
  > {
    return cuffPart(params);
  }

  /** How this upper cut joins the rest of a garment. */
  export interface IBlockOptions {
    /** Prefix local names when combining cuts that share names. */
    readonly id?: string;
    /**
     * End the fronts at centre and replace the free hem and any hem band with
     * four waist ports. Supply the hem and wear site on the lower part.
     */
    readonly attachedWaist?: boolean;
  }

  /**
   * Expose the lower edge in chart order, one port per garment quarter.
   *
   * Join `waist.frontLeft` and its three peers when `attachedWaist` is true.
   * Otherwise the ports measure the free hem, starting with `hem.frontLeft`.
   * Set the assembly's density, fabric and spacing on the garment draft.
   * A replacement style supplies the same trim as in draft. The block options own the waist.
   */
  export function block(
    params: IDraft<IAutoMovieGarmentDeclaration.Formula>,
    options?: IBlockOptions,
    style?: Omit<IStyle, "attachedWaist">,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return upperBlock(
      params,
      (cut, attached) => draft(undefined, cut, style === undefined
        ? shirtStyle(cut, attached)
        : { ...style, attachedWaist: attached ? true : undefined }),
      options,
    );
  }

  /**
   * Declare a shirt, closed T-shirt, or sleeveless vest.
   *
   * Each quarter of the torso takes its own chest, and both faces of a side move
   * alike from there to the waist and the hem. On sleeved cuts, the two halves of a sleeve
   * have one cap between them, as long as the armhole it is set in. On sleeveless cuts, the
   * armholes remain open rims. On closed cuts, both fronts are sewn together with no front
   * or cuff buttons.
   *
   * A support places the garment by the point midway between its shoulder tips.
   *
   * Hands find `leftCuffEdge` and `rightCuffEdge` (plus `leftCuffButton` and `rightCuffButton`
   * on open sleeved shirts), or `leftArmhole` and `rightArmhole` when sleeveless; `button0`
   * and so on up the left front on open cuts; with a collar `leftCollar`, `rightCollar`,
   * `backCollar` and `topButton`; and with a chest pocket `leftPocketMouth`. At each site
   * of a button lies the button itself.
   *
   * @param params The wearer's measures with the garment's signed ease.
   * @param style Additions and finishes for a shared torso, such as a hood or lapels.
   *   Omit to use the shirt's own collar, pockets, cuffs and buttons.
   * @returns The pieces, seam constraints and closures for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft<IAutoMovieGarmentDeclaration.Formula>,
    style?: IStyle,
  ): IAutoMovieGarmentDeclaration {
    return declareShirt(location, params, style);
  }
}

