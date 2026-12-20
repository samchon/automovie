import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES } from "../SCENES";
import { SceneArchetype } from "../package/SceneArchetype";

const COVERED_PRODUCERS: ReadonlySet<string> = new Set([
  "createTable",
  "createTray",
  "createCarryBasket",
  "createTool",
  "createHammer",
  "createHandSaw",
  "createScrewdriver",
  "createSpoon",
  "createLongTool",
  "createDesktopKeyboard",
]);

describe("authored table, tray, basket, tool and keyboard scene props", () => {
  test("every staged table, tray, basket, tool and keyboard builds without missing authored measurements", () => {
    const failures: string[] = [];
    let checked: number = 0;
    for (const scene of SCENES) {
      for (const object of scene.composition?.objects ?? []) {
        if (!COVERED_PRODUCERS.has(object.producer)) continue;
        ++checked;
        const built = SceneArchetype.prepare(object);
        if (!built.success) {
          failures.push(
            `${scene.id}.${object.subject} (${object.producer}/${object.kind ?? "default"}): ` +
              built.errors.map(({ path, reason }) => `${path}: ${reason}`).join("; "),
          );
        }
      }
    }
    assert.ok(checked > 0, "at least one covered scene prop was checked");
    assert.deepEqual(failures, []);
  });
});
