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
  "createSeat",
  "createCart",
  "createVessel",
  "createCookingPot",
  "createBag",
  "createGuitar",
  "createUprightPiano",
  "createSideDrum",
  "createPaper",
  "createPen",
  "createDrinkware",
  "createTableware",
  "createHat",
  "createGlove",
  "createLaceUpShoe",
  "createStageFootwear",
  "createStageJacket",
  "createDinghy",
  "createDoubleScull",
]);

describe("authored scene props across the catalog", () => {
  test("every staged prop in the covered authored families builds cleanly", () => {
    const failures: string[] = [];
    let checked: number = 0;
    for (const scene of SCENES) {
      for (const object of scene.composition?.objects ?? []) {
        if (!COVERED_PRODUCERS.has(object.producer)) continue;
        ++checked;
        try {
          const built = SceneArchetype.prepare(object);
          if (!built.success) {
            failures.push(
              `${scene.id}.${object.subject} (${object.producer}/${object.kind ?? "default"}): ` +
                built.errors.map(({ path, reason }) => `${path}: ${reason}`).join("; "),
            );
          }
        } catch (error: unknown) {
          failures.push(
            `${scene.id}.${object.subject} (${object.producer}/${object.kind ?? "default"}): THREW ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    }
    assert.ok(checked > 0, "at least one staged prop was checked");
    assert.equal(failures.length, 0, `${failures.length} of ${checked} failed:\n${failures.join("\n")}`);
  });
});
