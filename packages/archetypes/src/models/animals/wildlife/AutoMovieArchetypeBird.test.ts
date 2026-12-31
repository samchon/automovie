import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBird } from "./AutoMovieArchetypeBird";

for (const [length, span] of [[0.3, 0.67], [0.36, 0.5]] as const)
  test(`profiled wings retain symmetric span for ${span} m bird without changing physical parts`, () => {
    const bird = AutoMovieArchetypeBird.part({ length, span, stroke: 90, tuck: 135 });
    assertPartDualDetail({ bird });
    for (const angle of [-90, 0, 90]) {
      assertPartDetail(bird, {
        ports: ["leftWingTip", "rightWingTip", "billTip"],
        state: {
          leftShoulder: angle,
          rightShoulder: -angle,
          leftWrist: 45 + angle / 2,
          rightWrist: 45 - angle / 2,
        },
        label: `Bird(${span}, ${angle})`,
      });
    }
    const fixture = openPartFixture({ bird });
    try {
      const left = fixture.port("bird", "leftWingTip").at;
      const right = fixture.port("bird", "rightWingTip").at;
      const bill = fixture.port("bird", "billTip").at;
      assert.ok(left[0] > 0 && Math.abs(left[0] + right[0]) <= 1e-9, "symmetric wings");
      assert.ok(bill[2] > 0, "bill faces +Z");
    } finally {
      fixture.close();
    }
  });
