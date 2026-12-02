import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { motionClock } from "../../compose/internal/motionClock";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { stretchHoldInputs } from "./stretchHoldInputs";

/*
 * A standing stretch holds one material pose between the two movement phases.
 * Preserve the original grid cells straddling arrival and release. Only
 * complete grid intervals inside the hold collapse onto a single contact
 * event.
 */
export namespace stretchHoldClock {
  /*
   * A stretch clock with its hold collapsed (`compress`).
   */
  export interface ICompressed {
    /*
     * The hold's first whole grid second, between arrival and release.
     */
    start: number;

    /*
     * Its last whole grid second.
     */
    end: number;

    /*
     * The compressed second of an original one.
     */
    collapse: (t: number) => number;

    /*
     * The clock with every instant at its compressed second.
     */
    clock: IAutoMovieMotionClock;
  }

  /*
   * Collapse the whole grid intervals of a stretch's hold onto its first one:
   * the grid cells straddling `reachEnd` and `release` are kept, every second
   * from the first whole grid second inside the hold to the last reads that
   * first one, and every second after reads the collapsed length earlier.
   * Parameter clock: The stretch's clock.
   * Parameter step: The grid's spacing, seconds.
   * Returns: The collapse, or none when no whole grid interval lies inside the
   * hold.
   */
  export function compress(
    clock: IAutoMovieMotionClock,
    step: number,
  ): ICompressed | undefined {
    const from: number = Math.ceil(clock.time("reachEnd") / step);
    const to: number = Math.floor(clock.time("release") / step);
    if (from >= to) return undefined;
    const start: number = from * step;
    const end: number = to * step;
    const removed: number = (to - from) * step;
    function collapse(t: number): number {
      return t <= start ? t : t <= end ? start : t - removed;
    }
    return {
      start,
      end,
      collapse,
      clock: motionClock(
        collapse(clock.end),
        clock.instants.map(
          (
            instant: IAutoMovieMotionClockInstant,
          ): IAutoMovieMotionClockInstant => ({
            name: instant.name,
            time: collapse(instant.time),
          }),
        ),
      ),
    };
  }

  /*
   * Issue an ordinary plan and its bounded internal phase clock for a bare
   * standing stretch.
   */
  export function plan(
    context: Context,
    clock: IAutoMovieMotionClock,
    build: Build,
  ): IAutoMovieMotionHumanActionPlan {
    const original: IAutoMovieMotionHumanActionPlan = build(clock, false);
    const held: ICompressed | undefined = compress(
      clock,
      HUMAN_ARM_TRAJECTORY_STEP,
    );
    if (held === undefined) return original;
    if (!stretchHoldInputs(context) || context.params.kind === "neckSide")
      return original;
    const { start, end, collapse }: ICompressed = held;
    const compact: IAutoMovieMotionHumanActionPlan = build(held.clock, true);
    const actual: Reader = original.posture;
    const hold: Reader = (t, projection, evaluation) =>
      projection !== undefined && projection !== context.body.projection
        ? actual(t, projection, evaluation)
        : compact.posture(collapse(t), projection, evaluation);

    // A raw read without an outside solver sees this law's unlayered posture.
    // The display separately proves the absence of interacting motion layers.
    const raw: Reader = (t, projection, evaluation) =>
      projection === undefined
        ? hold(t, projection, evaluation)
        : actual(t, projection, evaluation);
    const planned: IAutoMovieMotionHumanActionPlan = {
      ...original,
      posture: raw,
    };
    HumanPreparedPlayback.attach(planned, context.body, {
      mode: "bare-posture",
      phases: [
        {
          start: 0,
          end: clock.end,
          sample: (
            ...args: Parameters<Reader>
          ): IAutoMovieMotionHumanPlayback.ISample => ({
            posture: hold(...args),
          }),
        },
      ],
    });
    const window: readonly [number, number] = [start, end];
    Object.defineProperty(planned, "still", {
      configurable: true,
      get: (): readonly [number, number] | undefined =>
        HumanPreparedPlayback.owns(planned, planned.posture)
          ? window
          : undefined,
      set: (value: IAutoMovieMotionHumanActionPlan["still"]): void => {
        Object.defineProperty(planned, "still", {
          configurable: true,
          enumerable: true,
          writable: true,
          value,
        });
      },
    });
    return planned;
  }
}
type Reader = IAutoMovieMotionHumanActionPlan["posture"];
type Build = (
  clock: IAutoMovieMotionClock,
  prepared: boolean,
) => IAutoMovieMotionHumanActionPlan;
type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>;
