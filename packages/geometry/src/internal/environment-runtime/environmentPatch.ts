import type {
  IAutoMovieEnvironmentSupport,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { materialSound } from "../physical-material/materialSound";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { planeHeight } from "../surface-ground/planeHeight";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import type { IEnvironmentState } from "./IEnvironmentState";
import { isUprightFrame } from "./isUprightFrame";

/**
 * Lay a surface in the world as a patch of ground. A flat one may lean with its frame
 * in any way that leaves its upper side up, as a deck, a gangway or a tipped plate does.
 *
 * When a non-upright `layerFrame` is supplied, the height rule is computed in the
 * layer's local frame (`+Y` up) while `support.boundary` and `support.holes` are
 * returned in world coordinates. Upright layers keep the world axes bit for bit.
 */
export function environmentPatch(
  entryId: string, spaceId: string, surface: IAutoMovieSurface, frame: IAutoMovieRigidTransform,
  walkable: boolean, finish: boolean = false,
  prepared?: ReturnType<typeof prepareGroundRule>,
  layerFrame?: IAutoMovieRigidTransform,
): IEnvironmentState.IPatch {
  const turned: IAutoMovieRigidTransform | undefined = layerFrame && !isUprightFrame(layerFrame)
    ? layerFrame
    : undefined;
  const effectiveFrame: IAutoMovieRigidTransform = turned
    ? prepareCompose(inverse(turned))(frame)
    : frame;
  const { rotation, position } = effectiveFrame;
  const localToSpace = preparePoint(effectiveFrame);
  const spaceToWorld = turned ? preparePoint(turned) : undefined;
  /** The surface's own height at a place of its own plan, where it is flat. */
  let own: (x: number, z: number) => number = () => 0;
  let rule: IAutoMovieHeightRule;
  if (surface.height.kind === "graded") {
    if (
      turned ||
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
    if (turned || rotation.x || rotation.y || rotation.z)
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
    own = (x, z) => planeHeight(local, sx, sz, x, z);
    const up = rotateVector(rotation, { x: -sx, y: 1, z: -sz });
    if (up.y <= 0)
      throw new RangeError(`Surface ${surface.id} of ${spaceId} leans past the upright and bears nothing`);
    const [slopeX, slopeZ]: [number, number] = [-up.x / up.y, -up.z / up.y];
    const foot = localToSpace({ x: 0, y: local, z: 0 });
    rule =
      { kind: "plane", originHeight: planeHeight(foot.y, -slopeX, -slopeZ, foot.x, foot.z), slopeX, slopeZ };
  }
  const ground = prepared ?? prepareGroundRule(rule);
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    const { x, z } = localToSpace({ x: p.x, y: own(p.x, p.z), z: p.z });
    const inSpace: IAutoMovieVector3 = { x, z, y: ground.height(x, z) };
    return spaceToWorld ? spaceToWorld(inSpace) : inSpace;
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
  return { rule, support, walkable, finish, ...(turned ? { layerFrame: turned } : {}) };
}
