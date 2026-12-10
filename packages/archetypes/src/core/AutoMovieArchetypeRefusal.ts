import type { IAutoMovieArchetypeError, IAutoMovieError } from "@automovie/interface";

import { describeArchetypeFeasibility } from "../internal/seeded-parameters/describeArchetypeFeasibility";
import { formatArchetypeRefusal } from "../internal/seeded-parameters/formatArchetypeRefusal";

/**
 * Reports why an archetype could not accept a requested value or contact.
 *
 * Read `archetype`, `kind`, `axis`, `value`, `feasible`, `reason` and `fix`
 * when handling the error. The message presents these facts for an author.
 */
export class AutoMovieArchetypeRefusal extends Error implements IAutoMovieArchetypeError {
  /** The public diagnostic domain. */
  public readonly domain: IAutoMovieArchetypeError["domain"] = "archetype";

  /** A refused request could not produce its intended result. */
  public readonly severity = "error" as const;

  /** Category of the failed request. */
  public readonly kind: IAutoMovieArchetypeError.Kind;

  /** Producer name reported by the operation that refused the request. */
  public readonly archetype: string;

  /** Parameter, dimension or contact axis that failed admission. */
  public readonly axis: string;

  /** The authoring path equals the named failing axis. */
  public readonly path: string;

  /** Value received by the refusing operation. */
  public readonly value: unknown;

  /**
   * Accepted numeric range or alternatives. Null indicates no set was supplied.
   */
  public readonly feasible: IAutoMovieError.IFeasible | null;

  /** Human-readable admission condition or feasible values. */
  public readonly expected: string;

  /** Explanation of the failed admission condition. */
  public readonly reason: string;

  /** A change that lets the author recover or choose another request. */
  public readonly fix: string;

  /**
   * Create a refusal with structured fields and a readable message.
   *
   * @param props Facts supplied by the operation that refused the request.
   */
  public constructor(props: AutoMovieArchetypeRefusal.IProps) {
    const feasible: IAutoMovieError.IFeasible | null =
      props.feasible ?? null;
    const description: string | null =
      feasible === null ? null : describeArchetypeFeasibility(feasible);
    super(formatArchetypeRefusal(props, description));
    this.name = "AutoMovieArchetypeRefusal";
    this.kind = props.kind;
    this.archetype = props.archetype;
    this.axis = props.axis;
    this.path = props.axis;
    this.value = props.value;
    this.feasible = feasible;
    this.expected = description ?? props.reason;
    this.reason = props.reason;
    this.fix = props.fix;
  }

  /**
   * Format a feasible range or alternatives for an author.
   *
   * @param feasible Range with optional bounds or list of accepted values.
   * @returns Text such as `0.38 to 0.56 m`, `at least 1`, a list of names,
   *   `any` for an unbounded range or `none` for an empty list.
   */
  public static describe(feasible: IAutoMovieError.IFeasible): string {
    return describeArchetypeFeasibility(feasible);
  }
}

/** Categories and recovery information for structured archetype refusals. */
export namespace AutoMovieArchetypeRefusal {
  /** Facts supplied by the operation that defines an archetype refusal. */
  export interface IProps {
    /** Category of failed operation. */
    kind: IAutoMovieArchetypeError.Kind;

    /** Producer name for the refused request. */
    archetype: string;

    /** Name of the input or contact axis that failed admission. */
    axis: string;

    /** Received value, including malformed data. */
    value: unknown;

    /** Optional accepted range or alternatives. */
    feasible?: IAutoMovieError.IFeasible | null;

    /** Condition that the request failed. */
    reason: string;

    /** Change the author can make to resolve the refusal. */
    fix: string;
  }
}
