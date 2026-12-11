import type {
  IAutoMovieScheduleError,
  IAutoMovieScheduleSite,
} from "@automovie/interface";

type Props = Pick<IAutoMovieScheduleError, "code" | "value"> &
  Partial<Pick<IAutoMovieScheduleError, "subject" | "capability" | "of" | "alternatives">>;

/** Unwind an unfinished placement to the nearest schedule boundary. */
export class AutoMovieEngineScheduleError {
  /** Which check failed. */
  public readonly code: IAutoMovieScheduleError.Code;

  /** The subject of the intent being placed, when the failure belongs to one. */
  public readonly subject: string | undefined;

  /** The capability of that intent. */
  public readonly capability: string | undefined;

  /**
   * The anchor or cue track the composition named, when the failure is about
   * one.
   */
  public readonly of: string | undefined;

  /**
   * The name or number that failed: the anchor, the event, the index, the
   * share.
   */
  public readonly value: string | number;

  /**
   * What would have been accepted in its place: the anchors and tracks placed,
   * or the events of the one named. Empty when no list applies.
   */
  public readonly alternatives: readonly string[];

  /**
   * A schedule error.
   *
   * @param reason The sentence for a reader.
   * @param props The same facts as fields.
   */
  public constructor(
    private readonly reason: string,
    props: Props,
  ) {
    this.code = props.code;
    this.subject = props.subject;
    this.capability = props.capability;
    this.of = props.of;
    this.value = props.value;
    this.alternatives = props.alternatives ?? [];
  }

  /** Describe the placement after its authored site is known. */
  public describe(site: IAutoMovieScheduleSite): IAutoMovieScheduleError {
    const choices: string = this.alternatives.join(", ");
    return {
      domain: "constraint",
      kind: this.code === "index" ? "range" : "temporal",
      severity: "error",
      cause: "schedule",
      path: `placements[${site.slot}].${this.code}`,
      code: this.code,
      value: this.value,
      expected: choices === "" ? "an admissible reference or placement value" : choices,
      reason: this.reason,
      fix: choices === ""
        ? "Correct the named placement input."
        : `Choose an available value from ${choices}.`,
      location: {
        filmTime: site.start,
        ...(this.subject === undefined ? {} : { subject: this.subject }),
      },
      ...(this.subject === undefined ? {} : { subject: this.subject }),
      ...(this.capability === undefined ? {} : { capability: this.capability }),
      ...(this.of === undefined ? {} : { of: this.of }),
      alternatives: this.alternatives,
      site,
    };
  }
}
