import type { IAutoMovieMotionProp } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as SiegeArm from "./SiegeArm";

import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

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
      pendulum: SiegeArm.pendulum(d),
    },
    launch: d.release!,
  };
}
