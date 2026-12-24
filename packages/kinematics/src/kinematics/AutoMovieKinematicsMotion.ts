import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { presentation } from "../internal/effect-runtime/presentation";

/** What a picture needs beside the played motion of a staging. */
export namespace AutoMovieKinematicsMotion {
  /** Bind the family. It reads no declaration, so every request gets the same operations. */
  export function install(): () => Motion {
    const family: Motion = {
      audit: { inspection: AutoMoviePhysicsInspection },
      physics: presentation,
    };
    return () => family;
  }
}
