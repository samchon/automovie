import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { DEER_CONSTRUCTION } from "./DEER_CONSTRUCTION";
import { createDeerArchetype } from "./createDeerArchetype";

describe("createDeerArchetype", (): void => {
  test("adds symmetric antlers and tines to adult males unless antlers are disabled", (): void => {
    const buck = createDeerArchetype({ cohort: "boso-adult-male" });
    const ids: Set<string> = new Set(buck.parts.map((part): string => part.id));
    assert.ok(ids.has("leftAntler") && ids.has("rightAntler"));
    for (let i = 1; i <= DEER_CONSTRUCTION.tines; ++i)
      assert.ok(ids.has(`leftAntlerTine${i}`) && ids.has(`rightAntlerTine${i}`));

    const shed = createDeerArchetype({ cohort: "boso-adult-male", antlers: false });
    assert.ok(!shed.parts.some((part): boolean => part.id.includes("Antler")));
  });

  test("refuses antlers on the female reference and refuses lead without authored mass", (): void => {
    assert.throws(
      (): unknown => createDeerArchetype({ cohort: "boso-adult-female", antlers: true }),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "antlers",
    );
    assert.throws(
      (): unknown =>
        createDeerArchetype({
          lead: { width: 0.04, thickness: 0.004, leadLength: 1.2, leadRadius: 0.005 },
        }),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "mass",
    );
  });
});
