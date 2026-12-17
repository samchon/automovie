import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentModule,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { BUILDING_DOOR_PANEL } from "./BUILDING_DOOR_PANEL";
import type { IBuildingAssembly } from "./IBuildingAssembly";
import type { IBuildingDoorDoor } from "./IBuildingDoorDoor";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import type { IBuildingWallsBinding } from "./IBuildingWallsBinding";
import { addBuildingElement } from "./addBuildingElement";
import { addBuildingThreshold } from "./addBuildingThreshold";
import { buildingDoor } from "./buildingDoor";
import { buildingFrame } from "./buildingFrame";
import { buildingRectangle } from "./buildingRectangle";
import { refuseBuildingInput } from "./refuseBuildingInput";

/**
 * Resolve a single wall cut into an aperture, named sill, and optional moving
 * leaf.
 */
export function addBuildingOpening(
  assembly: IBuildingAssembly,
  level: IBuildingPlansLevel,
  wall: string,
  wallWidth: number,
  thickness: number,
  binding: IBuildingWallsBinding,
  local: IAutoMovieTransform,
  context: IAutoMovieEnvironmentModule.IContext,
): IAutoMovieResult<null, IAutoMovieArchetypeError> {
  const { opening, turn } = binding;
  const leafKey: string = `${level.id}/${opening.id}`;
  const id: string = `${context.id}/${leafKey}`;
  const room: string = `${level.id}/${opening.between.from}`;
  const produced =
    opening.kind === "door"
      ? buildingDoor(
          id,
          opening,
          context.seed === undefined
            ? undefined
            : deriveArchetypeSeed(context.seed, leafKey),
        )
      : null;
  if (produced?.success === false) return produced;
  const door: IBuildingDoorDoor | null = produced?.value ?? null;
  const warnings: readonly IAutoMovieArchetypeError[] | undefined =
    produced?.warnings;
  const width: number = opening.kind === "door" ? door!.width : opening.width;
  const height: number =
    opening.kind === "door" ? door!.height : opening.height;
  const sill: number = opening.kind === "window" ? opening.sill : 0;
  const shift: number = opening.offset ?? 0;
  const center: number = wallWidth / 2 + (turn ? -shift : shift);
  if (
    width <= 0 ||
    height <= 0 ||
    sill < 0 ||
    sill + height >= level.height ||
    center - width / 2 <= thickness / 2 ||
    center + width / 2 >= wallWidth - thickness / 2
  ) {
    const failure = refuseBuildingInput(
      `levels.${level.id}.openings.${opening.id}`,
      opening,
      `opening "${id}" does not fit its wall's width, clear height or end joints`,
      "Resize the opening or move it clear of the wall ends and ceiling.",
    );
    return { ...failure, warnings };
  }
  const facing: IAutoMovieQuaternion = turn
    ? AutoMovieCoreQuaternion.prepareAxisAngle(
        AutoMovieCoreVector3.create(0, 1, 0),
      )(180)
    : AutoMovieCoreQuaternion.identity();
  const datum: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    local,
    buildingFrame(AutoMovieCoreVector3.create(center, sill, 0), facing),
  );
  const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    context.frame,
    datum,
  );
  assembly.anchors[leafKey] = world;
  const clearWidth: number = door?.clearWidth ?? width;
  const clearHeight: number = door?.clearHeight ?? height;
  const clearCenter: number = door?.clearCenter ?? 0;
  if (opening.kind !== "window")
    for (const [edge, x, y] of [
      ["left", clearCenter - clearWidth / 2, 0],
      ["right", clearCenter + clearWidth / 2, 0],
      ["head", clearCenter, clearHeight],
    ] as const)
      assembly.anchors[`${leafKey}/clear/${edge}`] =
        AutoMovieArchetypeFrame.compose(
          world,
          buildingFrame(AutoMovieCoreVector3.create(x, y, 0)),
        );
  // A door states its leaf's travel as one revolute panel, which lowering, the
  // swept volume and the clearance report read.
  assembly.environment.openings.push({
    id: leafKey,
    kind: opening.kind,
    boundary: wall,
    fill: door === null ? null : leafKey,
    profile: {
      outline: buildingRectangle(center - width / 2, sill, width, height),
    },
    ...(door === null
      ? {}
      : {
          operation: {
            panels: [
              {
                id: BUILDING_DOOR_PANEL,
                element: leafKey,
                width: door.panel.width,
                height: door.panel.height,
                motion: door.panel.motion,
              },
            ],
            states: [
              {
                id: "closed",
                panels: [{ panel: BUILDING_DOOR_PANEL, value: 0 }],
              },
              {
                id: "open",
                panels: [{ panel: BUILDING_DOOR_PANEL, value: door.panel.open }],
              },
            ],
            state: opening.open === undefined ? "closed" : "open",
            hardware: [
              { id: "frame", kind: "frame", element: `${leafKey}/frame` },
            ],
          },
        }),
  });
  if (opening.kind === "door" && door !== null) {
    addBuildingElement(
      assembly,
      `${leafKey}/frame`,
      "door frame",
      room,
      datum,
      door.fixed,
    );
    addBuildingElement(
      assembly,
      leafKey,
      "door leaf",
      room,
      AutoMovieArchetypeFrame.compose(datum, door.leafFrame),
      door.leaf,
    );
    assembly.props.push({ node: id, model: door.leaf, articulation: null });
    if (opening.open === undefined || opening.open < 90)
      return { success: true, value: null, warnings };
  }
  if (opening.kind !== "window")
    addBuildingThreshold(
      assembly,
      leafKey,
      level.id,
      opening.between.from,
      opening.between.to,
      world,
      thickness,
      clearWidth,
      clearCenter,
      clearHeight,
    );
  return { success: true, value: null, warnings };
}
