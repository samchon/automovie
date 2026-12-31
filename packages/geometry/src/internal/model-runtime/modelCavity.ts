import type {
  IAutoMovieModelCavityRequest,
  IAutoMovieModelCavitySample,
  IAutoMovieModelPlace,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { compose, identity, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { placeSeparationPart } from "../shape-separation/placeSeparationPart";
import { prepareSeparationHull } from "../shape-separation/prepareSeparationHull";
import { separateCores } from "../shape-separation/separateCores";
import { add } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import type { ModelIssues } from "./ModelIssues";
import { admitModelSolid } from "./admitModelSolid";
import { modelSolidCore } from "./modelSolidCore";
import { packPlace } from "./packPlace";
import type { poseModel } from "./poseModel";
import { posedCores } from "./posedCores";
import type { prepareModelCores } from "./prepareModelCores";
import { touchDistance } from "./touchDistance";

/**
 * Measure the contents in the cavity's axes. Only a transfer needs the gate's swept
 * clearance. The room is given for a load that stands out of the cavity too, negative
 * where it does, and what does not fit or pass is told beside it.
 */
export function modelCavity(
  record: IModelRecord, cores: ReturnType<typeof prepareModelCores>, posed: ReturnType<ReturnType<typeof poseModel>>,
  state: IAutoMovieModelReader.IState, request: IAutoMovieModelCavityRequest, issues: ModelIssues,
  resolvedSite?: IAutoMovieModelPlace,
): IAutoMovieModelCavitySample {
  const { id, load, transfer } = request;
  let site: IAutoMovieModelPlace | undefined = resolvedSite;
  if (!site) {
    const index: number = record.model.affordances.findIndex((item) => item.id === id);
    if (index >= 0) {
      const candidate: IAutoMovieModelPlace | undefined = posed.site
        ? posed.site(index)
        : posed.affordances[index];
      if (candidate?.id === id) site = candidate;
    }
    site ??= posed.affordances.find((item) => item.id === id);
  }
  if (!site) throw new RangeError(`Missing cavity ${id}`);
  const { width, depth, height, gate } = site;
  if (!width || !height || !depth || Math.min(width, depth, height) <= 0)
    throw new RangeError(`Missing positive dimensions for ${id}`);
  if (!load.shapes.length) throw new RangeError(`No shapes for ${load.id}`);
  const joint = gate !== undefined
    ? record.joints.find((item) => item.id === gate)
    : undefined;
  // Nothing closes a cavity whose gate is not there.
  if ((gate !== undefined || site.retention === "lid-closed") && !joint)
    issues.tell("model.cavity", "reference", ["id"], `Missing gate of ${id}`, gate ?? null);
  const closed = joint && state[joint.id]!.every((value, i) => value === (joint.axes[i]!.home ?? 0));
  const parent: IAutoMovieTransform = frame(load.pose);
  const pose = { position: parent.translation, rotation: parent.rotation };
  const shapes: IAutoMoviePhysicalShape[] = load.shapes.flatMap((shape, i) =>
    issues.attempt("model.cavity", ["load", "shapes", i], () => admitModelSolid(shape)) ?? []);
  const room = { width: Infinity, height: Infinity, depth: Infinity };
  let floor: number = Infinity;
  let maxAbsX: number = width;
  let maxAbsY: number = height;
  let maxAbsZ: number = depth;
  for (const shape of shapes) {
    const project = preparePhysicalShapeSpan(shape);
    const [x0, x1] = project(pose, { x: 1, y: 0, z: 0 });
    const [z0, z1] = project(pose, { x: 0, y: 0, z: 1 });
    const [y0, y1] = project(pose, { x: 0, y: 1, z: 0 });
    maxAbsX = Math.max(maxAbsX, Math.abs(x0), Math.abs(x1));
    maxAbsY = Math.max(maxAbsY, Math.abs(y0), Math.abs(y1));
    maxAbsZ = Math.max(maxAbsZ, Math.abs(z0), Math.abs(z1));
    room.width = Math.min(room.width, width / 2 + x0, width / 2 - x1);
    room.depth = Math.min(room.depth, depth / 2 + z0, depth / 2 - z1);
    room.height = Math.min(room.height, height - y1);
    floor = Math.min(floor, y0);
  }
  // Own span projection can overflow binary64 or leave the initial Infinity sentinel.
  if (
    [room.width, room.depth, room.height].some((value) => Math.abs(value) === Infinity)
  )
    throw new RangeError(`No shape of ${load.id} could be measured in ${id}`);
  // Distinguish binary64 decimal/span rounding from genuine cavity excess.
  const tolW: number = 16 * Number.EPSILON * maxAbsX;
  const tolD: number = 16 * Number.EPSILON * maxAbsZ;
  const tolH: number = 16 * Number.EPSILON * maxAbsY;
  if (room.width < 0 && room.width >= -tolW) room.width = 0;
  if (room.depth < 0 && room.depth >= -tolD) room.depth = 0;
  if (room.height < 0 && room.height >= -tolH) room.height = 0;
  if (floor < 0 && floor >= -tolH) floor = 0;
  for (const key of ["width", "depth", "height"] as const)
    if (
      key === "height" ? floor < 0 || (closed && room.height < 0) : room[key] < 0
    )
      issues.tell("model.cavity", "range", [id, key], `${load.id} exceeds the ${key} of ${id}.`, load.id);
  if (transfer && joint) {
    const links = new Set([joint.id]);
    const parts: string[] = [];
    for (const item of record.joints) {
      if (item.parent && links.has(item.parent)) links.add(item.id);
      if (links.has(item.id)) parts.push(...item.parts);
    }
    const lost = (reason: string, part: string): void =>
      issues.tell("model.cavity", "reference", [id, "gate"], reason, part);
    const obstacles: readonly IPlacedCore[] = posedCores(
      record,
      cores,
      posed,
      parts,
      lost,
      issues,
    );
    if (!obstacles.length) lost(`Missing gate solids on ${joint.id}`, joint.id);
    const start = compose(site.frame, parent);
    const offset = rotateVector(site.frame.rotation, transfer);
    const place: Float64Array = packPlace(identity());
    const paths: readonly IPlacedCore[] = shapes.map((shape) => {
      // Translation of a convex core spans exactly the hull of its two endpoint copies.
      const { points, radius } = modelSolidCore(shape, start);
      return { place, core: prepareSeparationHull([...points, ...points.map((
        p: IAutoMovieVector3,
      ) => add(p, offset))], radius) };
    });
    const obsCount: number = obstacles.length;
    const obsCentres: Float64Array = new Float64Array(3 * obsCount);
    const obsReach: Float64Array = new Float64Array(obsCount);
    const obsErr: Float64Array = new Float64Array(obsCount);
    for (let j: number = 0; j < obsCount; ++j) {
      const { core, place: obsPlace }: IPlacedCore = obstacles[j]!;
      placeSeparationPart(obsPlace, 0, core.centre, obsCentres, 3 * j);
      const reach: number = core.reach;
      obsReach[j] = reach;
      const size: number =
        Math.abs(obsPlace[0]!) +
        Math.abs(obsPlace[1]!) +
        Math.abs(obsPlace[2]!) +
        Math.abs(core.centre[0]!) +
        Math.abs(core.centre[1]!) +
        Math.abs(core.centre[2]!) +
        reach;
      obsErr[j] = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
    }
    let work: ISeparationWorkspace | undefined;
    let blocked: boolean = false;
    for (let i: number = 0; i < paths.length && !blocked; ++i) {
      const a: IPlacedCore = paths[i]!;
      const acx: number = a.core.centre[0]!;
      const acy: number = a.core.centre[1]!;
      const acz: number = a.core.centre[2]!;
      const ar: number = a.core.reach;
      const ae: number =
        64 *
        (Number.EPSILON *
          (Math.abs(acx) + Math.abs(acy) + Math.abs(acz) + ar) +
          Number.MIN_VALUE);
      for (let j: number = 0; j < obsCount; ++j) {
        const b: IPlacedCore = obstacles[j]!;
        const limit: number = touchDistance(a, b);
        const dist: number = hypotBinary64(
          acx - obsCentres[3 * j]!,
          acy - obsCentres[3 * j + 1]!,
          acz - obsCentres[3 * j + 2]!,
        );
        if (dist - ar - obsReach[j]! - ae - obsErr[j]! > limit) continue;
        work ??= createSeparationWorkspace(
          [...paths, ...obstacles].map(({ core }) => core),
        );
        if (
          separateCores(a.core, a.place, 0, b.core, b.place, 0, limit, work, null)
        ) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked)
      issues.tell("model.cavity", "contact", [id, "gate"],
        `Cannot clear ${joint.id} while transferring ${load.id}.`, joint.id);
  }
  return { type: "cavity", room };

  function frame(raw: IAutoMovieRigidTransform): IAutoMovieTransform {
    return admitRigidTransform(of(raw.position, raw.rotation));
  }
}
