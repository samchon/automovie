import { AutoMovieArchetypeRefusal } from "../AutoMovieArchetypeRefusal";

/*
 * Clock admission shared by mechanism tracks and their recoil consumer.
 */
export namespace ArchetypeTrackTime {
  /*
   * Admit positive duration and a representably later end.
   * Parameter archetype: The consumer's refusal name.
   * Parameter start: Finite film start, including negative seconds.
   * Parameter seconds: Finite positive duration, seconds.
   * Returns: The finite end strictly later than start.
   * At seconds for invalid duration or
   * start for unsupported interval.
   */
  export function end(
    archetype: string,
    start: number,
    seconds: number,
  ): number {
    if (seconds <= 0)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: "seconds",
        value: seconds,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
        reason: "a mechanism track needs a positive duration",
        fix: "give a positive duration in seconds",
      });
    const result: number = start + seconds;
    // A duration below the start's resolution rounds away, leaving no later end.
    if (result <= start)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: "start",
        value: start,
        feasible: null,
        reason: "a mechanism needs a representably later end",
        fix: "choose a start at which the duration remains representable",
      });
    return result;
  }

  /*
   * Read held elapsed time without subtracting outside the admitted interval.
   * Parameter sample: Film sample seconds; an infinite sample holds an end.
   * Parameter start: Admitted start.
   * Parameter end: Admitted end.
   * Parameter seconds: Admitted positive duration.
   * Returns: Zero before start, duration after end, or interior elapsed time.
   */
  export function elapsed(
    sample: number,
    start: number,
    end: number,
    seconds: number,
  ): number {
    if (sample <= start) return 0;
    if (sample >= end) return seconds;
    return sample - start;
  }

  /*
   * Exact rounding residual of an admitted start+duration sum.
   * Parameter start: Admitted start.
   * Parameter seconds: Admitted positive duration.
   * Parameter end: Their admitted rounded sum.
   * Returns: The low part of the exact sum, seconds.
   */
  export function roundingError(
    start: number,
    seconds: number,
    end: number,
  ): number {
    const a: number = Math.abs(start) >= Math.abs(seconds) ? start : seconds;
    const b: number = a === start ? seconds : start;
    return b - (end - a);
  }

  /*
   * Place a crossing from its nearer time endpoint without collapsing an
   * interior event.
   * Parameter archetype: The consumer's refusal name.
   * Parameter start: Admitted start.
   * Parameter end: Admitted end.
   * Parameter seconds: Admitted duration.
   * Parameter offset: Seconds from the selected endpoint.
   * Parameter fromEnd: Offset is backward from end when true, forward from start
   * otherwise.
   * Parameter error: Prepared end residual for backward offsets.
   * Returns: A held endpoint or a representably interior finite instant.
   * For unsupported offset or interior
   * clock resolution.
   */
  export function instant(
    archetype: string,
    start: number,
    end: number,
    seconds: number,
    offset: number,
    fromEnd: boolean = false,
    error: number = 0,
  ): number {
    const result: number =
      offset === 0
        ? fromEnd
          ? end
          : start
        : offset === seconds
          ? fromEnd
            ? start
            : end
          : fromEnd
            ? end + (error - offset)
            : start + offset;
    if (
      offset < 0 ||
      offset > seconds ||
      (offset !== 0 && offset !== seconds && (result <= start || result >= end))
    )
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: "launch",
        value: offset,
        feasible: null,
        reason:
          "the event has no representable instant inside the film interval",
        fix: "use a clock interval that can represent the crossing instant",
      });
    return result;
  }
}
