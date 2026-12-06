import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { setXpbdBodyDynamic } from "./setXpbdBodyDynamic";

describe("setXpbdBodyDynamic", () => {
  test("sets the mobility and drops a scheduled kinematic target", () => {
    const body = { dynamic: false, next: { position: { x: 0, y: 0, z: 0 } } } as unknown as AutoMovieEngineXpbdBody;
    setXpbdBodyDynamic(body, true);
    assert.equal(body.dynamic, true);
    assert.equal(body.next, undefined);
  });
});
