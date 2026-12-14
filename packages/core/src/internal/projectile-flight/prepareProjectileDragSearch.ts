import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
} from "@automovie/interface";

import type { IProjectileDragSearch } from "./IProjectileDragSearch";
import type { IUnrestrictedProjectileFlight } from "./IUnrestrictedProjectileFlight";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";
import { projectileDragSearchStart } from "./projectileDragSearchStart";

/** Bind a finite contact search to the launch's own integration. */
export function prepareProjectileDragSearch(
  projectile: IAutoMovieProjectile,
  through: number,
): IProjectileDragSearch | undefined {
  const source: IAutoMovieProjectileFlight =
    projectile.flight ?? prepareProjectileDragFlight(projectile);
  return projectileDragSearchStart in source
    ? (source as IUnrestrictedProjectileFlight)[projectileDragSearchStart](
        through,
      )
    : undefined;
}
