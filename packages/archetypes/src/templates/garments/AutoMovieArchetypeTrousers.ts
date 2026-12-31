import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentSolid } from "@automovie/interface";
import { CHARLIE_POCKETS } from "../../internal/templates/garments/AutoMovieArchetypeTrousers/garment-pattern/CHARLIE_POCKETS";
import { TITAN_BLOCK } from "../../internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/TITAN_BLOCK";
import { declareTrousers } from "../../internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/declareTrousers";

/** Four quarters with a cut-on waistband and optional waist darts. All lengths are in metres. */
export namespace AutoMovieArchetypeTrousers {
  /**
   * Arcs from centre front or centre back to the side, one per body
   * quadrant. Give a section name instead to size the cut on a wearer.
   */
  export interface IQuarters {
    readonly frontLeft: number;
    readonly frontRight: number;
    readonly backLeft: number;
    readonly backRight: number;
  }

  /** One value for the front quarters and one for the back. */
  export interface IFaces {
    readonly front: number;
    readonly back: number;
  }

  /** A measured body section between the waist and the full seat. */
  export interface ILevel {
    /** Distance below the waist. */
    readonly drop: number;
    /** Skin arcs at this level. */
    readonly arcs: string | IQuarters;
    /** Signed addition to each arc. */
    readonly ease: IQuarters;
  }

