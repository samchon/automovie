import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGarmentSection,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeSkirt } from "./AutoMovieArchetypeSkirt";

const QUARTER: AutoMovieArchetypeSkirt.IQuarter = {
  waist: 0.19,
  hip: 0.24,
  centre: 0.07,
  depth: 0.09,
};

/** A skirt for a 0.76 m waist and a 0.96 m hip. */
function draft(
  change: Partial<AutoMovieArchetypeSkirt.IDraft> = {},
): AutoMovieArchetypeSkirt.IDraft {
  return {
    frontLeft: QUARTER,
    frontRight: QUARTER,
    backLeft: QUARTER,
    backRight: QUARTER,
    length: 0.5,
    hipDrop: 0.17,
    inclination: 6,
    flare: 1.1,
    lowAngle: 0,
    density: 0.2,
    spacing: 0.06,
    allowances: { seam: 0, hem: 0, waist: 0 },
    ...change,
  };
}

function section(y: number, arc: number): IAutoMovieGarmentSection {
  return {
    center: { x: 0, y, z: 0 },
    frontLeft: arc,
    frontRight: arc,
    backLeft: arc,
    backRight: arc,
  };
}

const SHAPING: AutoMovieArchetypeSkirt.IShaping = {
  waistEase: 0,
  hipEase: 0.01,
  centre: 0.07,
  depth: 0.09,
};

const STYLE: AutoMovieArchetypeSkirt.IStyle = {
  frontLeft: SHAPING,
  frontRight: SHAPING,
  backLeft: SHAPING,
  backRight: SHAPING,
  length: 0.5,
  inclination: 6,
  flare: 1.1,
  lowAngle: 0,
  density: 0.2,
  spacing: 0.06,
  allowances: { seam: 0, hem: 0, waist: 0 },
};

/** The fields a refusal names, in the order it names them. */
function refused(
  cut: ReturnType<typeof cutGarment>,
): readonly IAutoMovieCompilerFinding[] {
  assert.ok(!cut.success, "the measures were accepted");
  return cut.errors;
}

function fields(errors: readonly IAutoMovieCompilerFinding[]): string[] {
  return errors.map((error) => error.path);
}

describe("AutoMovieArchetypeSkirt refusals", (): void => {
  it("cuts the measures the refusals below change", (): void => {
    assert.equal(cutGarment(AutoMovieArchetypeSkirt.draft({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 82, column: 29 }, draft())).success, true);
    assert.equal(
      cutGarment(AutoMovieArchetypeSkirt.fromSections({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 84, column: 18 },
        section(1, 0.19),
        section(0.83, 0.23),
        STYLE,
      )).success,
      true,
    );
  });

  it("names where hands take the waistband, the hem and the pockets it has", (): void => {
    const plain: string[] = ["hemLeft", "hemRight", "waistbandFront"];
    const sites = (pockets?: AutoMovieArchetypeSkirt.IPockets): string[] => {
      const cut = cutGarment(AutoMovieArchetypeSkirt.draft({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 96, column: 30 }, draft({ pockets })));
      assert.ok(cut.success, JSON.stringify(cut));
      return cut.value.sites.map(({ id }) => id).sort();
    };
    assert.deepEqual(sites(), plain);
    assert.deepEqual(
      sites({ front: 0.15, back: 0.12 }),
      [...plain, "pocketBackLeft", "pocketBackRight", "pocketFrontLeft", "pocketFrontRight"].sort(),
    );
  });

  it("names bad measures in the order the draft states them", (): void => {
    assert.deepEqual(
      fields(
        refused(
          cutGarment(AutoMovieArchetypeSkirt.draft({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 97, column: 22 }, draft({ density: 0, spacing: 0 }))),
        ),
      ),
      ["$.density", "$.spacing"],
    );
  });

  it("refuses a hip narrower than its waist at that hip", (): void => {
    assert.deepEqual(
      fields(
        refused(
          cutGarment(AutoMovieArchetypeSkirt.draft({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 108, column: 22 },
            draft({ frontLeft: { ...QUARTER, hip: 0.18 } }),
          )),
        ),
      ),
      ["$.frontLeft.hip"],
    );
  });

  it("refuses a dart below the hip with the depth it was given", (): void => {
    const errors = refused(
      cutGarment(AutoMovieArchetypeSkirt.draft({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 119, column: 18 },
        draft({ backRight: { ...QUARTER, depth: 0.2 } }),
      )),
    );
    assert.deepEqual(fields(errors), ["$.backRight.depth"]);
    assert.equal("value" in errors[0]! && errors[0].value, 0.2);
  });

  it("names a section's centre that is no number by a public field", (): void => {
    for (const [waist, hip] of [
      [section(1, 0.19), section(Number.NaN, 0.23)],
      [section(Number.NaN, 0.19), section(0.83, 0.23)],
    ] as const) {
      const names: string[] = fields(
        refused(cutGarment(AutoMovieArchetypeSkirt.fromSections({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 133, column: 28 }, waist, hip, STYLE))),
      );
      assert.ok(names.includes("$.hipDrop"), names.join(", "));
      assert.deepEqual(
        names.filter((name) => name.startsWith("$.figures")),
        [],
      );
    }
  });

  it("names a profile's ease that is no number by its own field", (): void => {
    const names: string[] = fields(
      refused(
        cutGarment(AutoMovieArchetypeSkirt.fromSections({ file: "src/models/garment/AutoMovieArchetypeSkirt.test.ts", line: 146, column: 20 },
          section(1, 0.19),
          section(0.83, 0.23),
          {
            ...STYLE,
            profile: [
              {
                section: section(0.7, 0.24),
                ease: {
                  frontLeft: Number.NaN,
                  frontRight: 0.01,
                  backLeft: 0.01,
                  backRight: 0.01,
                },
              },
            ],
          },
        )),
      ),
    );
    assert.ok(names.includes("$.profile[0].ease.frontLeft"), names.join(", "));
    assert.deepEqual(
      names.filter((name) => name.startsWith("$.figures")),
      [],
    );
  });
});
