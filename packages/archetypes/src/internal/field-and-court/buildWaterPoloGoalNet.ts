import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_NET } from "./WATER_POLO_GOAL_NET";
import type { WaterPoloGoalBuild } from "./WaterPoloGoalBuild";

/**
 * The three side surfaces and the top of the pocket use one shared set of
 * corners.
 */
export function buildWaterPoloGoalNet(
  builder: WaterPoloGoalBuild,
  d: Readonly<Record<AutoMovieArchetypeWaterPoloGoal.Dimension, number>>,
  half: number,
): void {
  const rows: number = 8;
  const columns: number = 23;
  const rear: number = 0.66;
  const twine: number = 0.003;
  for (let i: number = 0; i <= columns; ++i) {
    const x: number = (i / columns - 0.5) * d.width;
    builder.rod(
      `net-top-${i}`,
      twine,
      AutoMovieCoreVector3.create(x, d.height, -d.bar),
      AutoMovieCoreVector3.create(x, rear, -d.depth),
      { color: WATER_POLO_GOAL_NET },
    );
    builder.rod(
      `net-back-${i}`,
      twine,
      AutoMovieCoreVector3.create(x, 0, -d.depth),
      AutoMovieCoreVector3.create(x, rear, -d.depth),
      { color: WATER_POLO_GOAL_NET },
    );
  }
  for (let i: number = 1; i <= rows; ++i) {
    const u: number = i / rows;
    builder.rod(
      `net-cross-${i}`,
      twine,
      AutoMovieCoreVector3.create(-half, rear * u, -d.depth),
      AutoMovieCoreVector3.create(half, rear * u, -d.depth),
      { color: WATER_POLO_GOAL_NET },
    );
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const)
      builder.rod(
        `net-${side}-${i}`,
        twine,
        AutoMovieCoreVector3.create(
          sign * half,
          d.height * u,
          -d.bar,
        ),
        AutoMovieCoreVector3.create(sign * half, rear * u, -d.depth),
        { color: WATER_POLO_GOAL_NET },
      );
  }
}
