import type {
  IAutoMovieEnvironmentSupport, IAutoMovieHeightRule, IAutoMovieSurface, IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { acousticClass } from "../family/acousticClass";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { IEnvironmentState } from "./IEnvironmentState";

export function environmentPatch(
  entryId: string, spaceId: string, surface: IAutoMovieSurface, frame: IAutoMovieRigidTransform,
  walkable: boolean, finish: boolean = false,
  prepared?: ReturnType<typeof prepareGroundRule>,
): IEnvironmentState.IPatch {
  const { rotation, position } = frame;
  if (surface.height ? surface.anchor || surface.rampTo : !surface.anchor)
    throw new RangeError("Supply one height rule or an anchor with optional ramp");
  if (rotation.x || rotation.z) throw new RangeError(`Space ${spaceId} leans away from the vertical`);
  const world = preparePoint(frame);
  let rule: IAutoMovieHeightRule;
  if (surface.height?.kind === "graded") {
    if (rotation.y || position.x || position.y || position.z)
      throw new RangeError("Graded surfaces require world coordinates");
    rule = surface.height;
  } else if (surface.height?.kind === "heightfield") {
    if (rotation.y) throw new RangeError("A heightfield must align with the world lattice");
    const h = surface.height;
    if (h.columns < 2 || h.rows < 2 || h.columns * h.rows !== h.samples.length ||
      !(h.spacingX > 0 && h.spacingZ > 0)) throw new RangeError("Invalid heightfield dimensions");
    rule = { ...h, originX: h.originX + position.x, originZ: h.originZ + position.z,
      samples: h.samples.map((y: number): number => y + position.y) };
  } else {
    const anchor = surface.anchor ?? { x: 0, y: 0, z: 0 };
    const end = surface.rampTo ?? anchor;
    const dx: number = end.x - anchor.x;
    const dz: number = end.z - anchor.z;
    const span: number = dx * dx + dz * dz;
    if (surface.rampTo && !(span >= 1e-9)) throw new RangeError("Ramp anchors are too close");
    const ratio: number = span ? (end.y - anchor.y) / span : 0;
    const sx: number = surface.height?.kind === "plane" ? surface.height.slopeX : surface.height ? 0 : dx * ratio;
    const sz: number = surface.height?.kind === "plane" ? surface.height.slopeZ : surface.height ? 0 : dz * ratio;
    const local: number = surface.height?.kind === "plane" ? surface.height.originHeight
      : surface.height?.kind === "constant" ? surface.height.value : anchor.y - sx * anchor.x - sz * anchor.z;
    const slope = rotateVector(rotation, { x: sx, y: 0, z: sz });
    rule = { kind: "plane", originHeight: position.y + local - slope.x * position.x - slope.z * position.z,
      slopeX: slope.x, slopeZ: slope.z };
  }
  const ground = prepared ?? prepareGroundRule(rule);
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    const { x, z } = world(p);
    return { x, z, y: ground.height(x, z) };
  }
  const support: IAutoMovieEnvironmentSupport = {
    entryId, spaceId, surfaceId: entryId + "/" + surface.id, kind: surface.kind,
    material: surface.material ?? null, availableStart: surface.availableStart ?? null,
    acoustic: surface.acoustic ?? acousticClass(surface.material) ?? null,
    boundary: surface.polygon.map(lift), holes: (surface.holes ?? []).map((ring) => ring.map(lift)),
  };
  return { rule, support, walkable, finish };
}
