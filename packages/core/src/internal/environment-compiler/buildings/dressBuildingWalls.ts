import type { IAutoMovieEnvironmentWall } from "@automovie/interface";

import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import { findBuildingWalls } from "./findBuildingWalls";

/**
 * Give the walls that a storey states their own thickness and faces.
 *
 * @param plan The storey with the building's walls.
 * @param stated The walls that differ.
 * @param path Where the building states them.
 * @param report Takes the findings, and one on a wall stated twice.
 */
export function dressBuildingWalls(
  plan: IBuildingStoreyPlan,
  stated: readonly IAutoMovieEnvironmentWall[],
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IBuildingStoreyPlan {
  const walls: IBuildingWall[] = [...plan.walls];
  const changed: Map<string, number> = new Map();
  for (const [index, { thickness, finish, ...reference }] of stated.entries()) {
    const axis: string = `${path}.${index}`;
    const wide: boolean =
      thickness === undefined ||
      admitEnvironmentNumber(
        `${axis}.thickness`,
        thickness,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      );
    const painted: boolean =
      finish === undefined ||
      admitEnvironmentFinish(finish, `${axis}.finish`, report);
    for (const at of findBuildingWalls(plan, reference, axis, report)) {
      for (const [name, value] of Object.entries({ thickness, finish })) {
        if (value === undefined) continue;
        const key: string = `${at}/${name}`;
        const earlier: number | undefined = changed.get(key);
        if (earlier !== undefined)
          report({
            kind: "parameter",
            axis: `${axis}.${name}`,
            value,
            reason: `walls ${earlier} and ${index} both state the ${name} of the wall ${plan.walls[at]!.key}`,
            fix: "state it once, with an edge where two sides share several walls",
          });
        changed.set(key, index);
      }
      walls[at] = {
        ...walls[at]!,
        ...(thickness === undefined || !wide ? {} : { thickness }),
        ...(finish === undefined || !painted ? {} : { finish }),
      };
    }
  }
  return { ...plan, walls };
}
