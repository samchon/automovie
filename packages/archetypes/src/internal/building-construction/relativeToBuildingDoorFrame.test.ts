import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { buildingFrame } from "./buildingFrame";
import { relativeToBuildingDoorFrame } from "./relativeToBuildingDoorFrame";

const HALF = AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.create(0, 1, 0))(180);

test("subtracts a translated frame's origin", (): void => {
  const relative = relativeToBuildingDoorFrame(buildingFrame({ x: 1, y: 2, z: 3 }), buildingFrame({ x: 0.5, y: 0, z: -1 }));
  assert.deepEqual(relative.translation, { x: 0.5, y: 2, z: 4 });
});

test("reflects a point through a half-turned leaf frame", (): void => {
  const relative = relativeToBuildingDoorFrame(buildingFrame({ x: 1, y: 2, z: 0.5 }), buildingFrame({ x: 0.4, y: 0, z: 0 }, HALF));
  const { x, y, z } = relative.translation;
  assert.ok(nclose(x, -0.6, 1e-12) && nclose(y, 2, 1e-12) && nclose(z, -0.5, 1e-12), JSON.stringify(relative.translation));
});

test("composes back with the frame to the original transform", (): void => {
  const frame: IAutoMovieTransform = buildingFrame({ x: 0.4, y: 0.1, z: -0.2 }, HALF);
  const original: IAutoMovieTransform = buildingFrame(
    { x: 1, y: 2, z: 0.5 },
    AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.create(1, 0, 0))(30),
  );
  const back = AutoMovieArchetypeFrame.compose(frame, relativeToBuildingDoorFrame(original, frame));
  assert.ok(
    nclose(back.translation.x, original.translation.x, 1e-12) &&
      nclose(back.translation.y, original.translation.y, 1e-12) &&
      nclose(back.translation.z, original.translation.z, 1e-12),
    JSON.stringify(back.translation),
  );
  const dot: number =
    back.rotation.x * original.rotation.x +
    back.rotation.y * original.rotation.y +
    back.rotation.z * original.rotation.z +
    back.rotation.w * original.rotation.w;
  assert.ok(nclose(Math.abs(dot), 1, 1e-12), String(dot));
});
