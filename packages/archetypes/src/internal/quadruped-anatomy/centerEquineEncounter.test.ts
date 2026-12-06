import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { barEquineEncounter } from "./barEquineEncounter";
import { centerEquineEncounter } from "./centerEquineEncounter";

describe("centerEquineEncounter", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare", tempo: 0 }, 43);
  const ride = AutoMovieArchetypeRide.along(horse, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 0.2,
    endSpeed: 0,
    acceleration: 2,
    deceleration: 2,
    legs: [{ kind: "straight", length: 0.05 }],
  });
  const sample = ride.at(0);

  test("finds a bar's midpoint under the identity placement", (): void => {
    const still = { ...sample, placement: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } } };
    for (const id of ["neck", "head", "trunk", "hindquarters", "leftForeCannon"]) {
      const bar = barEquineEncounter(sample.archetype, id);
      const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(bar.from, bar.to), 0.5);
      assert.ok(AutoMovieEngineVector3.distance(centerEquineEncounter(still, id), middle) <= 1e-12, id);
    }
  });

  test("carries the midpoint by the placement's turn and shift", (): void => {
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const placement = { translation: { x: 2, y: 0, z: 3 }, rotation: turn, scale: { x: 1, y: 1, z: 1 } };
    const bar = barEquineEncounter(sample.archetype, "trunk");
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(bar.from, bar.to), 0.5);
    // A quarter turn about +y carries (x, y, z) to (z, y, -x).
    const expected: IAutoMovieVector3 = { x: 2 + middle.z, y: middle.y, z: 3 - middle.x };
    assert.ok(AutoMovieEngineVector3.distance(centerEquineEncounter({ ...sample, placement }, "trunk"), expected) <= 1e-12);
  });
});
