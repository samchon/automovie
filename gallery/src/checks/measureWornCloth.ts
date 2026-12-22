import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerGarmentInspection } from "@automovie/interface";

/**
 * Delegate sewn-garment inspection (strain extension, body collider clearance,
 * hem drop, waist rise, and knee fold) to the compiler SDK's
 * `compiler.motion.physics.prepareGarmentInspection` service.
 */
export namespace measureWornCloth {
  /** The sewn surface with its flat pieces. */
  export type Topology = IAutoMovieCompilerGarmentInspection.ITopology;

  /** Prepared compiler reader for repeated posed garment checks. */
  export type Reader = IAutoMovieCompilerGarmentInspection.IReader;

  /** Prepare a garment topology reader through the compiler SDK. */
  export function prepare(
    topology: Topology,
    compiler?: AutoMovieCompiler,
  ): Reader {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.motion.physics.prepareGarmentInspection(topology);
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value;
    } finally {
      if (owned) session.close();
    }
  }
}
