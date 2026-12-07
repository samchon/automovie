import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { QuadrupedRecord } from "./QuadrupedRecord";

describe("QuadrupedRecord", (): void => {
  test("reads the quadruped record its producer published", (): void => {
    const horse = AutoMovieArchetypeHorse.create();
    const record = QuadrupedRecord(horse);
    assert.equal(record.kind, "quadruped");
    assert.equal(record, horse.record);
  });

  test("refuses an animal without a quadruped's record", (): void => {
    const animal = { archetype: "rowing-boat" };
    assert.throws(
        () => QuadrupedRecord(animal),
        (error: unknown) =>
          error instanceof AutoMovieArchetypeRefusal &&
          error.archetype === animal.archetype &&
          error.axis === "animal" &&
          error.value === animal.archetype &&
          error.reason === `a ${animal.archetype} is no quadruped`,
      );
  });
});
