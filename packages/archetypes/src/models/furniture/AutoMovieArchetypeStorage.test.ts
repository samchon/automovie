import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

for (const hinges of ["left", "right"] as const)
  test(`high detail puts all three steel cupboard knuckles on the ${hinges} hinge`, () => {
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
    assertPartDetail(part, {
      ports: ["doorPull", "shelf1", "shelf2"],
      state: { door: 110 },
      label: `storage-${hinges}-110`,
    });
    const { width, depth, height, panel } = params;
    readPart(part, (cupboard) => {
      assertNear(cupboard.port("doorPull", { door: 90 }).at[2], depth / 2 + width - 0.04, "open pull");
      for (const i of [1, 2]) {
        const centre = panel + (i * (height - 2 * panel)) / 3;
        assertNear(cupboard.port(`shelf${i}`).at[1], centre + panel / 2, `shelf${i} height`);
      }
    });
  });

test("a pair of steel doors puts the knuckles on the outside of each moving leaf", () => {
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
  assertPartDetail(part, {
    ports: ["leftPull", "rightPull"],
    state: { leftDoor: 90 },
    label: "storage-pair-left",
  });
  assertPartDetail(part, {
    ports: ["leftPull", "rightPull"],
    state: { rightDoor: 90 },
    label: "storage-pair-right",
  });
  readPart(part, (cupboard) => {
    assertNear(cupboard.port("leftPull", { leftDoor: 90 }).at[2], 0.25 + 0.5 - 0.04, "left open");
    assertNear(cupboard.port("rightPull", { rightDoor: 90 }).at[2], 0.25 + 0.5 - 0.04, "right open");
  });
});
