import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { refusedCapture } from "./refusedCapture";

/*
 * What the striking captures share: the prepared performance, its figures, the
 * seconds of its events and the displayed joint angles.
 */
export namespace FamilyCaseKit {
  export interface IPrepared {
    readonly motion: IAutoMovieCompilerMotion;
    readonly reader: IAutoMoviePerformanceReader;
    readonly bodies: ReadonlyMap<string, IAutoMovieHumanInput>;
    readonly source: IAutoMovieMotionPerformance;
    readonly warnings: readonly IAutoMovieCompilerMotion.IFinding[];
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
        ...refusedCapture(name, error),
        ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
      });
      return null;
    }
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
}

type BandUnit = "mm" | "deg" | "s";

type AngleAxis = 0 | 1 | 2;
