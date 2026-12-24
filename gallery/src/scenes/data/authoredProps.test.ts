import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENES } from "../SCENES";
import { SceneArchetype } from "../package/SceneArchetype";

describe("authored scene props across the catalog", () => {
  // A scene states its props as data, so no type check sees an input that a
  // producer newly requires. Every staged prop is built here instead, but a
  // costume piece fitted to its wearer, which needs the wearer's measure.
  test("every staged prop builds cleanly", () => {
    const failures: string[] = [];
    let checked: number = 0;
    for (const scene of SCENES) {
      let objects: readonly IPlaygroundComposition.IObject[];
      try {
        objects = scene.composition?.objects ?? [];
      } catch (error: unknown) {
        failures.push(`${scene.id}: THREW ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }
      for (const object of objects) {
        if (SceneArchetype.fits(object)) continue;
        ++checked;
        const name: string = `${scene.id}.${object.subject} (${object.producer}/${object.kind ?? "default"})`;
        try {
          const built = SceneArchetype.prepare(object);
          if (!built.success)
            failures.push(
              `${name}: ${built.errors.map(({ path, reason }) => `${path}: ${reason}`).join("; ")}`,
            );
        } catch (error: unknown) {
          failures.push(`${name}: THREW ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
    assert.ok(checked > 0, "at least one staged prop was checked");
    assert.equal(failures.length, 0, `${failures.length} of ${checked} failed:\n${failures.join("\n")}`);
  });
});
