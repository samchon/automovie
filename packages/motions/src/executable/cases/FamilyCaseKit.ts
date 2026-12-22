import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMovieHumanInput,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import type { everydayVerdicts } from "./internal/everydayVerdicts";
import { refusedCapture } from "./refusedCapture";

const DEFAULT_RATE = { numerator: 24, denominator: 1 } as const;

/*
 * Shared compiler-backed helpers for family capture cases: population body
 * inputs, performance preparation, figure assembly, prop solids, event reads,
 * sampling times, displayed joint angles, bone floor extents and frame drift.
 */
export namespace FamilyCaseKit {
  export type IPlayback = everydayVerdicts.IPlayback;

  export interface IPrepared {
    readonly motion: IAutoMovieCompilerMotion;
    readonly reader: IAutoMoviePerformanceReader;
    readonly bodies: ReadonlyMap<string, IAutoMovieHumanInput>;
    readonly source: IAutoMovieMotionPerformance;
    readonly warnings: readonly IAutoMovieCompilerMotion.IFinding[];
  }

  /** Build a human declaration for a population name or custom human input. */
  export function body(
    input: capturePerformance.IStage["performers"][number]["body"],
    location: capturePerformance.IStage["location"],
  ): IAutoMovieHumanInput {
    return captureBody(input, location);
  }

