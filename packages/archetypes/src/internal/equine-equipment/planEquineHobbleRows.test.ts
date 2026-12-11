import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { prepareEquineBodyPose } from "../equine-body-placement/prepareEquineBodyPose";
import { planEquineHobbleRows } from "./planEquineHobbleRows";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("planEquineHobbleRows", (): void => {
  const horse = requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "bare" }, 17));
  const body = prepareEquineBodyPose(horse);
  const rest = {
    trunk: AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
    anchors: {
      leftFore: { ...body.chains.leftFore[4]! },
      rightFore: { ...body.chains.rightFore[4]! },
      leftHind: { ...body.chains.leftHind[4]! },
      rightHind: { ...body.chains.rightHind[4]! },
    },
  };

  test("advances all four hooves by count * length across planned hops within the strap limit", (): void => {
    const plan = planEquineHobbleRows(body, rest, {
      kind: "hops",
      count: 2,
      length: 0.2,
      strap: 0.55,
      from: 0,
      entry: 1.5,
      hold: 0.2,
      exit: 0.5,
    });
    assert.ok(plan.keys.length > 0);
    assert.ok(plan.events.length > 0);
    const advance = AutoMovieEngineVector3.subtract(
      plan.end.anchors.leftFore,
      rest.anchors.leftFore,
    );
    assert.ok(Math.abs(advance.z - 0.4) <= 1e-9);
    const hindAdvance = AutoMovieEngineVector3.subtract(
      plan.end.anchors.leftHind,
      rest.anchors.leftHind,
    );
    assert.ok(Math.abs(hindAdvance.z - 0.4) <= 1e-9);
    const mid = plan.goal(0.5);
    assert.equal(mid.limbs.leftFore.kind, "placed");
  });

  test("refuses non-positive count or a strap narrower than the resting fore cannons", (): void => {
    assert.throws(
      (): unknown =>
        planEquineHobbleRows(body, rest, {
          kind: "hops",
          count: 0,
          length: 0.2,
          strap: 0.55,
          from: 0,
          entry: 1,
          hold: 0.2,
          exit: 0.5,
        }),
      AutoMovieArchetypeRefusal,
    );
    assert.throws(
      (): unknown =>
        planEquineHobbleRows(body, rest, {
          kind: "hops",
          count: 1,
          length: 0.2,
          strap: 0.05,
          from: 0,
          entry: 1,
          hold: 0.2,
          exit: 0.5,
        }),
      AutoMovieArchetypeRefusal,
    );
  });
});
