import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateAt } from "./humanFeatureTemplateAt";

describe("humanFeatureTemplateAt", () => {
  const base: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: "pad",
    class: "pad",
    segment: "test surface",
    centre: [10, 4, 7],
    along: [0, 1, 0],
    across: [1, 0, 0],
    extent: { along: 6, across: 3 },
    height: 2,
  };

  test("scales the centre's components and the extents by the person's ratios", () => {
    const changed: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateAt(base, {
      along: 1.5,
      across: 0.5,
      tissue: 2,
    });
    // The along (y) component 4 becomes 6, the across (x) component 10 becomes 5, the normal (z) component stays.
    assert.deepEqual(changed.centre, [5, 6, 7]);
    assert.deepEqual(changed.extent, { along: 9, across: 1.5 });
    assert.equal(changed.height, 4);
    assert.deepEqual(base.centre, [10, 4, 7]);
  });

  test("scales only a pad's height by the tissue ratio", () => {
    for (const kind of ["bone", "tendon"] as const)
      assert.equal(humanFeatureTemplateAt({ ...base, class: kind }, { along: 1, across: 1, tissue: 3 }).height, 2);
  });

  test("refuses a ratio that is not positive and an inadmissible template", () => {
    for (const change of [
      { along: 0, across: 1, tissue: 1 },
      { along: 1, across: -1, tissue: 1 },
      { along: 1, across: 1, tissue: 0 },
    ])
      assert.throws(() => humanFeatureTemplateAt(base, change), /every ratio must be positive/);
    assert.throws(
      () => humanFeatureTemplateAt({ ...base, across: [0, 1, 0] }, { along: 1, across: 1, tissue: 1 }),
      /unit and square/,
    );
  });
});
