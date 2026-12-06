import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeTrajectoryPlan } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeTrajectoryPlan";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypePassage } from "../../core/AutoMovieArchetypePassage";
import { admitPassageArchetype } from "./admitPassageArchetype";

const DISC: AutoMovieArchetypePassage.IFootprint = { outline: [{ x: 0, y: 0, z: 0 }], radius: 0.25 };
const MOVING: AutoMovieArchetypePassage.IParticipant = {
  id: "moving",
  plan: archetypeTrajectoryPlan(
    (seconds: number): IAutoMovieVector3 => ({ x: -2 + seconds, y: 0, z: 0 }),
    (): number => 90,
    4,
    1,
  ),
  footprint: DISC,
  margin: 0.125,
};
const RESTING: AutoMovieArchetypePassage.IParticipant = {
  id: "resting",
  plan: archetypeTrajectoryPlan((): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }), (): number => 0, 4, 0),
  footprint: DISC,
  margin: 0.5,
};

test("refuses the later moving participant's route and names both bodies", (): void => {
  assert.throws(
    () => admitPassageArchetype("cross", { participants: [MOVING, RESTING], step: 0.5 }),
    (error: unknown): boolean => named(error, "participants[1].plan"),
  );
});

test("refuses the sole participant's route against a fixed obstacle", (): void => {
  assert.throws(
    () =>
      admitPassageArchetype("cross", {
        participants: [MOVING],
        obstacles: [{ id: "resting", footprint: DISC, margin: 0.5 }],
        step: 0.5,
      }),
    (error: unknown): boolean => named(error, "participants[0].plan"),
  );
});

function named(error: unknown, axis: string): boolean {
  const refusal = error as { name: string; axis: string; reason: string };
  assert.equal(refusal.name, "AutoMovieArchetypeRefusal");
  assert.equal(refusal.axis, axis);
  assert.match(refusal.reason, /moving/);
  assert.match(refusal.reason, /resting/);
  return true;
}
