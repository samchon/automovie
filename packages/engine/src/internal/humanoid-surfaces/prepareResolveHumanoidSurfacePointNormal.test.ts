import type { IAutoMovieBone, IAutoMovieHumanoidSurfaces, IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveHumanoidSurfaceNormal } from "./prepareResolveHumanoidSurfaceNormal";
import { prepareResolveHumanoidSurfacePlace } from "./prepareResolveHumanoidSurfacePlace";
import { prepareResolveHumanoidSurfacePoint } from "./prepareResolveHumanoidSurfacePoint";
import { prepareResolveHumanoidSurfacePointNormal } from "./prepareResolveHumanoidSurfacePointNormal";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("actual surface field demands retain the same rigid bone-local placement", (): void => {
  const half: number = Math.SQRT1_2;
  const rotation: IAutoMovieQuaternion = { x: 0, y: half, z: 0, w: half };
  const origin: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
  const bone: Parameters<ReturnType<typeof prepareResolveHumanoidSurfacePlace>>[0] = {
    worldPosition: origin,
    worldRotation: rotation,
  };
  const local: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const frame: IAutoMovieHumanoidSurfaces.IFrame = {
    bone: "head",
    point: local,
    normal: { x: 1, y: 0, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  };
  const pairFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get forward(): never {
      throw new Error("point/normal does not demand forward");
    },
  };
  const pointFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get normal(): never {
      throw new Error("point does not demand normal");
    },
    get forward(): never {
      throw new Error("point does not demand forward");
    },
  };
  const normalFrame: IAutoMovieHumanoidSurfaces.IFrame = {
    ...frame,
    get point(): never {
      throw new Error("normal does not demand point");
    },
    get forward(): never {
      throw new Error("normal does not demand forward");
    },
  };
  const normalBone: Parameters<ReturnType<typeof prepareResolveHumanoidSurfacePlace>>[0] = {
    worldRotation: rotation,
    get worldPosition(): never {
      throw new Error("normal does not demand parent position");
    },
  };
  const readNormal = prepareResolveHumanoidSurfaceNormal(
    normalFrame,
  );
  const readPair = prepareResolveHumanoidSurfacePointNormal(
    pairFrame,
  );
  const normal: IAutoMovieVector3 = readNormal(normalBone);
  const complete = prepareResolveHumanoidSurfacePlace(frame)(
    bone,
  );
  const pair = readPair(bone);
  const point: IAutoMovieVector3 = prepareResolveHumanoidSurfacePoint(pointFrame)(
    bone,
  );
  const expected: IAutoMovieVector3 = { x: 14, y: 23, z: 28 };
  assert.equal(
    vclose(complete.point, expected, 1e-12) && vclose(pair.point, expected, 1e-12) && vclose(point, expected, 1e-12) &&
    vclose(complete.normal, { x: 0, y: 0, z: -1 }, 1e-12) && vclose(pair.normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    vclose(normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    complete.forward !== undefined && vclose(complete.forward, { x: 1, y: 0, z: 0 }, 1e-12),
    true,
    "actual surface fields follow the literal Y90 rigid transform",
  );
  assert.deepEqual(
    Object.keys(pair),
    ["point", "normal"],
    "the demanded pair owns only point and normal",
  );
  pair.point.x = 777;
  pair.normal.y = 888;
  normal.y = 555;
  complete.forward!.z = 999;
  const again = readPair(bone);
  const normalAgain: IAutoMovieVector3 = readNormal(normalBone);
  assert.equal(
    again !== pair && again.point !== pair.point && again.normal !== pair.normal && point !== local &&
    normalAgain !== normal && normalAgain !== frame.normal && normalAgain !== again.normal &&
    vclose(normalAgain, { x: 0, y: 0, z: -1 }, 1e-12) && Object.is(normal.y, 555) &&
    vclose(again.point, expected, 1e-12) && vclose(again.normal, { x: 0, y: 0, z: -1 }, 1e-12) &&
    Object.is(pair.point.x, 777) && Object.is(pair.normal.y, 888) && Object.is(complete.forward!.z, 999) &&
    vclose(local, { x: 2, y: 3, z: 4 }, 0) && vclose(frame.normal, { x: 1, y: 0, z: 0 }, 0) &&
    vclose(frame.forward!, { x: 0, y: 0, z: 1 }, 0),
    true,
    "every placement owns its wrapper and nested values without repairing earlier outputs",
  );
  rotation.y = 0;
  rotation.w = 1;
  origin.x = -3;
  const moved = readPair(bone);
  assert.equal(
    vclose(moved.point, { x: -1, y: 23, z: 34 }, 1e-12) && vclose(moved.normal, { x: 1, y: 0, z: 0 }, 1e-12) &&
    vclose(again.point, expected, 1e-12) && vclose(normalAgain, { x: 0, y: 0, z: -1 }, 1e-12) &&
    vclose(readNormal(normalBone), { x: 1, y: 0, z: 0 }, 1e-12),
    true,
    "same-object current bone changes cannot replay a previous placed surface",
  );
});
