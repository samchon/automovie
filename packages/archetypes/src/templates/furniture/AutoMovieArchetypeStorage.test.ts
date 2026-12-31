import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

test("storage publishes its complete form, model, reference and unit catalogues", (): void => {
  assert.deepEqual(AutoMovieArchetypeStorage.KINDS, [
    "wardrobe",
    "chest",
    "filingCabinet",
    "locker",
    "bookcase",
  ]);
  assert.deepEqual(AutoMovieArchetypeStorage.CHOICES, { kind: AutoMovieArchetypeStorage.KINDS });
  for (const kind of AutoMovieArchetypeStorage.KINDS) {
    assert.ok(AutoMovieArchetypeStorage.FORMS[kind], kind);
    assert.ok(AutoMovieArchetypeStorage.REFERENCE[kind], kind);
  }
  assert.deepEqual(Object.keys(AutoMovieArchetypeStorage.MODELS.wardrobe), ["CLIP top 95", "CLIP top 110"]);
  assert.deepEqual(Object.keys(AutoMovieArchetypeStorage.MODELS.chest), ["3832-E12", "3832-E14", "3832-E16"]);
  assert.deepEqual(Object.keys(AutoMovieArchetypeStorage.MODELS.locker), [
    "12x12",
    "12x15",
    "12x18",
    "15x18",
    "18x18",
    "18x21",
  ]);
  assert.equal(AutoMovieArchetypeStorage.UNITS.swing, "degrees");
  assert.equal(AutoMovieArchetypeStorage.UNITS.mass, "kg");
  assert.equal(AutoMovieArchetypeStorage.UNITS.width, "m");
});

test("storage delegates bookcase and drawer unit kinds identically", (): void => {
  assert.deepEqual(AutoMovieArchetypeStorage.part({ kind: "bookcase" }), AutoMovieArchetypeBookcase.part());
  assert.deepEqual(AutoMovieArchetypeStorage.part({ kind: "chest" }), AutoMovieArchetypeDrawerUnit.part());
  assert.deepEqual(
    AutoMovieArchetypeStorage.part({ kind: "filingCabinet" }),
    AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet" }),
  );
});

test("builds a custom single-door wooden cupboard from an authored form", (): void => {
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
      cupboard.stands("shelf1", [0, 0.03 + 1.16 / 3, 0], [0, 1, 0]);
      cupboard.stands("shelf2", [0, 0.03 + (2 * 1.16) / 3, 0], [0, 1, 0]);
      cupboard.stands("doorPull", [-0.21, 0.8, 0.336]);
      cupboard.shifts("doorPull", { door: 90 }, [0.46 + 0.036, 0, 0.46 - 0.036]);
      cupboard.refuses({ door: 111 });
      assertNear(cupboard.weigh().mass, 28, "cupboard mass");
    },
  );
});

test("records and validates manufacturer model options without losing shelf counts", (): void => {
  const wardrobe = AutoMovieArchetypeStorage.part({ kind: "wardrobe", model: "CLIP top 110", shelves: 2 });
  assert.ok(!("drawn" in wardrobe.uses));
  assert.equal(wardrobe.draw!.choices!.model!.value, "CLIP top 110");
  readPart(wardrobe, (casework) => {
    casework.stands("top", [0, 2, 0]);
    assert.ok(casework.sites().includes("shelf2"));
    assert.ok(!casework.sites().includes("shelf3"));
  });
  for (const [kind, model] of [["wardrobe", "3832-E12"], ["chest", "12x12"]] as const) {
    assert.throws(
      () => readPart(AutoMovieArchetypeStorage.part({ kind, model }), (part) => void part.weigh()),
      (error: unknown) =>
        error instanceof Error &&
        Array.isArray(error.cause) &&
        error.cause.some((finding) => finding.reason === "Unknown option on model" && finding.value === model),
    );
  }
});

test("builds a steel locker on legs with a hat shelf and a single door", (): void => {
  const locker = AutoMovieArchetypeStorage.part({ kind: "locker", model: "12x15" });
  readPart(locker, (part) => {
    assert.ok(part.sites().includes("shelf1"));
    assert.ok(part.sites().includes("doorPull"));
    assert.ok(part.sites().includes("push"));
    assert.ok(part.sites().includes("top"));
    assertNear(part.weigh().mass, 35, "locker mass");
    part.refuses({ door: 121 });
  });
});

