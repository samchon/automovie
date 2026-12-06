import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStageHammerPropArchetype } from "./createStageHammerPropArchetype";

test("puts the striking face on the head's +X side at its centre height, facing +X", (): void => {
  for (const height of [0.85, 1.2]) {
    const hammer = createStageHammerPropArchetype(height === 0.85 ? {} : { height });
    const head = hammer.parts.find((candidate): boolean => candidate.id === "ornament");
    if (head?.geometry.type !== "primitive" || head.geometry.shape.type !== "box" || head.transform === null) assert.fail("ornament");
    const face = hammer.affordance("face");
    assert.ok(Math.abs(face.frame.translation.x - (head.transform.translation.x + head.geometry.shape.width / 2)) <= 1e-15);
    assert.equal(face.frame.translation.y, head.transform.translation.y);
    assert.ok(Math.abs(face.frame.translation.x - 0.18 * height) <= 1e-15);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  }
});
