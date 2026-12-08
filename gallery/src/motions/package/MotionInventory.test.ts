import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MotionInventory } from "./MotionInventory";

describe("MotionInventory.templates", () => {
  /**
   * Every public action template plays under its own gallery name.
   *
   * `PUBLIC_NAMES` is typed from the package's exports, so the type check
   * fails on a public template it does not name. This case fails when an
   * internal motion or another public template takes that name instead, so
   * the name a scene writes plays the public template with its own
   * parameters.
   */
  test("binds each public template under its own name", () => {
    const wrong: string[] = [];
    for (const [owner, members] of Object.entries(MotionInventory.PUBLIC_NAMES))
      for (const [member, name] of Object.entries(
        members as Record<string, string>,
      )) {
        const expression: string = `${owner}.${member}`;
        const source: MotionInventory.ISource | undefined =
          MotionInventory.templates.get(name)?.source;
        if (source?.expression !== expression || source.public !== true)
          wrong.push(`${name}: ${source?.expression ?? "unbound"}, not ${expression}`);
      }
    assert.deepEqual(wrong, []);
  });
});
