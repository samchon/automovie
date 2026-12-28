import {
  AutoMovieGeometryModel,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTolerance,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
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

/** Default staging clock tolerance (seconds); time is an unrelated unit not governed by visual spatial bounds. */
const DEFAULT_CLOCK_TOLERANCE: number = 0.001;

const IDENTITY_RIGID: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Derive the default `IAutoMovieTolerance` for `parts.scene` and `parts.stage` under
 * `IAutoMovieVisualApproximationPolicy`.
 *
 * Measures each distinct compiled part-model and rig once in local rest coordinates
 * (never world coordinates or distance from the world origin) and uses the smallest
 * positive local extent so every body stays within `<= 0.5%` of its own extent. When all
 * bodies have zero extent, falls back to the smallest positive local feature extent of the
 * enclosing `space`; if none exists, returns `null` so the caller reports a `missing`
 * finding at `["tolerance"]`.
 */
export function defaultPartSceneTolerance(props: {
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
}): IAutoMovieTolerance | null {
  let minPositive: number = Infinity;
  let maxDistanceCap: number = Infinity;
  let maxAngleCap: number = AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
  const record = (extent: number): void => {
    if (Number.isFinite(extent) && extent > 0 && extent < minPositive)
      minPositive = extent;
  };
  const recordLinearCap = (cap: number): void => {
    if (Number.isFinite(cap) && cap > 0 && cap < maxDistanceCap)
      maxDistanceCap = cap;
  };
  const recordLinearMargin = (margin: number): void => {
    if (Number.isFinite(margin) && margin > 0) recordLinearCap(margin * 0.25);
  };
  const recordAngularMargin = (margin: number): void => {
    if (Number.isFinite(margin) && margin > 0) {
      const cap: number = margin * 0.1;
      if (cap < maxAngleCap) maxAngleCap = cap;
    }
  };
  const recordAngularCap = (cap: number): void => {
    if (Number.isFinite(cap) && cap > 0 && cap < maxAngleCap)
      maxAngleCap = cap;
  };
  for (const compiled of props.partModels) {
    if (compiled !== null) {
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
  for (const rig of props.rigs) {
    record(rigLocalExtent(rig.links, rig.joints));
    collectRigMechanismScales(
      rig.joints,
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
    record(spaceLocalExtent(props.space));
  }
  if (minPositive === Infinity) return null;
  const visualDistance: number = AutoMovieGeometryTolerance.positionTolerance(minPositive);
  if (!Number.isFinite(visualDistance)) return null;
  const distance: number = Math.min(visualDistance, maxDistanceCap);
  return {
    distance,
    angle: maxAngleCap,
    time: DEFAULT_CLOCK_TOLERANCE,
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
  if (Number.isFinite(least) && Number.isFinite(most)) {
    const width: number = most - least;
    if (width > 0) emit(width);
  }
  if (axis.range !== null) {
    const [low, high] = axis.range;
    if (Number.isFinite(low) && Number.isFinite(least) && least > low)
      emit(least - low);
    if (Number.isFinite(high) && Number.isFinite(most) && high > most)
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
    for (const axis of joint.axes) {
      const kind: "linear" | "angular" = axis.unit === "m" ? "linear" : "angular";
      const range: readonly [number, number] | null =
        axis.range && Number.isFinite(axis.range[0]) && Number.isFinite(axis.range[1])
          ? axis.range
          : null;
      const entry: IAxisScale = { kind, range };
      axes.set(`${joint.id}.${axis.channel}`, entry);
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
      if (Number.isFinite(travel) && travel > 0) recordLinear(travel);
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
      channel.range && Number.isFinite(channel.range[0]) && Number.isFinite(channel.range[1])
        ? channel.range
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
  for (const latch of compiled.latches) {
    recordConditionMargins(
      axes.get(latch.by),
      { least: latch.free[0], most: latch.free[1] },
      recordLinearMargin,
      recordAngularMargin,
    );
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
    if (joint.motion.type !== "axes") continue;
    for (const axis of joint.motion.axes) {
      const kind: "linear" | "angular" = axis.motion === "slide" ? "linear" : "angular";
      const range: readonly [number, number] | null =
        axis.range !== null && Number.isFinite(axis.range.least) && Number.isFinite(axis.range.most)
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
      channel.range !== null && Number.isFinite(channel.range.least) && Number.isFinite(channel.range.most)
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
): number {
  let minPositive: number = Infinity;
  const record = (extent: number): void => {
    if (extent > 0 && extent < minPositive) minPositive = extent;
  };
  for (const occurrence of placed.occurrences)
    record(partModelLocalExtent(occurrence.compiled));
  for (const opening of placed.openings)
    record(partModelLocalExtent(opening.compiled));
  for (const way of placed.ways ?? []) {
    for (const section of way.sections) {
      if (section.scene.parts.length > 0) {
        try {
          const { min, max } = AutoMovieGeometryModel.restExtent(section.scene.parts);
          record(boxExtent(min, max));
        } catch {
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
  if (compiled.scene.parts.length > 0) {
    try {
      const { min, max } = AutoMovieGeometryModel.restExtent(compiled.scene.parts);
      const span: number = boxExtent(min, max);
      if (span > 0) return span;
    } catch {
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

function includePoint(box: IBounds, point: IAutoMovieVector3): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.z)) return;
  if (point.x < box.minX) box.minX = point.x;
  if (point.y < box.minY) box.minY = point.y;
  if (point.z < box.minZ) box.minZ = point.z;
  if (point.x > box.maxX) box.maxX = point.x;
  if (point.y > box.maxY) box.maxY = point.y;
  if (point.z > box.maxZ) box.maxZ = point.z;
}

function includeSolid(
  box: IBounds,
  solid: IAutoMovieRigSolid | IAutoMovieCompilerQueryContext.IData<IAutoMovieRigSolid>,
  linkFrame: IAutoMovieRigidTransform,
): boolean {
  if (solid.kind === "terrain") return false;
  if (solid.kind === "mesh") {
    const world: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(
      linkFrame,
    )(solid.transform);
    const placePoint = AutoMovieGeometryRigidTransform.preparePoint(world);
    const { positions } = solid;
    let added: boolean = false;
    for (let i: number = 0; i + 2 < positions.length; i += 3) {
      includePoint(box, placePoint({
        x: positions[i]!,
        y: positions[i + 1]!,
        z: positions[i + 2]!,
      }));
      added = true;
    }
    return added;
  }
  if (solid.kind === "cylinder") {
    const world: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(
      linkFrame,
    )(solid.transform);
    const axis: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareDirection(world)({
      x: 0,
      y: 1,
      z: 0,
    });
    const r: number = solid.radius;
    const h: number = solid.halfLength;
    const hx: number = h * Math.abs(axis.x) + r * Math.sqrt(Math.max(0, 1 - axis.x * axis.x));
    const hy: number = h * Math.abs(axis.y) + r * Math.sqrt(Math.max(0, 1 - axis.y * axis.y));
    const hz: number = h * Math.abs(axis.z) + r * Math.sqrt(Math.max(0, 1 - axis.z * axis.z));
    includePoint(box, { x: world.position.x - hx, y: world.position.y - hy, z: world.position.z - hz });
    includePoint(box, { x: world.position.x + hx, y: world.position.y + hy, z: world.position.z + hz });
    return hx > 0 || hy > 0 || hz > 0;
  }
  const { min, max } = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(
    solid as IAutoMoviePhysicalShape,
  )(linkFrame);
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
  return Number.isFinite(span) && span > 0 ? span : 0;
}

function boundsExtent(box: IBounds): number {
  if (!Number.isFinite(box.minX) || !Number.isFinite(box.maxX)) return 0;
  const span: number = Math.max(
    box.maxX - box.minX,
    box.maxY - box.minY,
    box.maxZ - box.minZ,
  );
  return Number.isFinite(span) && span > 0 ? span : 0;
}
