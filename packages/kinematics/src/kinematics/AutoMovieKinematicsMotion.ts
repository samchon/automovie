import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { measureContinuity } from "../internal/placed-continuity/measureContinuity";

/** What a picture needs beside the played motion of a staging. */
export namespace AutoMovieKinematicsMotion {
  /** Bind the placement audit beside physical measurements, accepting a custom check when provided. */
  export function create(
    physics: Motion["physics"],
    continuity: Motion["audit"]["inspection"]["continuity"] = measureContinuity,
  ): Motion {
    const inspection = Object.freeze({ ...AutoMoviePhysicsInspection, continuity });
    return Object.freeze({
      audit: Object.freeze({ inspection }),
      physics: Object.isFrozen(physics) ? physics : Object.freeze({
        effects: physics.effects.bind(physics),
        effect: physics.effect.bind(physics),
        fluid: physics.fluid.bind(physics),
      }),
    });
  }

  /** Prepare one immutable motion family for repeated use by an installation. */
  export function install(
    physics: Motion["physics"],
    continuity: Motion["audit"]["inspection"]["continuity"] = measureContinuity,
  ): () => Motion {
    const family: Motion = create(physics, continuity);
    return () => family;
  }
}
