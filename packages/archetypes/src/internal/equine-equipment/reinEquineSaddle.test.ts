import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { rigEquineArchetype } from "../quadruped-anatomy/rigEquineArchetype";
import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";

describe("reinEquineSaddle", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "saddle" }, 27);
  const rig = rigEquineArchetype(horse.dimensions);

  test("holds each rein in the rider's hand on its own side, above the withers", (): void => {
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] satisfies ["left" | "right", number][]) {
      const rein = horse.affordance(`${side}Rein`);
      assert.ok(AutoMovieEngineVector3.distance(rein.frame.translation, { x: sign * 0.08, y: rig.back + 0.15, z: rig.trunk / 2 - 0.1 }) <= 1e-9, side);
      assert.ok(rein.kind === "rein");
      assert.equal(rein.length, EQUINE_SADDLE_HELD.rein);
      assert.equal(rein.aperture, horse.dimensions.reinWidth);
    }
  });

  test("mirrors the two reins across the median plane", (): void => {
    const left = horse.affordance("leftRein").frame.translation;
    const right = horse.affordance("rightRein").frame.translation;
    assert.ok(AutoMovieEngineVector3.distance(left, { x: -right.x, y: right.y, z: right.z }) <= 1e-12);
  });
});
