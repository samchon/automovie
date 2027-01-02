import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { textsOf } from "./textsOf";

describe("textsOf", (): void => {
  test("reads numeric rows once without stacking their elements", (): void => {
    for (const width of [128, 256]) {
      const row: number[] = Array.from({ length: width }, (_, i) => i);
      const input: unknown[] = [row, undefined, false, "name", null, row];
      const pushed: watchHost.IWatched<watchHost.IWatched<Set<string>>> =
        watchHost(Array.prototype, "push", () =>
          watchHost(Object, "values", () => textsOf(input)),
        );
      assert.deepEqual([...pushed.value.value], ["name"]);
      assert.deepEqual(pushed.value.calls, [[input], [row], [row]]);
      assert.deepEqual(pushed.calls, [[row], ["name"], [row]]);
    }
  });

  test("keeps getter and text order across aliases, sparse arrays and extensions", (): void => {
    const events: string[] = [];
    const shared: { readonly name: string } = {
      get name(): string {
        events.push("name");
        return "shared";
      },
    };
    const sparse: string[] = [];
    sparse[3] = "item";
    Object.assign(sparse, { extra: { location: "extension" } });
    const found: Set<string> = textsOf({
      get left(): typeof shared {
        events.push("left");
        return shared;
      },
      sparse,
      get right(): typeof shared {
        events.push("right");
        return shared;
      },
      view: Object.assign(new Uint32Array(1), { extra: "ignored" }),
      last: "last",
    });
    assert.deepEqual(events, ["left", "right", "name", "name"]);
    assert.deepEqual([...found], ["last", "shared", "extension", "item"]);
    found.add("local");
    assert.deepEqual([...textsOf(sparse)], ["extension", "item"]);
    assert.deepEqual([...textsOf("root")], ["root"]);
    assert.equal(textsOf(undefined).size, 0);
  });
});
