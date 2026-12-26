import type {
  IAutoMovieDirections,
  IAutoMovieRig,
  IAutoMovieStagedBody,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { answerRelation } from "./answerRelation";

interface IObserved {
  readonly sweeps: number;
  readonly answers: readonly IAutoMovieStagingAnswer[];
}

/** Observe the joint list read by each forward sweep of the hand-written motion. */
function observe(hold: IAutoMovieDirections, x: number): IObserved {
  const played: playStated.IPlayed = playStated({
    end: 1,
    bodies: [{ id: "arm", rig: createReachRig("arm", ["x", "y"], 0.3, 0), place: [x, 0, 0] }],
    statements: [{
      type: "relation", id: "touch", meet: "frames", hold,
      during: spanOf(atMoment("start"), atMoment("last")),
      a: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.6 }),
      b: onBody("arm", "tip"),
    }],
  });
  const body: IAutoMovieStagedBody = played.motion.bodies[0]!;
  const rig: IAutoMovieRig = body.rig.rig;
  let sweeps: number = 0;
  const observed: IAutoMovieStagedBody = {
    ...body,
    rig: {
      ...body.rig,
      rig: {
        ...rig,
        get joints(): NonNullable<IAutoMovieRig["joints"]> {
          ++sweeps;
          return rig.joints!;
        },
      },
    },
  };
  const answers: readonly IAutoMovieStagingAnswer[] = answerRelation({
    context: createContext({ ...played, motion: { ...played.motion, bodies: [observed] } }, null),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: played.staging })),
    held: [],
    masses: [],
  }, played.numberOf("touch"));
  return { sweeps, answers };
}

test("directions share frame samples but keep their own misses", (): void => {
  const open = { type: "open" } as const;
  const height: IAutoMovieDirections = { x: open, z: open, turnX: open, turnY: open, turnZ: open };
  const none: IObserved = observe({ ...height, y: open }, 0);
  assert.deepEqual(none, { sweeps: 0, answers: [] });
  const one: IObserved = observe(height, 0);
  const all: IObserved = observe({}, 0);
  assert.ok(one.sweeps > 0);
  assert.deepEqual(all.answers.map(({ part }) => part), ["meet", "x", "y", "z", "turnX", "turnY", "turnZ"]);
  assert.deepEqual(all.answers.filter(({ part }) => part === "meet" || part === "y"), one.answers);
  assert.ok(all.answers.every(({ outcome }) => outcome.type === "met"));
  const moved: IObserved = observe({}, 0.02);
  assert.deepEqual(moved.answers.filter(({ outcome }) => outcome.type === "nearest").map(({ part }) => part), ["meet", "x"]);
  assert.deepEqual(moved.answers.slice(2), all.answers.slice(2));
  assert.equal(all.sweeps, one.sweeps);
});