  /** Prepare a capture stage through the compiler and require a complete reader. */
  export function perform(
    compiler: AutoMovieCompiler,
    stage: capturePerformance.IStage,
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IPrepared {
    const { source, bodies } = capturePerformance(stage);
    const ids = [...bodies.keys()];
    const result = compiler.motion.author.prepare(source, request ?? {
      shapes: ids,
      keypoints: ids,
      polygon: ids,
    });
    return {
      motion: compiler.motion,
      reader: requireValue(result),
      bodies,
      source,
      warnings: result.warnings ?? [],
    };
  }

  /** Prepare a capture stage through the compiler, keeping original findings. */
  export function prepare(
    compiler: AutoMovieCompiler,
    stage: capturePerformance.IStage,
    request?: IAutoMoviePerformanceReader.IRequest,
  ): {
    readonly result: ReturnType<AutoMovieCompiler["motion"]["author"]["prepare"]>;
    readonly bodies: ReadonlyMap<string, IAutoMovieHumanInput>;
    readonly source: IAutoMovieMotionPerformance;
  } {
    const { source, bodies } = capturePerformance(stage);
    const ids = [...bodies.keys()];
    const result = compiler.motion.author.prepare(source, request ?? {
      shapes: ids,
      keypoints: ids,
      polygon: ids,
    });
    return { result, bodies, source };
  }

  /** Assemble drawn polygon figures from the compiler's model products. */
  export function figures(
    compiler: AutoMovieCompiler,
    reader: IAutoMoviePerformanceReader,
    bodies: ReadonlyMap<string, IAutoMovieHumanInput>,
    capture: Omit<IMotionCaptureCase, "performers">,
  ): IMotionCaptureCase {
    return captureFigures(compiler, reader, bodies, capture);
  }

  /** The drawn solid of a prop, read from the performance's prop track. */
  export function solid(
    reader: IAutoMoviePerformanceReader,
    id: string,
    shapes: readonly IAutoMoviePhysicalShape[],
    color: number,
  ): IMotionCaptureCase.ISolid {
    return {
      id,
      color,
      shapes,
      frame: (filmSecond: number) => requireValue(reader.prop(id, { filmSecond })),
    };
  }

  /** The film second of a named event on a subject's track. */
  export function event(
    reader: IAutoMoviePerformanceReader,
    name: string,
    subject: string = "a",
    action?: string,
  ): number {
    const instant = readMotionFeatureInstant(reader, {
      type: "event",
      subject,
      event: name,
      ...(action === undefined ? {} : { action }),
    });
    if (typeof instant === "string") throw new Error(instant);
    return instant;
  }

  /** Regular sample instants across the retained interval with named captions. */
  export function times(
    interval: IAutoMovieMotionInterval,
    step: number,
    named: [number, string][],
  ): IMotionCaptureCase.ITime[] {
    return captureTimes(interval, step, named);
  }

  /** A joint's displayed clinical angle in degrees (0 when omitted by the pose). */
  export function angle(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    filmSecond: number,
    bone: AutoMovieHumanoidBone,
    axis: AngleAxis = 0,
  ): number {
    const sample = requireValue(reader.read({ filmSecond }));
    const actor = sample.performers.find((row) => row.id === subject);
    if (!actor?.motion) throw new Error(`Missing posed motion for ${subject} at ${filmSecond} s.`);
    const joint = actor.motion.pose.joints.find((j) => j.bone === bone);
    if (joint === undefined) return 0;
    return (axis === 0 ? joint.flexion : axis === 1 ? joint.abduction : joint.twist) ?? 0;
  }

  export const refused = refusedCapture;

  /** Keep the exact findings when a case cannot produce a display. */
  export function declined(
    name: string,
    result: Pick<IAutoMovieResult.IFailure<unknown>, "errors" | "warnings">,
  ): IMotionCaptureCase {
    return {
      name,
      times: [],
      performers: [],
      diagnostics: [...result.errors, ...(result.warnings ?? [])],
    };
  }

  /** Keep the performed figure and its duration when a later action refuses. */
  export function partial(
    compiler: AutoMovieCompiler,
    name: string,
    result: Extract<ReturnType<AutoMovieCompiler["motion"]["author"]["prepare"]>, { success: false }>,
    bodies: ReadonlyMap<string, IAutoMovieHumanInput>,
  ): IMotionCaptureCase {
    const capture = declined(name, result);
    const reader = result.value;
    if (reader === null) return capture;
    const end = reader.actions.filter((action) => action.performer === "a").at(-1)?.interval.end;
    if (end === undefined || end <= 0) return capture;
    return captureFigures(compiler, reader, bodies, {
      ...capture,
      times: [
        { time: reader.interval.start, label: "entry" },
        { time: end, label: "prepared end" },
      ],
    });
  }

  /** Run a case builder and record a refused case if it throws. */
  export function attempt<T>(
    out: IMotionCaptureCase[],
    name: string,
    run: () => T,
  ): T | null {
    try {
      return run();
    } catch (error) {
      out.push({
        ...refused(name, error),
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      });
      return null;
    }
  }

  /** Lowest world Y projection of selected bones' physical shapes via compiler boneExtent. */
  export function lowest(
    { motion, reader }: IPlayback,
    subject: string,
    bones: IAutoMovieCompilerMotion.IBoneExtent["bones"],
    at: IAutoMovieCompilerMotion.IBoneExtent["at"],
  ): number {
    return requireValue(motion.audit.boneExtent(reader, {
      subject,
      bones,
      at,
      along: { x: 0, y: 1, z: 0 },
    })).min;
  }

  /** Verdict that a value lies within a closed band. */
  export function band(
    name: string,
    value: number,
    lo: number,
    hi: number,
    unit: BandUnit,
  ): IMotionCaptureCase.IVerdict {
    function show(v: number): string {
      return unit === "mm"
        ? `${(v * 1000).toFixed(1)} mm`
        : unit === "deg"
          ? `${v.toFixed(2)} deg`
          : `${v.toFixed(3)} s`;
    }
    return {
      name,
      passed: value >= lo && value <= hi,
      detail: `${show(value)} (band ${show(lo)} to ${show(hi)})`,
    };
  }

  /** Greatest spatial distance between a posed joint and a comparison frame over an interval. */
  export function drift(
    { motion, reader }: IPlayback,
    subject: string,
    bone: AutoMovieHumanoidBone,
    target: IAutoMovieCompilerMotion.ComparisonFrame,
    interval: IAutoMovieMotionInterval,
    rate = DEFAULT_RATE,
  ): number {
    return requireValue(motion.audit.compareFrames(reader, {
      first: { type: "joint", performer: subject, path: [bone] },
      second: target,
      measure: "distance",
      extremum: "maximum",
      at: { interval, rate },
    })).value;
  }
}

type BandUnit = "mm" | "deg" | "s";

type AngleAxis = 0 | 1 | 2;
