import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { rideQuadruped } from "../quadruped-placement/rideQuadruped";
import { layerEquineSpanishWalkArchetype } from "./layerEquineSpanishWalkArchetype";
import { startEquineBar } from "./startEquineBar";

describe("layerEquineSpanishWalkArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "saddle" }, 79);
  const ride = rideQuadruped(horse, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 1.5,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    startFromStanding: true,
    legs: [{ kind: "straight", length: 8 }],
  });
  const spanish = layerEquineSpanishWalkArchetype(ride);
  const fores: ReadonlySet<string> = new Set<string>([...AutoMovieArchetypeQuadrupedBody.BONES.leftFore, ...AutoMovieArchetypeQuadrupedBody.BONES.rightFore]);
  const times: number[] = Array.from({ length: 41 }, (_, k: number): number => (k * ride.duration) / 40);

  test("keeps the base walk's plan, duration and instants", (): void => {
    assert.equal(spanish.plan, ride.plan);
    assert.equal(spanish.duration, ride.duration);
    assert.equal(spanish.instants, ride.instants);
  });

  test("moves only the fore limbs, each about its own shoulder", (): void => {
    let lifted: number = 0;
    for (const t of times) {
      const base = ride.at(t);
      const layered = spanish.at(t);
      assert.deepEqual(layered.placement, base.placement, `t = ${t}`);
      for (const [index, part] of base.archetype.parts.entries()) {
        const after: IAutoMovieModelPart | undefined = layered.archetype.parts[index];
        assert.ok(after !== undefined && after.id === part.id);
        if (!fores.has(part.id)) {
          assert.deepEqual(after.transform, part.transform, `${part.id} at ${t}`);
          continue;
        }
        if (JSON.stringify(after.transform) !== JSON.stringify(part.transform)) ++lifted;
      }
      for (const limb of ["leftFore", "rightFore"] satisfies ("leftFore" | "rightFore")[]) {
        const first: string = AutoMovieArchetypeQuadrupedBody.BONES[limb][0];
        const before = base.archetype.parts.find((part: IAutoMovieModelPart): boolean => part.id === first);
        const shown = layered.archetype.parts.find((part: IAutoMovieModelPart): boolean => part.id === first);
        assert.ok(before !== undefined && shown !== undefined);
        assert.ok(AutoMovieEngineVector3.distance(startEquineBar(shown), startEquineBar(before)) <= 1e-9, `${limb} at ${t}`);
      }
    }
    // A walk swings each fore several times over 8 m.
    assert.ok(lifted > 0);
  });

  test("keeps every contact, the fore limbs carrying none", (): void => {
    for (const t of [0, ride.duration / 3, ride.duration / 2]) assert.deepEqual(spanish.frame("seat", t), ride.frame("seat", t), `t = ${t}`);
  });
});
