import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { rigEquineArchetype } from "../quadruped-anatomy/rigEquineArchetype";
import { EQUINE_SADDLE_BAREBACK } from "./EQUINE_SADDLE_BAREBACK";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";

describe("barebackEquineSaddle", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bareback" }, 21);
  const rig = rigEquineArchetype(horse.dimensions);

  test("seats the rider astride on the back, half the seat behind the hitch", (): void => {
    const seat = horse.affordance("seat");
    assert.ok(AutoMovieEngineVector3.distance(seat.frame.translation, { x: 0, y: rig.back, z: rig.hitch.z + EQUINE_SADDLE_BAREBACK / 2 }) <= 1e-9);
    assert.ok(seat.kind === "seat");
    assert.equal(seat.depth, EQUINE_SADDLE_BAREBACK);
    assert.equal(seat.width, EQUINE_SADDLE_SEAT_WIDTH);
    assert.equal(seat.astride, true);
  });

  test("holds both reins", (): void => {
    const ids: string[] = horse.affordances.map((affordance): string => affordance.id);
    assert.ok(ids.includes("leftRein") && ids.includes("rightRein"));
  });
});
