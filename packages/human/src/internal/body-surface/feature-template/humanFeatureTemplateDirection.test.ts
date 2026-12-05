import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateDirection } from "./humanFeatureTemplateDirection";

describe("humanFeatureTemplateDirection", () => {
  const template: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: "pad",
    class: "pad",
    segment: "test surface",
    centre: [0, 0, 0],
    along: [0, 1, 0],
    across: [0, 0, 1],
    extent: { along: 4, across: 2 },
    height: 1,
  };

  test("stands along along x across in its frame, whatever normal is given", () => {
    assert.deepEqual(humanFeatureTemplateDirection(template), [1, 0, 0]);
    assert.deepEqual(humanFeatureTemplateDirection({ ...template, stands: "frame" }, [0, 5, 0]), [1, 0, 0]);
  });

  test("stands along the host's unit normal", () => {
    const direction: number[] = humanFeatureTemplateDirection({ ...template, stands: "host" }, [0, 3, 4]);
    [0, 0.6, 0.8].forEach((expected: number, i: number): void => assert.ok(Math.abs(direction[i]! - expected) < 1e-15));
  });

  test("refuses a host stand without a nonzero normal", () => {
    const hosted: AutoMovieHumanFeatureTemplate.ITemplate = { ...template, stands: "host" };
    assert.throws(() => humanFeatureTemplateDirection(hosted), /needs the host's normal/);
    assert.throws(() => humanFeatureTemplateDirection(hosted, [0, 0, 0]), /needs the host's normal/);
  });
});
