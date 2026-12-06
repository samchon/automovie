import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineGeometry,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieTransform,
  IAutoMovieWallOpening,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { addBuildingElement } from "./addBuildingElement";
import { addBuildingOpening } from "./addBuildingOpening";
import { buildingFrame } from "./buildingFrame";
import { buildingModel } from "./buildingModel";
import { buildingRectangle } from "./buildingRectangle";
import type { IBuildingAssembly } from "./IBuildingAssembly";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import type { IBuildingWallTrim } from "./IBuildingWallTrim";
import type { IBuildingWallsWall } from "./IBuildingWallsWall";

/**
 * Record one shared or exterior wall and pass its owned apertures to the mesh
 * kernel. Its boundary spans the whole segment, while its solid stops where a
 * joint at either end takes over (`planBuildingWallJoints`), so no two solids
 * of the building overlap.
 */
export function addBuildingWall(
  assembly: IBuildingAssembly,
  level: IBuildingPlansLevel,
  wall: IBuildingWallsWall,
  thickness: number,
  color: string,
  context: IAutoMovieEnvironmentModule.IContext,
  trim: IBuildingWallTrim,
): void {
  const dx: number = wall.to.x - wall.from.x;
  const dz: number = wall.to.y - wall.from.y;
  const width: number = Math.hypot(dx, dz);
  const local: IAutoMovieTransform = buildingFrame(
    AutoMovieEngineVector3.create(wall.from.x, level.elevation, wall.from.y),
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.create(0, 1, 0),
    )(Math.atan2(-dz, dx) / AutoMovieEngineQuaternion.DEG2RAD),
  );
  const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    context.frame,
    local,
  );
  const id: string = `${level.id}/wall/${wall.key}`;
  const spaces: string[] = [wall.left, wall.right].flatMap(
    (room: string | null): string[] =>
      room === null ? [] : [`${level.id}/${room}`],
  );
  assembly.environment.boundaries.push({
    id,
    kind: spaces.length === 1 ? "exterior" : "partition",
    spaces,
    elements: [id],
    face: {
      origin: world.translation,
      rotation: world.rotation,
      thickness,
      outline: buildingRectangle(0, 0, width, level.height),
    },
  });
  for (const binding of wall.openings)
    addBuildingOpening(
      assembly,
      level,
      id,
      width,
      thickness,
      binding,
      local,
      context,
    );
  const cut: ReturnType<
    typeof AutoMovieEngineBuiltEnvironment.boundaryWallCut
  > = AutoMovieEngineBuiltEnvironment.boundaryWallCut(assembly.environment, id);
  const solid: number = cut.width - trim.from - trim.to;
  const center: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    local,
    buildingFrame(
      AutoMovieEngineVector3.create(trim.from + solid / 2, level.height / 2, 0),
    ),
  );
  addBuildingElement(
    assembly,
    id,
    "wall",
    spaces[0]!,
    center,
    buildingModel(
      `${context.id}/${id}`,
      "wall",
      {
        type: "mesh",
        mesh: AutoMovieEngineGeometry.buildWall({
          width: solid,
          height: cut.height,
          depth: cut.depth,
          openings: cut.openings.map(
            (opening: IAutoMovieWallOpening): IAutoMovieWallOpening => ({
              ...opening,
              x: opening.x - trim.from,
            }),
          ),
        }),
      },
      color,
    ),
  );
}
