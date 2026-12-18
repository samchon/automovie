import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementHitch,
} from "@automovie/interface";

/** Resolve authored dimensions and clocks before binding live motion inputs. */
export namespace MotionDeclarationCompiler {
  /** Fixed measurements on a signed axis, before a live occurrence is bound. */
  export type Measure =
    | { kind: "axis"; distance: number; direction: "positive" | "negative" }
    | { kind: "span"; width: number; side: "left" | "right" }
    | { kind: "radius"; diameter: number }
    | { kind: "turns"; halfTurns: number; toward: "left" | "right" }
    | { kind: "finish"; start: number; duration: number }
    | { kind: "plateau"; duration: number; transition: number }
    | { kind: "halfCycles"; cycles: number };

  /** Resolve signed distances, angular units and phase lengths from authored data. */
  export function measure(input: Measure): number {
    switch (input.kind) {
      case "axis":
        return input.direction === "positive" ? input.distance : -input.distance;
      case "span":
        return (input.side === "left" ? input.width : -input.width) / 2;
      case "radius":
        return input.diameter / 2;
      case "turns":
        return (input.toward === "left" ? input.halfTurns : -input.halfTurns) / 2;
      case "finish":
        return input.start + input.duration;
      case "plateau":
        return input.duration - 2 * input.transition;
      case "halfCycles":
        return 2 * input.cycles;
    }
  }

  /** Resolve the hold interval once on the action clock. */
  export function holdWindow(
    phases: Pick<IAutoMovieMotionEquine.IPhases, "start" | "entry" | "hold">,
  ): { start: number; end: number } {
    const start: number = phases.start + phases.entry;
    return { start, end: start + phases.hold };
  }

  /** Alternate a symmetric travel between its two physical stops. */
  export function alternatingStops(
    limit: number,
    index: number,
  ): { from: number; to: number } {
    const from: number = index % 2 === 0 ? limit : -limit;
    return { from, to: -from };
  }

  /** Resolve relative posture instants on the film clock, preserving input order. */
  export function schedulePoses(
    keys: readonly IAutoMovieMotionEquine.ScheduledKey[],
  ): IAutoMovieMotionLegged.IPoseKey[] {
    return keys.map(({ time, ...key }) => ({
      ...key,
      time: typeof time === "number"
        ? time
        : "to" in time
          ? (time.from + time.to) / 2
          : time.from + (time.wait ?? 0) + time.duration * (time.share ?? 1),
    }));
  }

  /** Assign successive rope passes equal durations in film seconds. */
  export function schedulePasses(
    start: number,
    duration: number,
    passes: readonly Omit<IAutoMovieMotionMovementHitch.IPass, "start" | "end">[],
  ): IAutoMovieMotionMovementHitch.IPass[] {
    return passes.map((step, index: number) => ({
      ...step,
      start: start + index * duration,
      end: start + (index + 1) * duration,
    }));
  }
}
