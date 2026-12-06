import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireEnvironmentFrame } from "./requireEnvironmentFrame";

const FRAME: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};

test("admits a rigid frame", (): void => {
  assert.doesNotThrow(() => requireEnvironmentFrame(FRAME, "set.anchors.door"));
});

test("refuses a positive scale other than one, naming the path", (): void => {
  for (const scale of [{ x: 2, y: 1, z: 1 }, { x: 1, y: 0.5, z: 1 }])
    assert.throws(() => requireEnvironmentFrame({ ...FRAME, scale }, "set.anchors.door"), /^Error: set\.anchors\.door\.scale: environment frames require unit scale$/);
});

test("refuses a malformed component at its own path first", (): void => {
  assert.throws(
    () => requireEnvironmentFrame({ ...FRAME, scale: { x: 1, y: 1, z: -1 } }, "set.anchors.door"),
    /^Error: set\.anchors\.door\.scale\.z: /,
  );
  assert.throws(
    () => requireEnvironmentFrame({ ...FRAME, rotation: { x: 0, y: 1, z: 0, w: 1 } }, "set.anchors.door"),
    /^Error: set\.anchors\.door\.rotation/,
  );
});
