import type { IAutoMovieResolvedPieces, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { groundMovement } from "../root-carrying/groundMovement";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { followWays } from "./followWays";

const cube = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

/** A cube that goes 1 m aside in the frame of another one, and a third one beside them. */
function stage(within: "world" | "carrier"): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: within, gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
    bodies: ["goer", "carrier", "other"].map((id, index) =>
      placeBody(id, cube(id), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: index } } })),
    statements: [
      momentAt("begin", 0), momentAt("end", 2),
      {
        type: "path", id: "way", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("goer"), in: within === "world" ? TRIAL_WORLD : onBody("carrier"),
          attitude: { type: "keyed", keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }] },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 0 } }],
        },
      },
    ],
  };
}

/** Stand one body aside, with every other one as it was. */
const aside = (pieces: readonly IAutoMovieResolvedPieces[], moved: number): readonly IAutoMovieResolvedPieces[] =>
  pieces.map((one) => (one.body === moved ? { ...one, place: standCurve("place", [0, 0.5, moved], one.interval) } : one));

test("a way is written again only where its own frame moves otherwise", (): void => {
  for (const within of ["world", "carrier"] as const)
    withTimed(stage(within), (timed: ITimed) => {
      const { movement: { pieces } } = acceptStaged(groundMovement(timed));
      const first = acceptStaged(followWays(timed, pieces, null));
      assert.equal(first.length, 1);
      for (const moved of [0, 1, 2]) {
        const now = aside(pieces, moved);
        const cold = acceptStaged(followWays(timed, now, null));
        const warm = acceptStaged(followWays(timed, now, { pieces, ways: first }));
        assert.deepEqual(warm, cold);
        const isOtherwise: boolean = within === "carrier" && moved === 1;
        assert.equal(warm[0] === first[0], !isOtherwise, `${within}, body ${moved}`);
        if (isOtherwise) assert.notDeepEqual(warm[0]!.wanted.place, first[0]!.wanted.place);
      }
    });
});

test("what was told of a way is told again by whoever takes it over", (): void => {
  withTimed(stage("carrier"), (timed: ITimed) => {
    const { movement: { pieces } } = acceptStaged(groundMovement(timed));
    const [first] = acceptStaged(followWays(timed, pieces, null));
    const told: unknown[] = [];
    const finding = stagedFinding("AutoMovieKinematicsStepPlaying.ways", {
      kind: "uncalculated", value: null, expected: "A way within the tolerance", reason: "It is not.", fix: "Give it more time.",
    });
    const heard: ITimed = { ...timed, passes: { ...timed.passes, tell: (...one) => told.push(one) } };
    acceptStaged(followWays(heard, pieces, { pieces, ways: [{ ...first!, told: [[finding, 1]] }] }));
    assert.deepEqual(told, [[finding, 1]]);
  });
});
