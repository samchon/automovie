import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointEquineBodyPose } from "./pointEquineBodyPose";
import { turnEquineBodyPose } from "./turnEquineBodyPose";

const PIVOT: IAutoMovieVector3 = { x: 0.1, y: 1.2, z: -0.4 };

describe("turnEquineBodyPose", (): void => {
  test("keeps the pivot, moved only by the shift", (): void => {
    const motion: AutoMovieArchetypeFrame.IMotion = turnEquineBodyPose(12, -7, PIVOT, { x: 0, y: -0.02, z: 0.05 });
    assert.ok(vclose(pointEquineBodyPose(motion, PIVOT), { x: 0.1, y: 1.18, z: -0.35 }, 1e-12));
  });

  test("raises the front for a positive pitch and the +X side for a positive roll", (): void => {
    const pitched: AutoMovieArchetypeFrame.IMotion = turnEquineBodyPose(90, 0, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(pitched.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }, 1e-12));
    const rolled: AutoMovieArchetypeFrame.IMotion = turnEquineBodyPose(0, 90, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(rolled.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
  });

  test("pitches about a heading's lateral axis", (): void => {
    const heading = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const pitched: AutoMovieArchetypeFrame.IMotion = turnEquineBodyPose(90, 0, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, heading);
    // Heading a quarter turn faces +X; pitching raises that forward to +Y.
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(pitched.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 }, 1e-12));
  });
});
