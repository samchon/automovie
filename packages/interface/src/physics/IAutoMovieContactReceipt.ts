import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One contact episode, shared by geometric measurements and solved performance.
 *
 * Times are film seconds and points are world metres. A geometry-only result
 * carries null impulse; the solver supplies completed-step measurements, so a
 * reader must select samples no later than its inspection time. The receipt
 * records what its producer measured rather than certifying continuous contact
 * between samples. Episode aggregation and physical contact sampling own these
 * values; this data type performs no admission.
 */
export interface IAutoMovieContactReceipt {
  /** Unique stable episode id. */
  id: string;
  /** Actual receipt source; geometric receipts never assert a solved impulse. */
  source: "geometric" | "solver";
  /** Film second of first contact. */
  start: number;
  /** Film second of final contact in this episode. */
  end: number;
  /** Actor, bone and shape of the first collider. */
  a: IAutoMovieContactReceipt.IA;
  /** Actor, bone and shape of the second collider. */
  b: IAutoMovieContactReceipt["a"];
  /** World contact point, metres. */
  point: IAutoMovieVector3;
  /** Unit world normal directed from a toward b. */
  normal: IAutoMovieVector3;
  /** Accumulated normal impulse, N s; null for geometry-only measurement. */
  impulse: number | null;
  /**
   * Most negative measured signed separation, metres. Explicit geometric
   * distance queries may return a positive gap; it never qualifies as contact
   * or spawns an impact.
   */
  separation: number;
  /** Peak compression, metres, for the provider's local appearance response. */
  compression: number;
  /**
   * Solver-only completed-step measurements; geometric receipts omit these or
   * retain an empty list. An earlier inspection never reads a later impulse.
   */
  samples?: IAutoMovieContactReceipt.ISample[];
}

/** Named shapes of `IAutoMovieContactReceipt`. */
export namespace IAutoMovieContactReceipt {
  /** The `a` of `IAutoMovieContactReceipt`. */
  export interface IA {
    /** Physical body identity in the producing scene. */
    body: string;

    /** Collider's segment bone identity. */
    bone: string;

    /** Collider identity within that segment. */
    shape: string;

    /** Physical material identity in that body's profile. */
    material: string;
  }

  /**
   * The `appliedImpulse` of one element of `samples` of
   * `IAutoMovieContactReceipt`.
   */
  export interface ISampleAppliedImpulse {
    /** Impulse delivered to side a, newton seconds. */
    a: number;

    /** Impulse delivered to side b, newton seconds. */
    b: number;
  }

  /** The compliant component of a completed sample, before mixing rigid witnesses. */
  export interface ICompliantSample {
    /** World application point of the compliant impulse. */
    point: IAutoMovieVector3;
    /** Unit world normal from the receipt's side a toward side b. */
    normal: IAutoMovieVector3;
    /** Least signed separation of its compliant surfaces, metres. */
    separation: number;
    /** Normal impulse transferred by the compliant solver to each side, N s. */
    appliedImpulse: ISampleAppliedImpulse;
  }

  /** One element of `samples` of `IAutoMovieContactReceipt`. */
  export interface ISample {
    /** Completed fixed-step second. */
    start: number;
    /** Step end, used to convert impulse to mean force. */
    end: number;
    /** This step's normal impulse, N s. */
    impulse: number;
    /**
     * Normal impulse actually transferred to each canonical side after explicit
     * response gain. Omission identifies a direct solver manifold measurement;
     * compliant-solver support requires this authority explicitly.
     */
    appliedImpulse?: IAutoMovieContactReceipt.ISampleAppliedImpulse;
    /** The compliant solver's contribution when a sample has one. */
    compliant?: IAutoMovieContactReceipt.ICompliantSample;
    /** This step's world application point. */
    point: IAutoMovieVector3;
    /** This step's normal from a toward b. */
    normal: IAutoMovieVector3;
    /** This step's signed surface separation, metres. */
    separation: number;
    /** This step's surface compression, metres. */
    compression: number;
  }
}
