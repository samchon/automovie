import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stockBallRadius } from "./stockBallRadius";

test("stock sport targets use the displayed centre height of each grounded ball", () => {
  for (const kind of AutoMovieArchetypeSphericalBall.KINDS) {
    const ball = AutoMovieArchetypeSphericalBall.create({ kind });
    assert.ok(ball.success);
    assert.equal(stockBallRadius(kind), ball.value.affordance("grip").frame.translation.y, kind);
  }
});
