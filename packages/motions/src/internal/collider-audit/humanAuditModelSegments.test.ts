import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanAuditModelSegments } from "./humanAuditModelSegments";

describe("humanAuditModelSegments", async () => {
  const body = await humanFixtureBody("m-average");
  const parts = body.tangle
    .parts as readonly IAutoMovieMotionHumanAuditTangleModel.IPart[];

  test("lists each modelled bone once, in the order its first part names it", () => {
    const expected = [...new Set(parts.map(({ bone }) => bone))];
    assert.deepEqual(humanAuditModelSegments(body), expected);
  });

  test("drops a bone a later part repeats", () => {
    const first = parts[0]!;
    const repeated = {
      ...body,
      tangle: { ...body.tangle, parts: [...parts, first, first] },
    };
    assert.deepEqual(
      humanAuditModelSegments(repeated),
      humanAuditModelSegments(body),
    );
  });
});
