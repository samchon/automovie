import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { defaultsNumber } from "../../defaults/defaultsNumber";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareDefaults } from "./prepareDefaults";

describe("prepareDefaults", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("every later read of the default takes the cited value, reported in the entry's unit", () => {
    const context = motionActionContext(body, {});
    const part = requireMotionValue(
      prepareDefaults(
        context,
        {
          overrides: [
            { key: "drive.swing", value: 1.4, citation: "measured door" },
            { key: "step.length", value: 0.6, citation: "measured stride" },
          ],
        },
        "operands[0]",
      ),
    );
    const over = extendHumanAuthoringContext(context, [part]);
    assert.deepEqual(defaultsNumber(over, { key: "drive.swing" }), {
      value: 1.4,
      use: {
        key: "drive.swing",
        value: 1.4,
        unit: "s",
        source: { type: "cited", citation: "measured door" },
        overridden: true,
      },
    });
    assert.equal(defaultsNumber(over, { key: "step.length" }).value, 0.6);
    assert.notEqual(defaultsNumber(context, { key: "step.length" }).value, 0.6);
    assert.deepEqual(part.tracks, []);
  });

  test("refuses a blank citation, a repeated key and a value the default cannot hold", () => {
    const refused = (
      overrides: IAutoMovieMotionHumanDefault.IOverride[],
    ): (string | undefined)[] => {
      const result = prepareDefaults(
        motionActionContext(body, {}),
        { overrides },
        "operands[0]",
      );
      assert.ok(!result.success);
      return result.errors.map(({ axis }) => axis);
    };
    const at = (rest: string): string => `operands[0].props.overrides${rest}`;
    assert.deepEqual(
      refused([{ key: "drive.swing", value: 1, citation: "  " }]),
      [at("[0].citation")],
    );
    assert.deepEqual(
      refused([
        { key: "drive.swing", value: 1, citation: "a" },
        { key: "drive.swing", value: 2, citation: "b" },
      ]),
      [at("[1].key")],
    );
    assert.deepEqual(
      refused([
        { key: "drive.swing", value: NaN, citation: "a" },
        { key: "clearance.armSwing", value: -1, citation: "b" },
      ]),
      [at("[0].value"), at("[1].value")],
    );
    assert.deepEqual(
      refused([
        {
          key: "step.lenght" as IAutoMovieMotionHumanDefault.Key,
          value: 1,
          citation: "a",
        } as IAutoMovieMotionHumanDefault.IOverride,
      ]),
      [at("[0].key")],
    );
  });
});
