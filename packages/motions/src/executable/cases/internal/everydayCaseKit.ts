import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { FamilyCaseKit } from "../FamilyCaseKit";
import { captureBody } from "../captureBody";
import { requireValue } from "../requireValue";

/*
 * The shared compiler-backed helpers of the everyday capture cases (`everydayCases`):
 * one body's compiler context, performance preparation, event reads, and vector angle.
 */
export namespace everydayCaseKit {
  export interface IContext {
    readonly compiler: AutoMovieCompiler;
    readonly id: string;
    readonly body: IAutoMovieHumanInput;
    readonly measure: IAutoMovieBodyMeasure;
    readonly suffix: string;
    readonly location: IAutoMovieCompilerLocation;
  }

  /** Build one body's compiler context using the compiler's model measure product. */
  export function create(
    compiler: AutoMovieCompiler,
    input: string | IAutoMovieHumanInput,
    suffix: string,
    location: IAutoMovieCompilerLocation,
  ): IContext {
    const body = captureBody(input, location);
    const measure = requireValue(compiler.model.product(body, { type: "measure" }));
    return { compiler, id: body.id, body, measure, suffix, location };
  }

  /** Prepare a performance of the context's body alone at the origin. */
  export function one(
    c: IContext,
    name: string,
    chain: AutoMovieMotionHumanChainCore,
    props: readonly IAutoMovieMotionPerformance.IProp[] = [],
    request?: IAutoMoviePerformanceReader.IRequest,
  ): FamilyCaseKit.IPrepared {
    return perform(c.compiler, name, c.location, [[c.body, { x: 0, y: 0, z: 0 }, 0]], chain, props, request);
  }

  /** Prepare a performance of bodies at places and headings, `a` first and `b` second. */
  export function perform(
    compiler: AutoMovieCompiler,
    name: string,
    location: IAutoMovieCompilerLocation,
    people: readonly [string | IAutoMovieHumanInput, IAutoMovieVector3, number][],
    composition: AutoMovieMotionHumanChainCore | readonly AutoMovieMotionHumanChainCore[],
    props: readonly IAutoMovieMotionPerformance.IProp[] = [],
    request?: IAutoMoviePerformanceReader.IRequest,
  ): FamilyCaseKit.IPrepared {
    return FamilyCaseKit.perform(
      compiler,
      {
        name,
        seed: "everyday",
        location,
        props: [...props],
        performers: people.map(([body, at, yaw], i) => ({
          subject: i === 0 ? "a" : "b",
          body,
          at,
          yaw,
          proficiency: { type: "level", level: "trained" as const },
        })),
        composition,
      },
      request,
    );
  }

  /** The film second of a named event on a performer's track. */
  export function event(
    reader: IAutoMoviePerformanceReader,
    subject: string,
    name: string,
    action?: string,
  ): number {
    return FamilyCaseKit.event(reader, name, subject, action);
  }

  /** Angle between two vectors, degrees. */
  export function angle(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (
      (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            AutoMovieGeometryVector3.dot(
              AutoMovieGeometryVector3.normalize(a),
              AutoMovieGeometryVector3.normalize(b),
            ),
          ),
        ),
      ) *
        180) /
      Math.PI
    );
  }
}
