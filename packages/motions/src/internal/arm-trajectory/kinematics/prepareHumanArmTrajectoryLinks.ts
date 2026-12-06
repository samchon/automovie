import {
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import { type IPlacedHumanArmColliders } from "../../arm-shape/HumanArmShapes";
import type {
  HumanArmTrajectoryLinksOwner,
} from "./HumanArmTrajectoryLinksOwner";
import type {
  IHumanArmTrajectoryLinksLink,
} from "./IHumanArmTrajectoryLinksLink";
import { prepareHumanArmLinkShapes } from "../clearance/prepareHumanArmLinkShapes";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * An arm's parts at a placement with its collider probes.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Returns: The reader of the parts, in the order their probes first appear, at
 * the arm placed there, with its collider probes.
 */
export function prepareHumanArmTrajectoryLinks(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  colliders?: IPlacedHumanArmColliders,
) => IHumanArmTrajectoryLinksLink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const shapes: ReturnType<typeof prepareHumanArmLinkShapes> =
    prepareHumanArmLinkShapes(frame);
  // Each part's probes, segment and offset belong to the frame, grouped once
  // (`grouped`); a placement reads only the sphere about its probes.
  const groups: readonly IGroup[] = grouped(frame, c.setups[a]!.body.tangle);
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    colliders?: IPlacedHumanArmColliders,
  ): IHumanArmTrajectoryLinksLink[] => {
    // A placement without its collider probes has no parts.
    if (placed.probes.length <= HUMAN_ARM_SURFACE_PROBE) return [];
    const solids: readonly (
      | AutoMovieEnginePhysicsGjkTypes.ISolid[]
      | undefined
    )[] = shapes(placed, colliders);
    return groups.map((group: IGroup): IHumanArmTrajectoryLinksLink => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (const probe of group.probes) {
        const p: IAutoMovieVector3 = placed.probes[probe]![0];
        x += p.x;
        y += p.y;
        z += p.z;
      }
      const count: number = group.probes.length;
      const centre: IAutoMovieVector3 = {
        x: x / count,
        y: y / count,
        z: z / count,
      };
      let radius: number = 0;
      for (const probe of group.probes)
        radius = Math.max(
          radius,
          AutoMovieEngineVector3.distance(placed.probes[probe]![0], centre),
        );
      return {
        part: group.part,
        owner: group.owner,
        probes: group.probes,
        centre,
        radius,
        offset: group.offset,
        solids: solids[group.part] ?? [],
      };
    });
  };
}

/**
 * An audit part's collider probes in a frame, as every placement there groups
 * them: its probes in order, the segment they ride and how far they lie outside
 * the part's shapes. A frame's structure is fixed once it is built, so the
 * grouping is made once per frame and every placement reads it, as Godot keeps
 * a skeleton's process order until its structure changes and walks it on every
 * pose update (`Skeleton3D::_update_process_order`, godotengine/godot
 * scene/3d/skeleton_3d.cpp lines 251-293 at commit
 * 7c97c297793ce4711679491d34693a5719a79ebe, MIT).
 */
interface IGroup {
  part: number;
  owner: HumanArmTrajectoryLinksOwner;
  probes: number[];
  offset: number;
}

/**
 * A frame's parts, in the order their probes first appear.
 */
function grouped(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
): readonly IGroup[] {
  // The frame lists a part's probes together, so a part starts where the one
  // before it ends.
  const starts: number[] = [];
  frame.surface.forEach(
    ({ segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe, i: number): void => {
      if (i === 0 || frame.surface[i - 1]!.segment !== segment) starts.push(i);
    },
  );
  return starts.map((start: number, g: number): IGroup => {
    const { segment: part, owner }: IAutoMovieMotionHumanArmGeometry.IFrameProbe =
      frame.surface[start]!;
    return {
      part,
      owner,
      probes: Array.from(
        { length: (starts[g + 1] ?? frame.surface.length) - start },
        (_: unknown, i: number): number => HUMAN_ARM_SURFACE_PROBE + start + i,
      ),
      // A part past the model is an object the hand holds, its probes the
      // corners of its own shapes, so none lies outside them.
      offset: part < model.parts.length ? model.parts[part]!.offset : 0,
    };
  });
}