  /**
   * A straight waist dart, sewn closed from the waistband to its apex. Its
   * intake shapes the quarter between the waist and the seat beyond what
   * the centre and side seams take.
   */
  export interface IDart<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    readonly quarter: keyof IQuarters;
    /** Open run between the legs at the waist. */
    readonly intake: Measure;
    /** Distance of the apex from the waist, square to it, above the full seat. */
    readonly depth: Measure;
    /** Distance along the waist from the centre seam to the dart's middle. */
    readonly centre: Measure;
    /**
     * Fold the dart only when its intake is positive; otherwise leave the waist
     * undarted without reporting a limit finding on this dart.
     */
    readonly optional?: boolean;
  }

  export interface ILeg<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Skin girth just below the fork. */
    readonly thigh: number;
    /** Least circumference ease at the thigh and the knee. */
    readonly ease: number;
    /** Distance from the fork to the knee along the thigh. */
    readonly knee: Measure;
    /** Skin girth at the knee. The finished knee adds `ease`. */
    readonly kneeGirth: number;
    /** Finished circumference of the leg opening. */
    readonly hem: number;
    /** Girth of the largest section that must pass the opening, such as the heel and instep. */
    readonly passage: number;
    /** Measured hem aperture, wearer spans and intervening layers for this leg. */
    readonly passageFit?: IAutoMovieGarmentDeclaration.IPassageFit;
    /** Finished length from the fork to this hem. */
    readonly inseam: Measure;
  }

  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    /** Rise, inseam and outseam. */
    readonly seam: number;
    readonly waist: number;
    readonly hem: number;
  }

  /**
   * The pairs of pockets, each named by its mouths. A number is the length of its bags in
   * metres, below the middle of a slanted mouth. False: none.
   */
  export interface IPockets {
    /**
     * Slanted mouths from the waistband to the side of the full seat, which end one seam
     * allowance before the side seam. True: each bag hangs down to the fork.
     */
    readonly front: boolean | number;
    /** Level mouths behind the seat. True: the bags are as long as the seat is below the waistband. */
    readonly back: boolean | number;
  }

  /**
   * Where the pockets' mouths lie and how they are made. Every figure of `front` and `back`
   * is a share of the straight line across the piece's waist.
   */
  export interface IMouths {
    readonly front: {
      /** Where the slanted mouth begins, from the side. */
      readonly side: number;
      /** How far the bag reaches past that point, of the way from there to the centre seam. */
      readonly bag: number;
    };
    readonly back: {
      /**
       * The mouth's middle from the centre seam. On trousers with a dart there it lies one
       * seam allowance below the dart's apex instead.
       */
      readonly centre: number;
      /** Its distance below the waist. A dart moves it down to one seam allowance below its apex. */
      readonly below: number;
      readonly width: number;
    };
    /**
     * The least cloth between a mouth or its bag and a dart, a seam or a hem, metres, and the
     * least width of the bag beside a dart. A wider seam allowance takes its place. A mouth for
     * which the piece has no cloth left is left out with a warning.
     *
     * @exclusiveMinimum 0
     */
    readonly clear: number;
    /**
     * How wide the slit stands open in its middle while the cloth lies flat, of its length.
     *
     * @exclusiveMinimum 0
     */
    readonly gap: number;
    /**
     * Cloths of the lip over which a hand goes in, turned once or more.
     *
     * @minimum 1
     */
    readonly plies: number;
  }

  /** Default placement and construction of the front and back pocket mouths. */
  export const MOUTHS: Readonly<IMouths> = CHARLIE_POCKETS;

  /**
   * The shares by which the quarters are drawn from the wearer's measures. An author
   * replaces a whole group, so a group that changes in part starts from the one of
   * {@link BLOCK}.
   */
  export interface IBlock {
    /** Reach of the fork past the centre line that places the leg's axis, of the seat. */
    readonly fork: number;
    /** The leg's axis, of the way from the outseam to that fork. */
    readonly grainline: number;
    /** The front's share of the leg's girth. The back takes the rest. */
    readonly leg: number;
    /** How far the side's corner of the waist stands above the centre's, of `depth`. */
    readonly raise: number;
    /** Height of the hip bone below the waist, of `depth`, where the front's side bows out. */
    readonly hips: number;
    /** The seam down the centre from the waist to the fork. */
    readonly centre: { readonly front: ICentre; readonly back: ICentre };
  }

  /** The bend of a centre seam into the fork. */
  export interface ICentre {
    /** Where the straight part ends, of the way from the waist to the full seat. */
    readonly start: number;
    /** How far the bend reaches into the corner, from both its ends. */
    readonly bend: number;
    /** Degrees the seam rises from the fork. */
    readonly angle: number;
  }

  /** Default proportions of the trouser block. */
  export const BLOCK: Readonly<IBlock> = TITAN_BLOCK;

  /** How many cloths lie on each other along an edge. */
  export interface IPlies {
    readonly waist: number;
    /** Each lip of the fly. */
    readonly fly: number;
    readonly hem: number;
  }

  export interface IParams<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Pockets a hand can go into. */
    readonly pockets: IPockets;
    /** The author's own places of the pockets in place of those of {@link MOUTHS}. */
    readonly mouths?: { readonly [Pair in keyof IMouths]?: Partial<IMouths[Pair]> };
    /** The author's own shares in place of those of {@link BLOCK}. */
    readonly block?: Partial<IBlock>;
    /** Cloths that differ from two at the waist and the fly and three at a hem turned twice. */
    readonly plies?: Partial<IPlies>;
    /**
     * Areal density of the cloth in kg/m².
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the cloth besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /** Skin arcs at the supported waist. */
    readonly waist: string | IQuarters;
    /** Signed addition to each sewn waist arc. */
    readonly waistEase: IQuarters;
    /** Skin arcs at the full seat. */
    readonly seat: string | IQuarters;
    /** Signed addition to each seat arc. */
    readonly seatEase: IQuarters;
    /**
     * Sections between the waist and the full seat in increasing drop, such
     * as the abdomen. The widest one governs the seat, and trousers that are
     * still too narrow at another are reported.
     */
    readonly levels: readonly ILevel[];
    /** At most one dart per quarter, typically one in each back quarter. */
    readonly darts: readonly IDart<Measure>[];
    /** Skin arcs from the centre front and centre back waist to the fork point. */
    readonly crotch: IFaces;
    /** Signed addition to each crotch arc. */
    readonly crotchEase: IFaces;
    /** Horizontal take-up of each centre seam between waist and seat. */
    readonly centre: IFaces;
    /** Waist to fork, including the cut-on band. */
    readonly rise: number;
    /** Depth of the cut-on waistband, which the wearer's waist holds. */
    readonly band: number;
    /** Waist to full seat, between band and fork. */
    readonly depth: number;
    /**
     * Length of the skin down the side from the waist to the full seat. The outseam is
     * as long there. Absent: the side's corner of the waist stands above the centre's by
     * the block's average share of `depth`.
     */
    readonly side?: number;
    /**
     * Teeth or buttons of a fly that opens the straight upper part of the front's centre
     * seam, as shares of the way up from the bend of the crotch to the waist, between 0
     * and 1, each above the last. The dressing fastens them as `fly.0`, `fly.1` and so on,
     * and the waist above them as `fly.waist`. Absent: the seam is sewn up to the waist.
     */
    readonly fly?: readonly number[];
    /**
     * The button of the waistband over a fly, in the frame of the site `waistButton`: `+X`
     * down the edge, `+Y` away from the left front and `+Z` out of it. Absent: an estimated
     * metal disc 17 mm wide.
     */
    readonly button?: IAutoMovieGarmentSolid.IBody;
    /**
     * The slider of a fly with teeth, in the like frame of the site `zipPull`. Null: the fly
     * has a `button` at each station instead. Absent: an estimated metal one with a pull 30 mm
     * long.
     */
    readonly slider?: IAutoMovieGarmentSolid.IBody | null;
    readonly left: ILeg<Measure>;
    readonly right: ILeg<Measure>;
    readonly allowance: IAllowance;
    /**
     * Straight pieces each curve and each half hem is drawn with.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * Trousers to be worn need one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  export interface IBlockOptions {
    /** Prefix local names for repeated use. */
    readonly id?: string;
    /** Sew the waist to an upper block. The fly then ends below the waist seam. */
    readonly attachedWaist?: boolean;
    /**
     * With `attachedWaist`, give the waist height in metres relative to the
     * support as a formula, such as the upper block's `"top.hemLevel"` figure.
     * The waist stays at the support origin if omitted or unattached.
     */
    readonly waistY?: IAutoMovieGarmentDeclaration.Formula;
  }

  /** Each waist port follows its mirrored or unmirrored panel around closed darts. */
  export function block(
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
    options?: IBlockOptions,
  ): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareTrousers(params, options);
  }

  /**
   * Declare the trousers, each quarter from its own arcs.
   *
   * The forks go round the eased thigh, the waist tilts until the centre seams are as
   * long as the crotch arcs, and the side stands as high as its own skin is long. The back takes more of the leg's girth than the front, and both of its
   * seams are as long as the front's. A dart adds its intake to the cut waist, so
   * the sewn waist keeps the arcs.
   *
   * Hands find the sites `frontWaistband`, `leftHem`, `rightHem` and the pockets
   * `frontLeftPocket`, `frontRightPocket`, `backLeftPocket` and
   * `backRightPocket`. A fly has its button at `waistButton` and its slider at `zipPull`, or
   * without a slider its buttons at `flyButton0` and so on up.
   *
   * @param params The wearer's measures with the trousers' signed ease.
   * @returns The four quarters, darts and seam constraints for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
  ): IAutoMovieGarmentDeclaration {
    return AutoMovieArchetypeGarmentDraft.draft(location, {
      id: "trousers",
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [block(params)],
    });
  }
}
