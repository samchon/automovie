import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_HULL_PAINT } from "./BOAT_HULL_PAINT";
import { BOAT_RECIPE_ESTIMATES } from "./BOAT_RECIPE_ESTIMATES";

/**
 * Add one flat side panel from one end's foot to another's, the gunwale's
 * height above the bottom.
 *
 * @param builder The boat under construction.
 * @param id The panel's part id.
 * @param from One end of its foot, `Y` ignored.
 * @param to The other end.
 * @param bottom The bottom's height.
 * @param gunwale The gunwale's height.
 */
export function panelBoatHull(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  id: string,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  bottom: number,
  gunwale: number,
): void {
  const run: number = Math.hypot(to.x - from.x, to.z - from.z);
  const yaw: number =
    Math.atan2(to.x - from.x, to.z - from.z) / AutoMovieArchetypeUnits.DEGREE;
  builder.box(
    id,
    AutoMovieEngineVector3.create(
      BOAT_RECIPE_ESTIMATES.plank,
      gunwale - bottom,
      run,
    ),
    AutoMovieEngineVector3.create(
      (from.x + to.x) / 2,
      (gunwale + bottom) / 2,
      (from.z + to.z) / 2,
    ),
    {
      color: BOAT_HULL_PAINT,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
        { x: 0, y: 1, z: 0 },
)(
        yaw,
      ),
    },
  );
}
