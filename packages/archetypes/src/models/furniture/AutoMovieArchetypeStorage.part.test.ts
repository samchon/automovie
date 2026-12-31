import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

test("divides a bookcase over its base board into equal bays", (): void => {
  readPart(AutoMovieArchetypeBookcase.part(), (bookcase) => {
    bookcase.spans([-0.4, 0, -0.14], [0.4, 2.02, 0.14]);
    // From the base board of 0.12 m to the roof's underside at 2 m, five bays of 0.376 m.
    for (const shelf of [1, 2, 3, 4, 5])
      bookcase.stands(`shelf${shelf}`, [0, 0.14 + 0.376 * (shelf - 1), 0.01], [0, 1, 0]);
    bookcase.stands("push", [0.4, 1.01, 0], [1, 0, 0]);
    bookcase.stands("top", [0, 2.02, 0], [0, 1, 0]);
    assert.ok(Math.abs(bookcase.weigh().mass - 34) <= 1e-9);
    assert.equal(bookcase.sites().length, 7);
  });
  readPart(AutoMovieArchetypeBookcase.part({ height: 1.06, shelves: 3, mass: 20 }), (low) => {
    for (const shelf of [1, 2, 3])
      low.stands(`shelf${shelf}`, [0, 0.14 + (0.92 / 3) * (shelf - 1), 0.01]);
    assert.equal(low.sites().length, 5);
  });
});

test("gives every named piece the declaration of its own family", (): void => {
  for (const [kind, part] of [
    ["bookcase", AutoMovieArchetypeBookcase.part()],
    ["wardrobe", AutoMovieArchetypeHingedCabinet.part()],
    ["locker", AutoMovieArchetypeHingedCabinet.part({ kind: "locker" })],
    ["chest", AutoMovieArchetypeDrawerUnit.part()],
    ["filingCabinet", AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet" })],
  ] as const)
    assert.deepEqual(AutoMovieArchetypeStorage.part({ kind }), part, kind);
});

test("builds a cupboard without a name from its parts", (): void =>
  readPart(
    AutoMovieArchetypeStorage.part({
      form: { ...AutoMovieArchetypeStorage.FORMS.wardrobe, name: "cupboard", hinges: "left", shelves: 2 },
      width: 0.5,
      height: 1.2,
      pullHeight: 0.8,
      swing: 110,
      mass: 28,
    }),
    (cupboard) => {
      cupboard.spans([-0.25, 0, -0.3], [0.25, 1.2, 0.342]);
      // Between a bottom and a roof of 2 cm the shelves part 1.16 m into three.
      cupboard.stands("shelf1", [0, 0.03 + 1.16 / 3, 0], [0, 1, 0]);
      cupboard.stands("shelf2", [0, 0.03 + (2 * 1.16) / 3, 0], [0, 1, 0]);
      cupboard.stands("doorPull", [-0.21, 0.8, 0.336]);
      // A quarter turn on the left hinge brings the pull 0.46 m out.
      cupboard.shifts("doorPull", { door: 90 }, [0.46 + 0.036, 0, 0.46 - 0.036]);
      cupboard.refuses({ door: 111 });
      assert.ok(Math.abs(cupboard.weigh().mass - 28) <= 1e-9);
    },
  ));

test("the receiving case checks its model without losing its shelf count", () => {
  const wardrobe = AutoMovieArchetypeStorage.part({ kind: "wardrobe", model: "CLIP top 110", shelves: 2 });
  const draw = wardrobe.uses[wardrobe.base]!.draw!;
  assert.equal(draw.choices!.model!.value, "CLIP top 110");
  readPart(wardrobe, (casework) => {
    casework.stands("top", [0, 2, 0]);
    assert.ok(casework.sites().includes("shelf2"));
    assert.ok(!casework.sites().includes("shelf3"));
  });
  for (const [kind, model] of [["wardrobe", "3832-E12"], ["chest", "12x12"]] as const)
    assert.throws(
      () => readPart(AutoMovieArchetypeStorage.part({ kind, model }), (part) => void part.weigh()),
      (error: unknown) => error instanceof Error && Array.isArray(error.cause) &&
        error.cause.some((finding) => finding.reason === "Unknown option on model" && finding.value === model),
    );
});
