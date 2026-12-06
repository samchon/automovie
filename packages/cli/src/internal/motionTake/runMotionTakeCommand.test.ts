import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runMotionTakeCommand } from "./runMotionTakeCommand";

describe("runMotionTakeCommand", () => {
  test("refuses arguments outside each mode's grammar before reading any file", async () => {
    // The root does not exist, so any argument set that passed the grammar
    // would fail differently, while opening the source.
    const root: string = "Z:/automovie-no-production";
    const refused: readonly (readonly string[])[] = [
      [],
      ["save", "film.ts"],
      ["save", "film.ts", "take.json"],
      ["save", "film.ts", "take.json", "1e3"],
      ["save", "film.ts", "take.json", "-1"],
      ["save", "film.ts", "take.json", ".5"],
      ["save", "film.ts", "take.json", "01"],
      ["save", "film.ts", "take.json", "1.5", "-1"],
      ["save", "film.ts", "take.json", "1.5", "02"],
      ["save", "film.ts", "take.json", "1.5", "0", "during"],
      ["save", "film.ts", "take.json", "1.5", "0", "after", "extra"],
      ["open", "film.ts", "take.json", "1.5"],
      ["branch", "film.ts", "take.json", "1.5"],
      ["replay", "film.ts", "take.json"],
      ["open", "", "take.json"],
    ];
    for (const args of refused)
      await assert.rejects(
        runMotionTakeCommand({ root, args }),
        (error: Error): boolean => {
          assert.match(error.message, /^Usage:\n/u, args.join(" "));
          return true;
        },
      );
  });

  test("admits each mode's full grammar and reaches the source", async () => {
    const root: string = "Z:/automovie-no-production";
    const admitted: readonly (readonly string[])[] = [
      ["save", "film.ts", "take.json", "0"],
      ["save", "film.ts", "take.json", "12.25", "3", "before"],
      ["save", "film.ts", "take.json", "1", "0", "after"],
      ["open", "film.ts", "take.json"],
      ["branch", "film.ts", "take.json"],
    ];
    for (const args of admitted)
      await assert.rejects(
        runMotionTakeCommand({ root, args }),
        (error: Error): boolean => {
          assert.doesNotMatch(error.message, /^Usage:/u, args.join(" "));
          return true;
        },
      );
  });
});
