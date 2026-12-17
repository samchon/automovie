import {
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "../../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import {
  preparePlacedHumanArmColliders,
  type IPlacedHumanArmColliders,
} from "../../arm-shape/HumanArmShapes";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type {
  HumanArmTrajectoryLinksOwner,
} from "./HumanArmTrajectoryLinksOwner";
import type {
  IHumanArmTrajectoryLinksLink,
} from "./IHumanArmTrajectoryLinksLink";

/**
 * An arm's parts at a placement with its collider probes.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Returns: The reader of the parts, in the order their probes first appear, at
 * the arm placed there, with its collider probes.
 */
export function prepareHumanArmTrajectoryLinks(
  c: Pick<IHumanArmTrajectoryModelContext, "frames" | "setups" | "placeColliders">,
  a: number,
  k: number,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  colliders?: IPlacedHumanArmColliders,
) => IHumanArmTrajectoryLinksLink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const fallbackColliders: ReturnType<typeof preparePlacedHumanArmColliders> =
    c.placeColliders?.(frame) ?? preparePlacedHumanArmColliders(frame);
  // Precompute each part's collider shape indices once per frame so GJK convex
  // solids are materialized on demand within one call only for links that fail
  // sphere/AABB screens.
  const partShapeIndices: (number[] | undefined)[] = [];
  let shapeCursor: number = 0;
  for (let ci: number = 0; ci < frame.colliders.length; ++ci) {
    const collider: IAutoMovieMotionHumanArmGeometry.IFrameCollider =
      frame.colliders[ci]!;
    const count: number = collider.shapes.length;
    if (count !== 0) {
      let list: number[] | undefined = partShapeIndices[collider.part];
      if (list === undefined) {
        list = [];
        partShapeIndices[collider.part] = list;
      }
      for (let s: number = 0; s < count; ++s) list.push(shapeCursor + s);
    }
    shapeCursor += count;
  }
  // Each part's probes, segment and offset belong to the frame, grouped once
  // (`grouped`); a placement reads only the sphere about its probes.
  const groups: readonly IGroup[] = grouped(frame, c.setups[a]!.body.tangle);
  const groupCount: number = groups.length;
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    colliders?: IPlacedHumanArmColliders,
  ): IHumanArmTrajectoryLinksLink[] => {
    const placedProbes: IAutoMovieMotionHumanArmGeometry.IPlaced["probes"] =
      placed.probes;
    // A placement without its collider probes has no parts.
    if (placedProbes.length <= HUMAN_ARM_SURFACE_PROBE) return [];
    const holder: IColliderHolder = {
      colliders,
      placed,
      fallback: fallbackColliders,
    };
    const out: IHumanArmTrajectoryLinksLink[] = new Array<IHumanArmTrajectoryLinksLink>(
      groupCount,
    );
    for (let gi: number = 0; gi < groupCount; ++gi) {
      const group: IGroup = groups[gi]!;
      const probes: number[] = group.probes;
      const count: number = probes.length;
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (let pi: number = 0; pi < count; ++pi) {
        const p: IAutoMovieVector3 = placedProbes[probes[pi]!]![0];
        x += p.x;
        y += p.y;
        z += p.z;
      }
      const invCount: number = 1 / count;
      const cx: number = x * invCount;
      const cy: number = y * invCount;
      const cz: number = z * invCount;
      let maxSq: number = 0;
      for (let pi: number = 0; pi < count; ++pi) {
        const p: IAutoMovieVector3 = placedProbes[probes[pi]!]![0];
        const dx: number = p.x - cx;
        const dy: number = p.y - cy;
        const dz: number = p.z - cz;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > maxSq) maxSq = sq;
      }
      out[gi] = new LazyLink(
        group.part,
        group.owner,
        probes,
        cx,
        cy,
        cz,
        Math.sqrt(maxSq),
        group.offset,
        partShapeIndices[group.part],
        holder,
      );
    }
    return out;
  };
}

interface IColliderHolder {
  colliders: IPlacedHumanArmColliders | undefined;
  readonly placed: IAutoMovieMotionHumanArmGeometry.IPlaced;
  readonly fallback: ReturnType<typeof preparePlacedHumanArmColliders>;
}

const EMPTY_SOLIDS: AutoMovieCorePhysicsGjkTypes.ISolid[] = [];

class LazyLink implements IHumanArmTrajectoryLinksLink {
  public readonly part: number;
  public readonly owner: HumanArmTrajectoryLinksOwner;
  public readonly probes: number[];
  public readonly centre: IAutoMovieVector3;
  public readonly radius: number;
  public readonly offset: number;
  private readonly indices: readonly number[] | undefined;
  private readonly holder: IColliderHolder;
  private cached: AutoMovieCorePhysicsGjkTypes.ISolid[] | undefined;

  public constructor(
    part: number,
    owner: HumanArmTrajectoryLinksOwner,
    probes: number[],
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    offset: number,
    indices: readonly number[] | undefined,
    holder: IColliderHolder,
  ) {
    this.part = part;
    this.owner = owner;
    this.probes = probes;
    this.centre = { x: cx, y: cy, z: cz };
    this.radius = radius;
    this.offset = offset;
    this.indices = indices;
    this.holder = holder;
  }

  public get solids(): AutoMovieCorePhysicsGjkTypes.ISolid[] {
    if (this.cached !== undefined) return this.cached;
    const indices: readonly number[] | undefined = this.indices;
    if (indices === undefined || indices.length === 0) {
      this.cached = EMPTY_SOLIDS;
      return EMPTY_SOLIDS;
    }
    const source: IPlacedHumanArmColliders = (this.holder.colliders ??=
      this.holder.fallback(this.holder.placed));
    const list: AutoMovieCorePhysicsGjkTypes.ISolid[] = new Array(
      indices.length,
    );
    for (let i: number = 0; i < indices.length; ++i)
      list[i] = source.solid(indices[i]!);
    this.cached = list;
    return list;
  }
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
    (
      { segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe,
      i: number,
    ): void => {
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