for (const hinges of ["left", "right"] as const) {
  test(`high detail renders distinct steel cupboard finishes on the ${hinges} hinge`, (): void => {
    const params = {
      ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
      form: {
        ...AutoMovieArchetypeStorage.FORMS.locker,
        name: "cupboard",
        base: "floor",
        hinges,
        shelves: 2,
      },
      mass: 32,
      width: 0.54,
      depth: 0.46,
      height: 1.54,
      swing: 110,
      leaf: 0.02,
      panel: 0.02,
    } as const;
    const part = AutoMovieArchetypeStorage.part(params);
    assertPartDetail(part, {
      ports: ["doorPull", "shelf1", "shelf2"],
      state: { door: 55 },
      label: `storage-${hinges}-55`,
    });
    readPart(part, (cupboard) => {
      assertNear(cupboard.port("doorPull", { door: 90 }).at[2], params.depth / 2 + params.width - 0.04, "open pull");
    });
  });
}

test("double doors declare leftRight mirror symmetry and distinct high detail", (): void => {
  const part = AutoMovieArchetypeStorage.part({
    ...AutoMovieArchetypeStorage.REFERENCE.wardrobe,
    form: { ...AutoMovieArchetypeStorage.FORMS.wardrobe, matter: "steel", name: "cupboard" },
    mass: 48,
    width: 1,
    depth: 0.5,
    height: 1.8,
    swing: 110,
    leaf: 0.02,
  });
  assert.equal(part.rig?.symmetries?.length, 1);
  assertPartDetail(part, {
    ports: ["leftPull", "rightPull"],
    state: { leftDoor: 90 },
    label: "storage-pair-left",
  });
  readPart(part, (cupboard) => {
    assertNear(cupboard.port("leftPull", { leftDoor: 90 }).at[2], 0.25 + 0.5 - 0.04, "left open");
    assertNear(cupboard.port("rightPull", { rightDoor: 90 }).at[2], 0.25 + 0.5 - 0.04, "right open");
  });
});

test("drawer unit couples each slide at half the travel of its drawer", (): void => {
  const chest = AutoMovieArchetypeStorage.part({ kind: "chest", model: "3832-E12", drawers: 2 });
  readPart(chest, (part) => {
    assert.ok(part.sites().includes("pull1"));
    assert.ok(part.sites().includes("pull2"));
    assert.ok(!part.sites().includes("pull3"));
    assertNear(part.follows("slide1", "drawer1", 0.2), 0.1, "slide1 follows drawer1");
    assertNear(part.weigh().mass, 35, "chest mass");
  });
});

test("exposes storage fit constraints and omits catalogue choices for specimen", (): void => {
  const chest = AutoMovieArchetypeStorage.part({ kind: "chest", model: "specimen", travel: 1 });
  assert.equal(chest.draw?.choices, undefined);
  assert.equal(chest.draw?.constraints?.length, 8);
  refusePart(chest, /The middle member keeps hold of the drawer and the case\./);
  refusePart(
    AutoMovieArchetypeStorage.part({ kind: "chest", slideMember: 0.005 }),
    /Three slide members lie side by side beside a drawer\./,
  );
  refusePart(
    AutoMovieArchetypeStorage.part({ kind: "locker", shelfHeight: 1.9 }),
    /The hat shelf stands under the roof\./,
  );
  refusePart(
    AutoMovieArchetypeStorage.part({ kind: "bookcase", shelves: 120 }),
    /Every shelf has room above it\./,
  );
  for (const params of [
    { kind: "wardrobe", plinth: 0.1 },
    { kind: "locker", travel: 0.3 },
    { kind: "chest", shelfHeight: 0.5 },
    { kind: "bookcase", swing: 90 },
  ] as const) {
    refusePart(
      AutoMovieArchetypeStorage.part(params),
      /Only an option that is not chosen has this measurement\./,
    );
  }
  const mismatchedWardrobe = AutoMovieArchetypeStorage.part({ kind: "wardrobe", model: "CLIP top 110", swing: 100 });
  assert.equal(mismatchedWardrobe.draw?.choices?.model?.value, "CLIP top 110");
  assert.equal(mismatchedWardrobe.draw?.fixed?.swing, 100);
});
