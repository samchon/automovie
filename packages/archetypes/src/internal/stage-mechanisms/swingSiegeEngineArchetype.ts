import type { IAutoMovieMotionProp } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { pendulumSiegeArm } from "./pendulumSiegeArm";

import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

/**
 * The arm's swing from a pin pulled at a second, as the track a prop law plays
 * (`AutoMovieMotionProp.articulate`): the arm, released at rest from its cocked
 * travel, swings under gravity as the exact pendulum `SiegeArm.pendulum` gives
 * it, and the track's launch is the `release` travel, where the prop law
 * publishes `launch:arm`.
 */
export function swingSiegeEngineArchetype(
  engine: AutoMovieArchetype<AutoMovieArchetypeSiegeEngine.Affordance, AutoMovieArchetypeSiegeEngine.Dimension>,
  start: number,
): IAutoMovieMotionProp.ITrack<AutoMovieArchetypeSiegeEngine.Affordance> {
  const d: Readonly<Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>> = engine.dimensions;
  return {
    link: "arm",
    profile: {
      type: "pendulum",
      release: -d.cocked!,
      start,
      pendulum: pendulumSiegeArm(d),
    },
    launch: d.release!,
  };
}
