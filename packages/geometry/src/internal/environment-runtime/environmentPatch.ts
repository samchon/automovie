import type {
  IAutoMovieEnvironmentSupport,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { IEnvironmentState } from "./IEnvironmentState";

/**
 * Lay a surface in the world as a patch of ground. A flat one may lean with its frame
 * in any way that leaves its upper side up, as a deck, a gangway or a tipped plate does.
 */
export function environmentPatch(
  entryId: string, spaceId: string, surface: IAutoMovieSurface, frame: IAutoMovieRigidTransform,
  walkable: boolean, finish: boolean = false,
  prepared?: ReturnType<typeof prepareGroundRule>,
): IEnvironmentState.IPatch {
  const { rotation, position } = frame;
  const world = preparePoint(frame);
  /** The surface's own height at a place of its own plan, where it is flat. */
  let own: (x: number, z: number) => number = () => 0;
  let rule: IAutoMovieHeightRule;
  if (surface.height.kind === "graded") {
    if (
      rotation.x ||
      rotation.y ||
      rotation.z ||
      position.x ||
      position.y ||
      position.z
    )
      throw new RangeError("Graded surfaces require world coordinates");
    rule = surface.height;
  } else if (surface.height.kind === "heightfield") {
    if (rotation.x || rotation.y || rotation.z)
      throw new RangeError("A heightfield must align with the world lattice");
    const h = surface.height;
    if (h.columns < 2 || h.rows < 2 || h.columns * h.rows !== h.samples.length ||
      h.spacingX <= 0 || h.spacingZ <= 0) throw new RangeError("Invalid heightfield dimensions");
    rule = { ...h, originX: h.originX + position.x, originZ: h.originZ + position.z,
      samples: h.samples.map((y: number): number => y + position.y) };
  } else {
    const flat = surface.height;
    const sx: number = flat.kind === "plane" ? flat.slopeX : 0;
    const sz: number = flat.kind === "plane" ? flat.slopeZ : 0;
    const local: number = flat.kind === "plane"
      ? flat.originHeight
      : flat.value;
    own = (x, z) => local + sx * x + sz * z;
    const up = rotateVector(rotation, { x: -sx, y: 1, z: -sz });
    if (up.y <= 0)
      throw new RangeError(`Surface ${surface.id} of ${spaceId} leans past the upright and bears nothing`);
    const [slopeX, slopeZ]: [number, number] = [-up.x / up.y, -up.z / up.y];
    const foot = world({ x: 0, y: local, z: 0 });
    rule =
      { kind: "plane", originHeight: foot.y - slopeX * foot.x - slopeZ * foot.z, slopeX, slopeZ };
  }
  const ground = prepared ?? prepareGroundRule(rule);
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    const { x, z } = world({ x: p.x, y: own(p.x, p.z), z: p.z });
    return { x, z, y: ground.height(x, z) };
  }
  const support: IAutoMovieEnvironmentSupport = {
    entryId,
    spaceId,
    surfaceId: entryId + "/" + surface.id,
    kind: surface.kind,
    material: surface.material ?? null,
    load: surface.load ?? null,
    pressure: surface.pressure ?? null,
    availableStart: surface.availableStart ?? null,
    acoustic: surface.acoustic ?? materialSound(surface.material) ?? null,
    boundary: surface.polygon.map(lift),
    holes: (surface.holes ?? []).map((ring) => ring.map(lift)),
  };
  return { rule, support, walkable, finish };
}
