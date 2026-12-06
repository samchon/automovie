import type { IAutoMoviePolygonBodyCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyPolygonBodyCue } from "./copyPolygonBodyCue";

const rotation = { x: 0, y: 0, z: 0, w: 1 };

describe("copyPolygonBodyCue", (): void => {
  test("copies a detach cue with fresh rotation and translation", (): void => {
    const cue = { kind: "detach", subject: "a", bone: "head", at: 1, duration: 2, rotation, translation: { x: 1, y: 2, z: 3 } } as unknown as IAutoMoviePolygonBodyCue;
    const copy = copyPolygonBodyCue(cue);
    assert.deepEqual(copy, cue);
    assert.notEqual(copy.rotation, cue.rotation);
    assert.notEqual((copy as { translation: unknown }).translation, (cue as { translation: unknown }).translation);
  });

  test("a bend cue carries no translation, even a stray one", (): void => {
    const cue = { kind: "bend", subject: "a", bone: "spine", at: 0, duration: 1, rotation, translation: { x: 9, y: 9, z: 9 } } as unknown as IAutoMoviePolygonBodyCue;
    assert.deepEqual(copyPolygonBodyCue(cue), { kind: "bend", subject: "a", bone: "spine", at: 0, duration: 1, rotation });
  });
});
