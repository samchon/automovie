import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentDraft } from "../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration, IAutoMovieGarmentFabric, IAutoMovieGarmentSection, IAutoMovieGarmentSolid } from "@automovie/interface";
import { CHARLIE_POCKETS } from "../../internal/templates/garments/AutoMovieArchetypeSkirt/garment-pattern/CHARLIE_POCKETS";
import { SKIRT_BLOCK } from "../../internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/SKIRT_BLOCK";
import { declareSkirt } from "../../internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirt";
import { declareSkirtFromSections } from "../../internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirtFromSections";
import type { AutoMovieArchetypeTrousers } from "./AutoMovieArchetypeTrousers";

/** Unlined flared panels held at the waist, in metres, `+Y` up. */
export namespace AutoMovieArchetypeSkirt {
  /** Independent finished arcs including ease, measured from centre to side. */
  export interface IQuarter {
    /** Sewn waist arc. */
    readonly waist: number;
    /** Hip arc before the curved side continues to flare to the hem. */
    readonly hip: number;
    /** Distance along the waist from the panel centre to the dart's middle. */
    readonly centre: number;
    /**
     * Distance of the dart's apex from the front's waist, square to it. The back
     * rises above that by what {@link IBlock.back} makes it longer.
     */
    readonly depth: number;
  }

  /** Add signed ease per measured arc before distributing dart intake. */
  export interface IShaping {
    readonly waistEase: number;
    readonly hipEase: number;
    readonly centre: number;
    readonly depth: number;
  }

  /** Styles retain separate ease and dart placement on the four body quadrants. */
  export interface IStyle {
    readonly frontLeft: IShaping;
    readonly frontRight: IShaping;
    readonly backLeft: IShaping;
    readonly backRight: IShaping;
    readonly length: number;
    readonly inclination: number;
    readonly flare: number;
    readonly lowAngle: number;
    readonly density: number;
    /** What was measured of the cloth, as {@link IDraft.fabric}. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /** Straight pieces of each curve, as {@link IDraft.segments}. */
    readonly segments?: number;
    readonly spacing: number;
    readonly allowances: IAllowances;
    /** Absent: no pockets. */
    readonly pockets?: IPockets;
    /**
     * Additional controlling sections between band and hem. The widest governs
     * each quarter's hip, and a skirt that is still too narrow at another is
     * reported.
     */
    readonly profile?: readonly IStation[];
    /** The author's own figures in place of those of {@link BLOCK}. */
    readonly block?: Partial<IBlock>;
    /** Where the pockets lie, as {@link IDraft.mouths}. */
    readonly mouths?: AutoMovieArchetypeTrousers.IParams["mouths"];
    /** Teeth of a zip in the left side, as {@link IDraft.zip}. */
    readonly zip?: readonly number[];
    /** The slider of the zip, as {@link IDraft.slider}. */
    readonly slider?: IAutoMovieGarmentSolid.IBody;
  }

  /** Minimum signed ease in metres relative to each observed skin arc. */
  export interface IStation {
    readonly section: string | IAutoMovieGarmentSection;
    readonly ease: Omit<IAutoMovieGarmentSection, "center">;
  }

  /** Offsets in metres from the stitch lines to the cut lines. */
  export interface IAllowances {
    readonly seam: number;
    readonly hem: number;
    readonly waist: number;
  }

  /**
   * Length of the bags of each pair of pockets. A pair without it is absent. A bag that would
   * hang below the hem is sewn up one seam allowance above it, and a warning tells it.
   */
  export interface IPockets {
    /**
     * Slanted mouths from the waist to the side of the hip, which end one seam allowance
     * before the side seam. The bag is measured from the middle of its mouth.
     */
    readonly front?: number;
    /** Level mouths behind the hip. */
    readonly back?: number;
  }

  /** The proportions by which both panels are drawn from the arcs. */
  export interface IBlock {
    /** Length of the back from the hip to the waist, of the front's. */
    readonly back: number;
    /** How far the side's corner of the waist stands above the centre's, of `hipDrop`. */
    readonly raise: number;
    /**
     * Where each side bows most, between 0 and 1 of the straight way up: `above` from the
     * hip to the waist, and `below` from the hem to the hip.
     */
    readonly side: { readonly above: number; readonly below: number };
  }

  /** Default proportions of the fitted skirt block. */
  export const BLOCK: Readonly<IBlock> = SKIRT_BLOCK;

  /** Default placement and construction of the front and back pocket mouths. */
  export const MOUTHS: Readonly<AutoMovieArchetypeTrousers.IMouths> = CHARLIE_POCKETS;

