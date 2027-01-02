import type {
  IAutoMovieCompilerQueryContext,
  IAutoMoviePhysicalShape,
  IAutoMovieRigChannel,
  IAutoMovieRigCondition,
  IAutoMovieRigCoupling,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigRange,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { restExtent } from "../model-runtime/restExtent";
import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { readRotatedVector } from "../rotation/readRotatedVector";

const IDENTITY_RIGID: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The coordinates of a ball, by the names that a rig gives them. */
const BALL_AXES = ["x", "y", "twist"] as const;

/**
 * Derive local spatial and angular tolerance bounds across compiled part-models, rigs, and
 * fallback space geometry under `AutoMovieGeometryTolerance.POLICY`.
 *
 * Measures each distinct compiled part-model and rig once in local rest coordinates (never
 * world coordinates or distance from the world origin) so every body stays within `<= 0.5%`
 * of its own extent while honoring mechanism linear/angular scales and caps. When all bodies
 * have zero extent, falls back to the smallest positive local feature extent of `space`.
 * Returns `null` when no positive local extent exists.
 */
export function measurePartSceneTolerance(props: {
  readonly partModels: Iterable<IAutoMovieGeometryPartCompiled | null>;
  readonly rigs: readonly {
    readonly links:
      | readonly IAutoMovieRigLink[]
      | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigLink[]>
      | undefined;
    readonly joints:
      | readonly IAutoMovieRigJoint[]
      | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigJoint[]>
      | undefined;
    readonly channels?:
      | readonly IAutoMovieRigChannel[]
      | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigChannel[]>
      | undefined;
    readonly couplings?:
      | readonly IAutoMovieRigCoupling[]
      | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigCoupling[]>
      | undefined;
  }[];
  readonly space: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "openings" | "ways">;
}): Pick<IAutoMovieTolerance, "distance" | "angle"> | null {
  let minPositive: number = Infinity;
  let maxDistanceCap: number = Infinity;
  let maxAngleCap: number = AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
  const record = (extent: number): void => {
    if (extent > 0 && extent < minPositive)
      minPositive = extent;
  };
  const recordLinearCap = (cap: number): void => {
    if (cap > 0 && cap < maxDistanceCap)
      maxDistanceCap = cap;
  };
  const recordLinearMargin = (margin: number): void => {
    if (margin > 0) recordLinearCap(margin * 0.25);
  };
  const recordAngularMargin = (margin: number): void => {
    if (margin > 0) {
      const cap: number = margin * 0.1;
      if (cap > 0 && cap < maxAngleCap) maxAngleCap = cap;
    }
  };
  const recordAngularCap = (cap: number): void => {
    if (cap > 0 && cap < maxAngleCap)
      maxAngleCap = cap;
  };
  const seenCompiled: Set<IAutoMovieGeometryPartCompiled> = new Set();
  for (const compiled of props.partModels) {
    if (compiled !== null && !seenCompiled.has(compiled)) {
      seenCompiled.add(compiled);
      record(partModelLocalExtent(compiled));
      collectPartModelMechanismScales(
        compiled,
        record,
        recordLinearMargin,
        recordLinearCap,
        recordAngularMargin,
        recordAngularCap,
      );
    }
  }
  const seenRigs: Set<object> | undefined = props.rigs.length > 1 ? new Set() : undefined;
  for (const rig of props.rigs) {
    if (seenRigs?.has(rig)) continue;
    seenRigs?.add(rig);
    const { joints } = rig;
    record(rigLocalExtent(rig.links, joints));
    collectRigMechanismScales(
      joints,
      rig.channels,
      rig.couplings,
      record,
      recordLinearMargin,
      recordLinearCap,
      recordAngularMargin,
      recordAngularCap,
    );
  }
  if (minPositive === Infinity) {
    record(spaceLocalExtent(props.space, seenCompiled));
  }
  if (minPositive === Infinity) return null;
  const visualDistance: number = AutoMovieGeometryTolerance.positionTolerance(minPositive);
  const distance: number = Math.min(visualDistance, maxDistanceCap);
  return {
    distance,
    angle: maxAngleCap,
  };
}

interface IAxisScale {
  readonly kind: "linear" | "angular";
  readonly range: readonly [number, number] | null;
}

function recordConditionMargins(
  axis: IAxisScale | undefined,
  range: IAutoMovieRigRange,
  recordLinear: (span: number) => void,
  recordAngularMargin: (margin: number) => void,
): void {
  if (!axis) return;
  const emit = axis.kind === "linear" ? recordLinear : recordAngularMargin;
  const { least, most } = range;
  if (most > least) emit(most - least);
  if (axis.range !== null) {
    const [low, high] = axis.range;
    if (least > low)
      emit(least - low);
    if (high > most)
      emit(high - most);
  }
}

function collectCouplingMargins(
  couplings: readonly IAutoMovieRigCoupling[] | undefined,
  axes: ReadonlyMap<string, IAxisScale>,
  recordLinear: (span: number) => void,
  recordAngularMargin: (margin: number) => void,
): void {
  if (!couplings) return;
  const lookup = (coord: { readonly of: string; readonly axis?: string }): IAxisScale | undefined =>
    (coord.axis !== undefined ? axes.get(`${coord.of}.${coord.axis}`) : undefined) ?? axes.get(coord.of);
  for (const coupling of couplings) {
    if (coupling.type === "latch") {
      recordConditionMargins(lookup(coupling.by), coupling.free, recordLinear, recordAngularMargin);
      continue;
    }
    const conditions: readonly IAutoMovieRigCondition[] | undefined =
      "while" in coupling ? coupling.while : undefined;
    if (!conditions) continue;
    for (const condition of conditions) {
      recordConditionMargins(
        lookup(condition.coordinate),
        condition.range,
        recordLinear,
        recordAngularMargin,
      );
    }
  }
}

function collectPartModelMechanismScales(
  compiled: IAutoMovieGeometryPartCompiled,
  recordLinear: (span: number) => void,
  recordLinearMargin: (margin: number) => void,
  recordLinearCap: (cap: number) => void,
  recordAngularMargin: (margin: number) => void,
  recordAngularCap: (cap: number) => void,
): void {
  const axes: Map<string, IAxisScale> = new Map();
  for (const joint of compiled.joints) {
    for (const [index, axis] of joint.axes.entries()) {
      const kind: "linear" | "angular" = axis.unit === "m" ? "linear" : "angular";
      const range: readonly [number, number] | null =
        axis.range ?? null;
      const entry: IAxisScale = { kind, range };
      // The axes of a ball stand in the order of the coordinates that a rig names.
      const name: string = joint.motion?.type === "ball" ? BALL_AXES[index]! : axis.channel;
      axes.set(`${joint.id}.${name}`, entry);
      if (joint.axes.length === 1) axes.set(joint.id, entry);
      if (kind === "linear" && range !== null) {
        const travel: number = range[1] - range[0];
        if (travel > 0) recordLinear(travel);
      }
    }
  }
  for (const control of Object.values(compiled.controls)) {
    if (control.unit === "m" && control.range !== null) {
      const travel: number = control.range[1] - control.range[0];
      if (travel > 0) recordLinear(travel);
    }
  }
  for (const channel of Object.values(compiled.channels)) {
    const kind: "linear" | "angular" | undefined =
      channel.unit === "m"
        ? "linear"
        : channel.unit === "deg"
          ? "angular"
          : undefined;
    if (!kind) continue;
    const range: readonly [number, number] | null =
      channel.range ?? null;
    axes.set(channel.id, { kind, range });
    if (kind === "linear" && range !== null) {
      const travel: number = range[1] - range[0];
      if (travel > 0) recordLinear(travel);
    }
    if (channel.tolerance !== undefined) {
      if (kind === "linear") recordLinearCap(channel.tolerance);
      else recordAngularCap(channel.tolerance);
    }
  }
  for (const latch of compiled.latches) {
    const [least, most] = "free" in latch ? latch.free : latch.engaged;
    recordConditionMargins(
      axes.get(latch.by),
      { least, most },
      recordLinearMargin,
      recordAngularMargin,
    );
    if (latch.also !== undefined) {
      for (const cond of latch.also) {
        recordConditionMargins(
          axes.get(cond.by),
          { least: cond.range[0], most: cond.range[1] },
          recordLinearMargin,
          recordAngularMargin,
        );
      }
    }
  }
  collectCouplingMargins(
    compiled.statedRig?.couplings,
    axes,
    recordLinearMargin,
    recordAngularMargin,
  );
}

function collectRigMechanismScales(
  joints:
    | readonly IAutoMovieRigJoint[]
    | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigJoint[]>
    | undefined,
  channels:
    | readonly IAutoMovieRigChannel[]
    | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigChannel[]>
    | undefined,
  couplings:
    | readonly IAutoMovieRigCoupling[]
    | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigCoupling[]>
    | undefined,
  recordLinear: (span: number) => void,
  recordLinearMargin: (margin: number) => void,
  recordLinearCap: (cap: number) => void,
  recordAngularMargin: (margin: number) => void,
  recordAngularCap: (cap: number) => void,
): void {
  const axes: Map<string, IAxisScale> = new Map();
  for (const joint of joints ?? []) {
    if (joint.motion.type === "ball") {
      for (const name of BALL_AXES) {
        const { range } = joint.motion[name];
        axes.set(`${joint.id}.${name}`, {
          kind: "angular",
          range: range === null ? null : [range.least, range.most],
        });
      }
      continue;
    }
    for (const axis of joint.motion.axes) {
      const kind: "linear" | "angular" = axis.motion === "slide" ? "linear" : "angular";
      const range: readonly [number, number] | null =
        axis.range !== null
          ? [axis.range.least, axis.range.most]
          : null;
      const entry: IAxisScale = { kind, range };
      axes.set(`${joint.id}.${axis.id}`, entry);
      if (joint.motion.axes.length === 1) axes.set(joint.id, entry);
      if (kind === "linear" && range !== null) {
        const travel: number = range[1] - range[0];
        if (travel > 0) recordLinear(travel);
      }
    }
  }
  for (const channel of channels ?? []) {
    const kind: "linear" | "angular" | undefined =
      channel.unit === "m"
        ? "linear"
        : channel.unit === "deg"
          ? "angular"
          : undefined;
    if (!kind) continue;
    const range: readonly [number, number] | null =
      channel.range !== null
        ? [channel.range.least, channel.range.most]
        : null;
    axes.set(channel.id, { kind, range });
    if (kind === "linear" && range !== null) {
      const travel: number = range[1] - range[0];
      if (travel > 0) recordLinear(travel);
    }
    if (channel.tolerance !== undefined) {
      if (kind === "linear") recordLinearCap(channel.tolerance);
      else recordAngularCap(channel.tolerance);
    }
  }
  collectCouplingMargins(
    couplings as readonly IAutoMovieRigCoupling[] | undefined,
    axes,
    recordLinearMargin,
    recordAngularMargin,
  );
}

function spaceLocalExtent(
  placed: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "openings" | "ways">,
  seenCompiled: Set<IAutoMovieGeometryPartCompiled>,
): number {
  let minPositive: number = Infinity;
  const record = (extent: number): void => {
    if (extent > 0 && extent < minPositive) minPositive = extent;
  };
  for (const occurrence of placed.occurrences) {
    if (seenCompiled.has(occurrence.compiled)) continue;
    seenCompiled.add(occurrence.compiled);
    record(partModelLocalExtent(occurrence.compiled));
  }
  for (const opening of placed.openings) {
    if (seenCompiled.has(opening.compiled)) continue;
    seenCompiled.add(opening.compiled);
    record(partModelLocalExtent(opening.compiled));
  }
  const seenSections: Set<object> = new Set();
  for (const way of placed.ways ?? []) {
    for (const section of way.sections) {
      if (seenSections.has(section)) continue;
      seenSections.add(section);
      const sectionParts = section.scene.parts;
      if (sectionParts.length > 0) {
        try {
          const { min, max } = restExtent(sectionParts);
          record(boxExtent(min, max));
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          // Fall through to physical shapes when drawn meshes have no finite extent.
        }
      }
      if (section.shapes.length > 0) {
        const box: IBounds = emptyBounds();
        for (const shape of section.shapes) includeSolid(box, shape, IDENTITY_RIGID);
        record(boundsExtent(box));
      }
    }
  }
  return minPositive < Infinity ? minPositive : 0;
}

function partModelLocalExtent(
  compiled: IAutoMovieGeometryPartCompiled,
): number {
  const sceneParts = compiled.scene.parts;
  if (sceneParts.length > 0) {
    try {
      const { min, max } = restExtent(sceneParts);
      const span: number = boxExtent(min, max);
      if (span > 0) return span;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      // Fall through to solids and local link frames if drawn meshes have no finite extent.
    }
  }
  const box: IBounds = emptyBounds();
  for (const shapes of Object.values(compiled.solids)) {
    for (const shape of shapes) includeSolid(box, shape, IDENTITY_RIGID);
  }
  const solidSpan: number = boundsExtent(box);
  if (solidSpan > 0) return solidSpan;
  const frameBox: IBounds = emptyBounds();
  for (const frame of Object.values(compiled.linkFrames)) {
    includePoint(frameBox, frame.translation);
  }
  return boundsExtent(frameBox);
}

function rigLocalExtent(
  links: readonly IAutoMovieRigLink[] | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigLink[]> | undefined,
  joints: readonly IAutoMovieRigJoint[] | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigJoint[]> | undefined,
): number {
  if (!links || links.length === 0) return 0;
  const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = localLinkFrames(links, joints ?? []);
  const box: IBounds = emptyBounds();
  let hasSolid: boolean = false;
  for (const link of links) {
    const frame: IAutoMovieRigidTransform = frames.get(link.id) ?? IDENTITY_RIGID;
    for (const solid of link.solids) {
      if (includeSolid(box, solid, frame)) hasSolid = true;
    }
  }
  if (hasSolid) {
    const span: number = boundsExtent(box);
    if (span > 0) return span;
  }
  const originBox: IBounds = emptyBounds();
  for (const frame of frames.values()) includePoint(originBox, frame.position);
  return boundsExtent(originBox);
}

interface IBounds {
  origin?: IAutoMovieVector3;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

function emptyBounds(): IBounds {
  return {
    minX: Infinity,
    minY: Infinity,
    minZ: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
    maxZ: -Infinity,
  };
}

function includeCoords(box: IBounds, x: number, y: number, z: number): void {
  if (x < box.minX) box.minX = x;
  if (y < box.minY) box.minY = y;
  if (z < box.minZ) box.minZ = z;
  if (x > box.maxX) box.maxX = x;
  if (y > box.maxY) box.maxY = y;
  if (z > box.maxZ) box.maxZ = z;
}

function includePoint(box: IBounds, point: IAutoMovieVector3): void {
  includeCoords(box, point.x, point.y, point.z);
}

interface IShiftedBoxContext {
  readonly box: IBounds;
  readonly px: number;
  readonly py: number;
  readonly pz: number;
}

function includeRotatedCoords(
  rx: number,
  ry: number,
  rz: number,
  ctx: IShiftedBoxContext,
): void {
  includeCoords(ctx.box, ctx.px + rx, ctx.py + ry, ctx.pz + rz);
}

function includeSolid(
  box: IBounds,
  solid: IAutoMovieRigSolid | IAutoMovieCompilerQueryContext.IData<IAutoMovieRigSolid>,
  linkFrame: IAutoMovieRigidTransform,
): boolean {
  if (solid.kind === "terrain" || (solid.kind === "mesh" && !solid.indices.length)) return false;
  const world: IAutoMovieRigidTransform = linkFrame === IDENTITY_RIGID
    ? solid.transform
    : AutoMovieGeometryRigidTransform.prepareCompose(linkFrame)(solid.transform);
  // Cancel a shared translation before adding the much smaller rotated
  // support offsets. Only spans, never absolute coordinates, leave this box.
  box.origin ??= world.position;
  const origin = box.origin;
  const center = {
    x: world.position.x - origin.x,
    y: world.position.y - origin.y,
    z: world.position.z - origin.z,
  };
  if (solid.kind === "mesh") {
    const ctx: IShiftedBoxContext = { box, px: center.x, py: center.y, pz: center.z };
    const scratch = { x: 0, y: 0, z: 0 };
    const { positions, indices } = solid;
    const seen = new Uint8Array(positions.length / 3);
    for (let i = 0; i < indices.length; ++i) {
      const vertex = indices[i]!;
      if (seen[vertex]) continue;
      seen[vertex] = 1;
      const offset = 3 * vertex;
      scratch.x = positions[offset]!;
      scratch.y = positions[offset + 1]!;
      scratch.z = positions[offset + 2]!;
      readRotatedVector(world.rotation, scratch, includeRotatedCoords, ctx);
    }
    return true;
  }
  if (solid.kind === "cylinder") {
    const axis: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(world)({
      x: 0,
      y: 1,
      z: 0,
    });
    const r: number = solid.radius;
    const h: number = solid.halfLength;
    const hx: number = h * Math.abs(axis.x) + r * hypotBinary64(axis.y, axis.z);
    const hy: number = h * Math.abs(axis.y) + r * hypotBinary64(axis.x, axis.z);
    const hz: number = h * Math.abs(axis.z) + r * hypotBinary64(axis.x, axis.y);
    includeCoords(box, center.x - hx, center.y - hy, center.z - hz);
    includeCoords(box, center.x + hx, center.y + hy, center.z + hz);
    return hx > 0 || hy > 0 || hz > 0;
  }
  const { min, max } = preparePhysicalShapeBoundsFromFrame(
    solid as IAutoMoviePhysicalShape,
  )(center, world.rotation);
  includePoint(box, min);
  includePoint(box, max);
  return true;
}

function localLinkFrames(
  links: readonly Pick<IAutoMovieRigLink, "id">[],
  joints: readonly Pick<IAutoMovieRigJoint, "parent" | "child" | "frame">[],
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const byParent: Map<string, Pick<IAutoMovieRigJoint, "parent" | "child" | "frame">[]> = new Map();
  const children: Set<string> = new Set();
  for (const joint of joints) {
    children.add(joint.child);
    const list = byParent.get(joint.parent);
    if (list) list.push(joint);
    else byParent.set(joint.parent, [joint]);
  }
  const frames: Map<string, IAutoMovieRigidTransform> = new Map();
  const queue: string[] = [];
  for (const link of links) {
    if (!children.has(link.id)) {
      frames.set(link.id, IDENTITY_RIGID);
      queue.push(link.id);
    }
  }
  for (let head: number = 0; head < queue.length; ++head) {
    const parentId: string = queue[head]!;
    const parentFrame: IAutoMovieRigidTransform = frames.get(parentId)!;
    const outgoing = byParent.get(parentId);
    if (!outgoing) continue;
    const compose = AutoMovieGeometryRigidTransform.prepareCompose(parentFrame);
    for (const joint of outgoing) {
      if (frames.has(joint.child)) continue;
      frames.set(joint.child, compose(joint.frame));
      queue.push(joint.child);
    }
  }
  return frames;
}

function boxExtent(min: IAutoMovieVector3, max: IAutoMovieVector3): number {
  const dx: number = max.x - min.x;
  const dy: number = max.y - min.y;
  const dz: number = max.z - min.z;
  const span: number = Math.max(dx, dy, dz);
  // Subtracting opposite extremes can overflow even for finite endpoints.
  return span > 0 && span < Infinity ? span : 0;
}

function boundsExtent(box: IBounds): number {
  const span: number = Math.max(
    box.maxX - box.minX,
    box.maxY - box.minY,
    box.maxZ - box.minZ,
  );
  // Subtracting opposite extremes can overflow even for finite endpoints.
  return span > 0 && span < Infinity ? span : 0;
}
