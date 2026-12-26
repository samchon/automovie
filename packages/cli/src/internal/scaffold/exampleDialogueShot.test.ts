import type { IAutoMovieShotBound } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as dialogueShot from "../../../scaffold/production/src/examples/dialogueShot";
import { moment } from "../../../scaffold/production/src/examples/frame";
import { stage } from "../../../scaffold/production/src/examples/stage";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

/** The film of the example over an empty floor that lasts for two seconds. */
function emptyFilm(end: IAutoMovieShotBound): dialogueShot.IDialogue {
  const { sequence }: dialogueShot.IDialogue = dialogueShot.dialogueShot();
  const [entry] = sequence.entries;
  assert.ok(entry !== undefined && entry.type === "play" && entry.shot.type === "shot" && entry.shot.scene.type === "scene");
  const { declarations, staging } = stage({
    id: "emptyStaging",
    people: [],
    things: [],
    statements: [{ type: "instant", id: "cut", at: { type: "second", second: 2 } }],
    end: moment("cut"),
  });
  return {
    declarations,
    sequence: {
      ...sequence,
      entries: [
        {
          ...entry,
          shot: {
            ...entry.shot,
            scene: { ...entry.shot.scene, staging },
            subjects: [],
            source: { ...entry.shot.source, end },
          },
        },
      ],
    },
  };
}

function compile(end: IAutoMovieShotBound): void {
  compileShippedExample("dialogueShot", { dialogueShot: (): dialogueShot.IDialogue => emptyFilm(end) });
}

describe("the examples of a new production", (): void => {
  test("dialogueShot admits its declarations, schedule, and opening-pose film preparation", (): void => {
    compileShippedExample("dialogueShot", dialogueShot);
  });

  test("the check admits a shot inside its staging and refuses one that overruns it", (): void => {
    compile({ type: "second", seconds: 2 });
    assert.throws((): void => compile({ type: "second", seconds: 99 }), /runs from 0 s to 99 s/u);
  });

  test("the check refuses a shot that ends at a moment its staging lacks", (): void => {
    assert.throws(
      (): void => compile({ type: "moment", path: ["missing"], passes: [], side: "at", offset: 0 }),
      /no moment with this name/u,
    );
  });
});
