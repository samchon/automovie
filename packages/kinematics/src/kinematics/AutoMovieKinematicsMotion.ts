import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { presentation } from "../internal/effect-runtime/presentation";
import { prepareGarmentInspection } from "../internal/garment-inspection/prepareGarmentInspection";
import { sliceGarments } from "../internal/garment-inspection/sliceGarments";
import { garment } from "../internal/playback/garment";
import { prepareRig } from "../internal/rig/prepareRig";

/** What a picture needs beside the played motion of a staging. */
export namespace AutoMovieKinematicsMotion {
  /** Bind the family. It reads no declaration, so every request gets the same operations. */
  export function install(): () => Motion {
    const family: Motion = {
      query: { prepareRig },
      audit: { inspection: AutoMoviePhysicsInspection },
      physics: { ...presentation, garment, prepareGarmentInspection, sliceGarments },
    };
    return () => family;
  }
}
