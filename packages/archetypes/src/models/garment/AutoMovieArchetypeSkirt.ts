import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSection,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareSkirt } from "../../internal/garment-skirt/declareSkirt";
import { declareSkirtFromSections } from "../../internal/garment-skirt/declareSkirtFromSections";

/**
 * Unlined flared panels held at the waist, in metres, `+Y` up, drafted as the
 * fitted skirt of GarmentCode (MIT),
 * https://github.com/maria-korosteleva/GarmentCode.
 */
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
     * rises a twentieth of `hipDrop` above that.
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
    readonly spacing: number;
    readonly allowances?: IAllowances;
    /**
     * Additional controlling sections between band and hem. The widest governs
     * each quarter's hip, and a skirt that is still too narrow at another is
     * refused.
     */
    readonly profile?: readonly IStation[];
  }

  /** Minimum signed ease in metres relative to each observed skin arc. */
  export interface IStation {
    readonly section: IAutoMovieGarmentSection;
    readonly ease: Omit<IAutoMovieGarmentSection, "center">;
  }

  /** Offsets in metres from the stitch lines to the cut lines. */
  export interface IAllowances {
    readonly seam: number;
    readonly hem: number;
    readonly waist: number;
  }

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
     * Lean of each side from the hip in to the waist, in degrees: half of the
     * body's hip inclination, as `_hip_inclination` of GarmentCode's
     * `body_params.py`. The run it gives is no more than the hip has over the
     * waist, and what it leaves goes to the dart.
     */
    readonly inclination: number;
    /**
     * Ratio of the hem's girth to the hip's, as `flare` of GarmentCode's
     * pencil skirt; one keeps the side straight below the hip.
     */
    readonly flare: number;
    /**
     * Tilt of the hem across the panel in degrees, as `low_angle` of
     * GarmentCode's pencil skirt, raising the right side and lowering the left.
     */
    readonly lowAngle: number;
    /** Kilograms per square metre of uncut cloth. */
    readonly density: number;
    /** Widest step of the cloth's mesh along the grain and across it. */
    readonly spacing: number;
    readonly allowances?: IAllowances;
  }

  /**
   * Cut a skirt from its finished arcs. Its waist is the opening a support
   * holds, whether a hanger or a wearer.
   *
   * @param input The finished arcs of each quarter and the style's measures.
   * @returns The cut, ready for a support, or every finding on the measures.
   */
  export function draft(
    input: IDraft,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
    return AutoMovieCoreGarmentCompiler.cut(declareSkirt(input));
  }

  /**
   * Cut a skirt for two level sections of one wearer in the same frame. The
   * measured split is kept even when the left and right totals differ.
   *
   * @param waist The wearer's skin arcs at the waist.
   * @param hip The skin arcs at the hip.
   * @param style The signed ease, darts and length of the skirt.
   * @returns The cut, or every finding on the sections and the style.
   */
  export function fromSections(
    waist: IAutoMovieGarmentSection,
    hip: IAutoMovieGarmentSection,
    style: IStyle,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
    return AutoMovieCoreGarmentCompiler.cut(
      declareSkirtFromSections(waist, hip, style),
    );
  }
}
