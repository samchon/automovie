import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { earEquineExpressionPose } from "./earEquineExpressionPose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const EAR: IAutoMovieModelPart = {
  id: "leftEar",
  name: null,
  geometry: { type: "primitive", shape: { type: "box", width: 0.06, height: 0.16, depth: 0.01 } },
  material: null,
  attachedBone: null,
  transform: null,
};
const FRAME: IAutoMovieTransform = {
  translation: { x: 0.06, y: 2.08, z: 1.1 },
  rotation: AutoMovieEngineQuaternion.identity(),
  scale: { x: 1, y: 1, z: 1 },
};
const ROOT: IAutoMovieVector3 = { x: 0.06, y: 2, z: 1.1 };
const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();

function axis(frame: IAutoMovieTransform): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP);
}

function root(frame: IAutoMovieTransform): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(frame.translation, AutoMovieEngineVector3.scale(axis(frame), 0.08));
}

describe("earEquineExpressionPose", (): void => {
  test("keeps an undriven ear", (): void => {
    assert.equal(earEquineExpressionPose(EAR, FRAME, undefined, 1, IDENTITY), FRAME);
    assert.equal(earEquineExpressionPose(EAR, FRAME, { direction: { x: 0, y: 0, z: 1 }, share: 0 }, 1, IDENTITY), FRAME);
  });

  test("points a fully driven ear along its carriage about its root", (): void => {
    const turned: IAutoMovieTransform = earEquineExpressionPose(EAR, FRAME, { direction: { x: 1, y: 0, z: 1 }, share: 1 }, 1, IDENTITY);
    assert.ok(vclose(axis(turned), { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, 1e-12));
    assert.ok(vclose(root(turned), ROOT, 1e-12));
  });

  test("mirrors the carriage's lateral part for the right ear", (): void => {
    const turned: IAutoMovieTransform = earEquineExpressionPose(EAR, FRAME, { direction: { x: 1, y: 0, z: 1 }, share: 1 }, -1, IDENTITY);
    assert.ok(vclose(axis(turned), { x: -Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, 1e-12));
  });

  test("turns the share of the way, carried into the head's frame", (): void => {
    const half: IAutoMovieTransform = earEquineExpressionPose(EAR, FRAME, { direction: { x: 0, y: 0, z: 1 }, share: 0.5 }, 1, IDENTITY);
    assert.ok(nclose(AutoMovieEngineVector3.dot(axis(half), UP), Math.cos(Math.PI / 4), 1e-12));
    // A head yawed a quarter turn carries the forward carriage to +X.
    const yawed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(UP)(90);
    const carried: IAutoMovieTransform = earEquineExpressionPose(EAR, FRAME, { direction: { x: 0, y: 0, z: 1 }, share: 1 }, 1, yawed);
    assert.ok(vclose(axis(carried), { x: 1, y: 0, z: 0 }, 1e-12));
  });
});
