import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { buildCatBody } from "../quadruped-anatomy/buildCatBody";
import type { ICreateCohortQuadrupedProps } from "./ICreateCohortQuadrupedProps";
import { createCohortQuadruped } from "./createCohortQuadruped";

type Cohort = "small" | "large" | "unmeasured";

/** Two whole references with measured mass, and one without. */
function props(overrides: Partial<ICreateCohortQuadrupedProps<Cohort>> = {}): ICreateCohortQuadrupedProps<Cohort> {
  return {
    kind: "cat",
    name: (cohort: Cohort): string => `${cohort} cat`,
    names: ["small", "large", "unmeasured"],
    choices: ["small", "large"],
    reference: "small",
    references: {
      small: { withers: 0.25, girth: 0.3, mass: 4 },
      large: { withers: 0.3, girth: 0.36, mass: 6 },
      unmeasured: { withers: 0.28, girth: 0.33 },
    },
    body: buildCatBody,
    params: {},
    ...overrides,
  };
}

function total(masses: Readonly<Record<string, number>>): number {
  return Object.values(masses).reduce((sum: number, mass: number): number => sum + mass, 0);
}

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === axis;
}

describe("createCohortQuadruped", (): void => {
  test("builds the reference cohort whole when neither a cohort nor a seed is given", (): void => {
    const cat = createCohortQuadruped(props());
    assert.equal(cat.name, "small cat");
    assert.equal(cat.dimensions.withersHeight, 0.25);
    assert.equal(cat.dimensions.girth, 0.3);
    assert.ok(Math.abs(total(cat.masses) - 4) < 1e-9);
  });

  test("builds an explicit cohort, and an authored mass replaces the reference's", (): void => {
    const large = createCohortQuadruped(props({ cohort: "large" }));
    assert.equal(large.name, "large cat");
    assert.equal(large.dimensions.withersHeight, 0.3);
    const heavy = createCohortQuadruped(props({ cohort: "large", params: { mass: 7.5 } }));
    assert.ok(Math.abs(total(heavy.masses) - 7.5) < 1e-9);
  });

  test("draws only among the authored choices under a seed, the same each time", (): void => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const first = createCohortQuadruped(props({ seed }));
      assert.ok(first.name === "small cat" || first.name === "large cat", first.name ?? "");
      assert.equal(createCohortQuadruped(props({ seed })).name, first.name);
    }
  });

  test("needs a mass for a reference that has none", (): void => {
    assert.throws(() => createCohortQuadruped(props({ cohort: "unmeasured" })), refusal("mass"));
    const authored = createCohortQuadruped(props({ cohort: "unmeasured", params: { mass: 5 } }));
    assert.ok(Math.abs(total(authored.masses) - 5) < 1e-9);
  });

  test("refuses a non-positive reference dimension", (): void => {
    assert.throws(
      () =>
        createCohortQuadruped(
          props({ cohort: "small", references: { ...props().references, small: { withers: 0, girth: 0.3, mass: 4 } } }),
        ),
      refusal("withersHeight"),
    );
  });
});
