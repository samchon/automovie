import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IXpbdBodyMobility } from "./IXpbdBodyMobility";
import { setXpbdBodyMobility } from "./setXpbdBodyMobility";

describe("setXpbdBodyMobility", () => {
  const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
    0,
    true,
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0, w: 1 },
  );

  test("changes the mobility and calls the world back with the body", () => {
    const seen: unknown[] = [];
    const mobility: IXpbdBodyMobility = {
      dynamic: true,
      changed(this: unknown): void {
        seen.push(this);
      },
    };
    setXpbdBodyMobility(mobility, body, false);
    assert.equal(mobility.dynamic, false);
    assert.deepEqual(seen, [body]);
  });

  test("calls nobody back for an unchanged mobility", () => {
    let calls: number = 0;
    const mobility: IXpbdBodyMobility = { dynamic: false, changed: () => void ++calls };
    setXpbdBodyMobility(mobility, body, false);
    assert.equal(calls, 0);
    assert.equal(mobility.dynamic, false);
  });

  test("changes the mobility without a callback", () => {
    const mobility: IXpbdBodyMobility = { dynamic: false, changed: undefined };
    setXpbdBodyMobility(mobility, body, true);
    assert.equal(mobility.dynamic, true);
  });
});