  /** The same flare applies to both banks of each join. */
  export interface IDraft {
    readonly frontLeft: IQuarter;
    readonly frontRight: IQuarter;
    readonly backLeft: IQuarter;
    readonly backRight: IQuarter;
    /** Waist to hem. */
    readonly length: number;
    /** Waist to hip notch, above the hem and below all four apices. */
    readonly hipDrop: number;
    /**
     * Lean of each side from the hip in to the waist, in degrees: half of the body's hip
     * inclination. The run it gives is no more than the hip has over the waist, and what it
     * leaves goes to the dart.
     */
    readonly inclination: number;
    /**
     * Ratio of the hem's girth to the hip's; one keeps the side straight below the hip.
     */
    readonly flare: number;
    /**
     * Tilt of the hem across the panel in degrees, raising the right side and lowering the left.
     */
    readonly lowAngle: number;
    /** Kilograms per square metre of uncut cloth. */
    readonly density: number;
    /** What was measured of the cloth besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /**
     * Straight pieces each curve is drawn with. Absent: 8.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments?: number;
    /** Widest step of the cloth's mesh along the grain and across it. */
    readonly spacing: number;
    readonly allowances: IAllowances;
    /** Absent: no pockets. */
    readonly pockets?: IPockets;
    /** The author's own places of the pockets in place of those of {@link MOUTHS}. */
    readonly mouths?: AutoMovieArchetypeTrousers.IParams["mouths"];
    /** The author's own figures in place of those of {@link BLOCK}. */
    readonly block?: Partial<IBlock>;
    /**
     * Teeth of a zip that opens the left side from the hip notch to the waist, as shares
     * of the way up between 0 and 1, each above the last. The dressing fastens them as
     * `zip.0`, `zip.1` and so on, and the waist above them as `zip.waist`. Absent: the
     * side is sewn up, and only a waist that passes the hips lets the skirt be put on.
     */
    readonly zip?: readonly number[];
    /**
     * The slider sits at `zipPull`. Its `+X` points up the side at each tooth and toward
     * the centre at the free waist stop. Its `+Y` points away from the front and `+Z`
     * out of it. The default metal slider has an estimated 30 mm pull.
     */
    readonly slider?: IAutoMovieGarmentSolid.IBody;
  }

  /** Reference figures of another block for the waist or hip arcs. */
  export interface IBlockQuarter extends Omit<IQuarter, "waist" | "hip"> {
    readonly waist: IAutoMovieGarmentDeclaration.Formula;
    readonly hip: IAutoMovieGarmentDeclaration.Formula;
  }

  /** A numeric draft or one that reads figures declared earlier in the assembly. */
  export interface IBlockDraft extends Omit<
    IDraft, "frontLeft" | "frontRight" | "backLeft" | "backRight" | "hipDrop" | "spacing"
  > {
    readonly frontLeft: IBlockQuarter;
    readonly frontRight: IBlockQuarter;
    readonly backLeft: IBlockQuarter;
    readonly backRight: IBlockQuarter;
    readonly hipDrop: IAutoMovieGarmentDeclaration.Formula;
    readonly spacing?: number;
  }

  export interface IBlockOptions {
    /** Prefix local names for repeated use. */
    readonly id?: string;
    /** Leave the four waist quarters for sewing and omit the waist support. */
    readonly attachedWaist?: boolean;
    /** Height of the attached waist in the upper block's frame. Defaults to zero. */
    readonly waistY?: IAutoMovieGarmentDeclaration.Coordinate;
    /** Cloth for the skirt panels when it differs from the assembly's. */
    readonly fabric?: IAutoMovieGarmentFabric;
  }

  /** Join each `waist.<quarter>` port to its upper counterpart with Garment.join. */
  export function block(input: IBlockDraft, options?: IBlockOptions): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareSkirt(input, options);
  }

  /**
   * Declare a skirt from its finished arcs. Its waist is the opening a support
   * holds, whether a hanger or a wearer.
   *
   * Hands find the sites `frontWaistband`, `leftHem` and `rightHem`, and with
   * pockets `frontLeftPocket`, `frontRightPocket`, `backLeftPocket` and
   * `backRightPocket`. A zip has its slider at `zipPull`, below the first tooth.
   *
   * @param input The finished arcs of each quarter and the style's measures.
   * @returns The panel and dart declarations for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    input: IDraft,
  ): IAutoMovieGarmentDeclaration {
    return AutoMovieArchetypeGarmentDraft.draft(location, {
      id: "skirt",
      density: input.density,
      fabric: input.fabric,
      spacing: input.spacing,
      parts: [block(input)],
    });
  }

  /**
   * Declare a skirt for two level sections of one wearer in the same frame. The
   * measured split is kept even when the left and right totals differ.
   *
   * @param waist Waist section name or independent drafting measurements.
   * @param hip Hip section name or independent drafting measurements.
   * @param style The signed ease, darts and length of the skirt.
   * @returns The panel declarations with the measured quarters and style.
   */
  export function fromSections(
    location: IAutoMovieCompilerLocation | undefined,
    waist: string | IAutoMovieGarmentSection,
    hip: string | IAutoMovieGarmentSection,
    style: IStyle,
  ): IAutoMovieGarmentDeclaration {
    return declareSkirtFromSections(location, waist, hip, style);
  }
}
