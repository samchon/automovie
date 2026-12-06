import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { createEquineTeamArchetype } from "./createEquineTeamArchetype";

describe("createEquineTeamArchetype", (): void => {
  const left = AutoMovieArchetypeHorse.create({ tack: "harness" }, 31);
  const right = AutoMovieArchetypeHorse.create({ tack: "harness" }, 32);
  const carriage = AutoMovieArchetypeCart.create({ kind: "carriage" }, 33);

  test("arranges a pair on opposite sides of the pole and shifts from pull to brake when stopping", (): void => {
    const team = createEquineTeamArchetype([left, right], carriage, {
      hitch: "pair",
      spacing: 1.2,
      length: 3.0,
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 14 }],
      cruise: 1.5,
      rate: 0.8,
      gait: "walk",
      trace: 1.8,
      stop: true,
      sag: 0.1,
    });
    assert.equal(team.places.length, 2);
    assert.ok(team.places[0]!.lateral > 0 && team.places[1]!.lateral < 0);
    assert.ok(team.brake < team.duration);
    const pulling = team.at(0.5);
    assert.equal(pulling.stage, "pull");
    assert.equal(pulling.horses.length, 2);
    assert.deepEqual(pulling.breeching, [false, false]);
    const braking = team.at(team.duration - 0.1);
    assert.equal(braking.stage, "brake");
    assert.deepEqual(braking.breeching, [true, true]);
  });

  test("refuses mismatched horse count or an unharnessed horse", (): void => {
    assert.throws(
      (): unknown =>
        createEquineTeamArchetype([left], carriage, {
          hitch: "pair",
          spacing: 1.2,
          length: 3.0,
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 14 }],
          cruise: 1.5,
          rate: 0.8,
          gait: "walk",
          trace: 1.8,
          stop: false,
          sag: 0.1,
        }),
      AutoMovieArchetypeRefusal,
    );
    const bare = AutoMovieArchetypeHorse.create({ tack: "bare" }, 34);
    assert.throws(
      (): unknown =>
        createEquineTeamArchetype([left, bare], carriage, {
          hitch: "pair",
          spacing: 1.2,
          length: 3.0,
          start: { x: 0, z: 0, heading: 0 },
          legs: [{ kind: "straight", length: 14 }],
          cruise: 1.5,
          rate: 0.8,
          gait: "walk",
          trace: 1.8,
          stop: false,
          sag: 0.1,
        }),
      AutoMovieArchetypeRefusal,
    );
  });
});
