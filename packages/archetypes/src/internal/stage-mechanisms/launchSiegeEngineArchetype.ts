import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

export function launchSiegeEngineArchetype(
  engine: AutoMovieArchetype<AutoMovieArchetypeSiegeEngine.Affordance, AutoMovieArchetypeSiegeEngine.Dimension>,
  rate: number,
): AutoMovieArchetypeSiegeEngine.ILaunch {
  const release: number = engine.dimensions.release!;
  const pouch: IAutoMovieVector3 = engine
    .articulate({ arm: release })
    .affordance("pouch").frame.translation;
  // The long end at travel a stands at (0, L sin a, L cos a) from the axle, so its velocity is the rate times (0, L cos a, -L sin a).
  const angle: number = release * AutoMovieArchetypeUnits.DEGREE;
  const speed: number =
    rate * AutoMovieArchetypeUnits.DEGREE * engine.dimensions.armLength!;
  return {
    origin: pouch,
    velocity: {
      x: 0,
      y: speed * Math.cos(angle),
      z: -speed * Math.sin(angle),
    },
  };
}
