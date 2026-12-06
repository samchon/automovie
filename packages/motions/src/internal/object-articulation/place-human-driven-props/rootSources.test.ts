import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { rootSources } from "./rootSources";

describe("rootSources", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("identifies independent world, root, offset, and between dependencies and rejects limb/prop targets", () => {
    assert.deepEqual(
      rootSources(
        { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
        "alice",
      ),
      [],
    );
    assert.deepEqual(rootSources({ type: "root" }, "alice"), ["alice"]);
    assert.deepEqual(rootSources({ type: "root", entity: "bob" }, "alice"), ["bob"]);

    assert.deepEqual(
      rootSources(
        {
          type: "offset",
          of: { type: "root", entity: "bob" },
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
          axes: "local",
        },
        "alice",
      ),
      ["bob"],
    );

    assert.deepEqual(
      rootSources(
        {
          type: "between",
          a: { type: "root" },
          b: { type: "root", entity: "bob" },
          share: 0.5,
          axes: "root",
        },
        "alice",
      ),
      ["alice", "bob", "alice"],
    );

    assert.equal(rootSources({ type: "site", site: "palmRight" }, "alice"), undefined);
    assert.equal(rootSources({ type: "held", side: "right" }, "alice"), undefined);
  });
});
