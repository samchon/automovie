import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { partEquineTeamArchetype } from "./partEquineTeamArchetype";

describe("partEquineTeamArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "harness" }, 5);
  const ride = AutoMovieArchetypeRide.along(horse, {
    start: { x: 2, z: -1, heading: 45 },
    startSpeed: 0,
    cruise: 0.2,
    endSpeed: 0,
    acceleration: 2,
    deceleration: 2,
    legs: [{ kind: "straight", length: 0.05 }],
  });
  const sample = ride.at(0);

  test("places a part's own origin through the sample's placement", (): void => {
    for (const part of sample.archetype.parts.filter((each: IAutoMovieModelPart): boolean => each.transform !== null).slice(0, 6)) {
      assert.ok(part.transform !== null);
      const expected = AutoMovieArchetypeFrame.point(sample.placement, part.transform.translation);
      assert.ok(AutoMovieEngineVector3.distance(partEquineTeamArchetype(sample, part.id), expected) <= 1e-12, part.id);
    }
  });

  test("turns with the placement", (): void => {
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const placement = { translation: { x: 0, y: 0, z: 0 }, rotation: turn, scale: { x: 1, y: 1, z: 1 } };
    const trunk = sample.archetype.parts.find((each: IAutoMovieModelPart): boolean => each.id === "trunk");
    assert.ok(trunk !== undefined && trunk.transform !== null);
    const { x, y, z } = trunk.transform.translation;
    // A quarter turn about +y carries (x, y, z) to (z, y, -x).
    assert.ok(AutoMovieEngineVector3.distance(partEquineTeamArchetype({ ...sample, placement }, "trunk"), { x: z, y, z: -x }) <= 1e-12);
  });

  test("refuses a part the horse does not have", (): void => {
    assert.throws((): unknown => partEquineTeamArchetype(sample, "wing"), /wing/);
  });
});
