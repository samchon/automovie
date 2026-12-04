import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ArchetypeDraw } from "./ArchetypeDraw";

type Saved = "red" | "green" | "blue";
type Variant = Exclude<Saved, "blue">;
const CHOICES: readonly Variant[] = ["red", "green"];

describe("Variant option admission", (): void => {
  test("keeps a present valid choice and leaves an absent choice unresolved", (): void => {
    assert.equal(ArchetypeDraw.admit<Saved, Variant>("sample", "colour", undefined, CHOICES), undefined);
    assert.equal(ArchetypeDraw.admit<Saved, Variant>("sample", "colour", "green", CHOICES), "green");
  });

  test("lists the selected variant's alternatives on refusal", (): void => {
    assert.throws(
      () => ArchetypeDraw.admit<Saved, Variant>("sample", "colour", "blue", CHOICES),
      {
        name: "AutoMovieArchetypeRefusal",
        kind: "parameter",
        archetype: "sample",
        axis: "colour",
        value: "blue",
        feasible: { kind: "alternatives", values: ["red", "green"] },
      },
    );
  });
});
