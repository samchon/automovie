import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { presentation } from "../internal/effect-runtime/presentation";

/** What a picture needs beside the played motion of a staging. */
export namespace AutoMovieKinematicsMotion {
  /** Bind the compiler's placed continuity check beside the physical measurements. */
  export function install(
    continuity: Motion["audit"]["inspection"]["continuity"],
  ): () => Motion {
    const inspection = Object.freeze({ ...AutoMoviePhysicsInspection, continuity });
    const family: Motion = Object.freeze({
      audit: Object.freeze({ inspection }),
      physics: Object.freeze({ ...presentation }),
    });
    return () => family;
  }
}
