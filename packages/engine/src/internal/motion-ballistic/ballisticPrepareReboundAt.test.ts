import type { IAutoMovieProjectileState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { SCENE_REBOUND } from "./SCENE_REBOUND";
import { ballisticPrepareReboundAt } from "./ballisticPrepareReboundAt";

describe("ballisticPrepareReboundAt", (): void => {
  test("hands back the film-clock reader a scene-bound continuation carries", (): void => {
    const read = (t: number): IAutoMovieProjectileState => ({
      position: { x: t, y: 0, z: 0 },
      velocity: { x: 1, y: 0, z: 0 },
    });
    assert.equal(ballisticPrepareReboundAt({ [SCENE_REBOUND]: read, kind: "roll", start: 0.5 }), read);
  });

  test("refuses a plain continuation segment", (): void => {
    assert.throws(
      (): unknown => ballisticPrepareReboundAt({ kind: "rest", start: 1, position: { x: 0, y: 0, z: 0 } }),
      TypeError,
    );
  });
});
