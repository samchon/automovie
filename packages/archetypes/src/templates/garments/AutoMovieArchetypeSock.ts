import type { IAutoMovieCompilerLocation, IAutoMovieGarmentDeclaration } from "@automovie/interface";
import { declareSock } from "../../internal/templates/garments/AutoMovieArchetypeSock/garment-sock/declareSock";

/**
 * Sock of two equal halves that are sewn together along the profile of the foot
 * and the leg. It fits either foot. All lengths are in metres.
 */
export namespace AutoMovieArchetypeSock {
  /** A leg section above the ankle, before the cuff. */
  export interface ILevel<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    readonly height: Measure;
    readonly girth: Measure;
  }

  export interface IBand {
    /** Included in the finished leg height. */
    readonly height: number;
    readonly fabric: NonNullable<IAutoMovieGarmentDeclaration.IPiece["fabric"]>;
    readonly plies?: number;
  }

  /** A sewn guard on each face, centred at half the flat foot height. */
  export interface IGuard extends Omit<IBand, "height"> {
    /** Inset from the heel or toe end of the chart. */
    readonly inset: number;
    readonly width: number;
    readonly height: number;
  }

  /** Cut-line offsets from the stitch line. */
  export interface IAllowance {
    readonly seam: number;
    /** The rim of the cuff. */
    readonly cuff: number;
  }

  /**
   * Finished dimensions. A knit is cut smaller than the leg it stretches over.
   *
   * @template Measure A number, or a formula over the wearer's sections and joints.
   */
  export interface IParams<
    Measure extends IAutoMovieGarmentDeclaration.Formula = number,
  > {
    /** Footless ends at the ankle. Open toe ends where the toe round begins. */
    readonly style?: "closed" | "openToe" | "footless";
    /** Ordered upward from the ankle. */
    readonly profile?: readonly ILevel<Measure>[];
    readonly band?: IBand;
    /** Check `cuff`, the footless `ankle` or the open `toe` in the selected cut. */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
    readonly heelGuard?: IGuard;
    readonly toeGuard?: IGuard;
    /** Circumference round the ball of the foot. */
    readonly foot: Measure;
    /** Smallest circumference above the ankle bones. */
    readonly ankle: Measure;
    /** Circumference of the cuff. */
    readonly cuff: Measure;
    /** Heel to toe. */
    readonly length: Measure;
    /** Sole to the level of `ankle`. */
    readonly ankleHeight: Measure;
    /** Sole to the rim of the cuff. */
    readonly height: Measure;
    /**
     * How far the heel's round reaches along the sole and up the back. Absent: a quarter
     * of `foot`, half as high as the flat foot.
     */
    readonly heel?: Measure;
    /** How far the toe's round reaches back from the tip. Absent: a quarter of `foot`. */
    readonly toe?: Measure;
    /**
     * How far the back of the leg stands forward of the heel, which gives a turned heel
     * its pouch. Absent or zero: the back falls straight into the heel.
     *
     * @minimum 0
     */
    readonly pouch?: number;
    readonly allowance: IAllowance;
    /**
     * Mass per square metre of the fabric.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;
    /** What was measured of the fabric besides its density, by which it hangs and folds. */
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    /**
     * Straight pieces each curve is drawn with.
     *
     * @type uint32
     * @minimum 2
     * @maximum 4096
     */
    readonly segments: number;
    /**
     * Widest step between neighbouring vertices along the sewn outlines, metres.
     * A sock to be worn needs one fine enough to fold. Absent, the pieces keep
     * only the vertices of their outlines.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;
  }

  /**
   * Declare one sock, toe toward `+Z`, held at its cuff.
   *
   * Hands hook `leftCuff` and `rightCuff` on either side of the `mouth` socket.
   * The closed and open-toe cuts also expose the `heel` and `toe` grips.
   *
   * @param params The finished dimensions, in metres or read from the wearer.
   * @returns The sock's halves, seam and sites for the cut.
   */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams<IAutoMovieGarmentDeclaration.Formula>,
  ): IAutoMovieGarmentDeclaration {
    return declareSock(location, params);
  }
}
