import type { IPchipField } from "../../internal/curve-interpolation/IPchipField";
import { preparePchipField } from "../../internal/curve-interpolation/preparePchipField";
import { readPchipFieldAt } from "../../internal/curve-interpolation/readPchipFieldAt";

/**
 * Componentwise Fritsch–Butland interpolation in one caller-defined coordinate
 * chart. Supports are cloned and frozen; supplied slopes can overshoot.
 */
export class AutoMovieGeometryPchipField64 {
  /**
   * Local [cubic, quadratic, derivative, value] powers by interval and
   * component.
   */
  public readonly coefficients: number[][][];

  /** Station derivatives in component units per coordinate unit. */
  public readonly derivatives: number[][];

  /** Owned support snapshots, independent of caller mutation. */
  public readonly x: readonly number[];

  /** Deeply copied component rows used to resolve the owned field. */
  public readonly y: readonly (readonly number[])[];

  /**
   * Build a field from finite increasing supports with equal nonempty component
   * rows. Coordinate and value arrays are cloned and frozen. Supplied slopes
   * are copied. Invalid supports, slopes and powers throw.
   */
  public constructor(
    /** Increasing coordinates in one caller-owned chart. */
    x: readonly number[],
    /** Finite component rows in corresponding order. */
    y: readonly (readonly number[])[],
    derivatives?: AutoMovieGeometryPchipField64.Derivatives,
  ) {
    this.x = Object.freeze(Array.from(x));
    this.y = Object.freeze(
      y.map((row: readonly number[]): readonly number[] =>
        Object.freeze(Array.from(row)),
      ),
    );
    const field: IPchipField = preparePchipField(this.x, this.y, derivatives);
    this.derivatives = field.derivatives;
    this.coefficients = field.coefficients;
  }

  /**
   * Evaluate values (false/0), first derivatives (true/1) or second derivatives
   * (2). Interior knots choose the right interval. Queries beyond the support
   * extrapolate the closest polynomial.
   */
  public at(value: number, derivative: boolean | 0 | 1 | 2 = false): number[] {
    const order: 0 | 1 | 2 = derivative === 2 ? 2 : derivative ? 1 : 0;
    return readPchipFieldAt(this.x, this.coefficients, value, order);
  }
}

/** Construction-time slope overrides for the componentwise field. */
export namespace AutoMovieGeometryPchipField64 {
  /** Endpoint slopes in component units per coordinate unit. */
  export interface IEndpointDerivatives {
    /** Discriminator of endpoint-only overrides. */
    type: "endpoints";

    /** Optional slope row for the first station. */
    start?: readonly number[];

    /** Optional slope row for the last station. */
    end?: readonly number[];
  }

  /** One slope row per station, in component units per coordinate unit. */
  export interface IStationDerivatives {
    /** Discriminator of per-station overrides. */
    type: "stations";

    /** Slope rows in station order, one per station. */
    rows: readonly (readonly number[])[];
  }

  /**
   * One slope row per station or selected endpoint rows. Each row follows
   * component order. An omitted endpoint keeps its Fritsch–Butland seed.
   */
  export type Derivatives = IStationDerivatives | IEndpointDerivatives;
}
