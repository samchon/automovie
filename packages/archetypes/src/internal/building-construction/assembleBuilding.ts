import { AutoMovieEngineBuiltEnvironmentWorkflow } from "@automovie/engine";
import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
  IAutoMovieModel,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { BUILDING_ROOT } from "./BUILDING_ROOT";
import type { IBuildingAssembly } from "./IBuildingAssembly";
import type { IBuildingPlansPlan } from "./IBuildingPlansPlan";
import type { IBuildingWallJoints } from "./IBuildingWallJoints";
import type { IBuildingWallsWall } from "./IBuildingWallsWall";
import { addBuildingElement } from "./addBuildingElement";
import { addBuildingWall } from "./addBuildingWall";
import { addBuildingWallJoints } from "./addBuildingWallJoints";
import { buildingFrame } from "./buildingFrame";
import { buildingHorizontalPlate } from "./buildingHorizontalPlate";
import { buildingRegionModel } from "./buildingRegionModel";
import { buildingWalls } from "./buildingWalls";
import { emitBuildingRoom } from "./emitBuildingRoom";
import { emitBuildingStair } from "./emitBuildingStair";
import { planBuildingWallJoints } from "./planBuildingWallJoints";

/**
 * Lower an admitted upright building plan to normal stage, runtime and anchor
 * records.
 */
export function assembleBuilding(
  plan: IBuildingPlansPlan,
  context: IAutoMovieEnvironmentModule.IContext,
): IAutoMovieEnvironmentModule.IResult {
  const warnings: IAutoMovieError[] = [];
  const assembly: IBuildingAssembly = {
    environment: {
      id: context.id,
      version: 1,
      units: "meter",
      buildings: [
        { id: BUILDING_ROOT, element: BUILDING_ROOT, space: BUILDING_ROOT },
      ],
      models: [],
      modelReferences: [],
      elements: [
        {
          id: BUILDING_ROOT,
          kind: "building",
          parent: null,
          transform: context.frame,
          model: null,
          space: BUILDING_ROOT,
        },
      ],
      spaces: [{ id: BUILDING_ROOT, kind: "building", parent: null, cells: [] }],
      surfaces: [],
      walkable: [],
      boundaries: [],
      openings: [],
      connectors: [],
    },
    anchors: Object.create(null),
    props: [],
    clips: [],
  };
  if (plan.kind === "facade") {
    const model: IAutoMovieModel = buildingRegionModel(
      context.id + "/facade",
      "facade",
      plan.region.rings,
      plan.height,
      plan.color,
    );
    addBuildingElement(
      assembly,
      "facade",
      "facade",
      BUILDING_ROOT,
      buildingHorizontalPlate(plan.height / 2),
      model,
    );
  } else {
    for (const level of plan.levels) {
      for (const room of level.rooms)
        emitBuildingRoom(
          assembly.environment,
          assembly.anchors,
          BUILDING_ROOT,
          level,
          room,
          plan.slab,
          plan.color,
          context.frame,
        );
      const walls: IBuildingWallsWall[] = buildingWalls(level);
      const joints: IBuildingWallJoints = planBuildingWallJoints(
        walls,
        plan.wall,
      );
      for (const [place, wall] of walls.entries())
        addBuildingWall(
          assembly,
          level,
          wall,
          plan.wall,
          plan.color,
          context,
          joints.trims[place] ?? { from: 0, to: 0 },
        );
      addBuildingWallJoints(assembly, level, joints, plan.color);
    }
    for (const stair of plan.stairs) {
      const placed = emitBuildingStair(
        assembly.environment,
        BUILDING_ROOT,
        context.frame,
        stair,
      );
      warnings.push(...(placed.warnings ?? []));
      if (!placed.success) return { ...placed, warnings };
      assembly.anchors[`stairs/${stair.id}/from`] =
        AutoMovieArchetypeFrame.compose(
          context.frame,
          buildingFrame(stair.endpoints[0]),
        );
      assembly.anchors[`stairs/${stair.id}/to`] =
        AutoMovieArchetypeFrame.compose(
          context.frame,
          buildingFrame(stair.endpoints[1]),
        );
    }
  }
  const lowered = AutoMovieEngineBuiltEnvironmentWorkflow.lowerBuiltEnvironment(assembly.environment);
  warnings.push(...(lowered.warnings ?? []));
  if (!lowered.success) return { ...lowered, warnings };
  return { ...lowered, warnings, value: {
    ...lowered.value,
    anchors: assembly.anchors,
    ...(assembly.props.length === 0 ? {} : { props: assembly.props }),
    ...(assembly.clips.length === 0 ? {} : { objectMotions: assembly.clips }),
  } };
}
