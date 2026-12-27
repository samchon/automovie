import type { IAutoMovieResolvedPieces, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

const HINGE: IAutoMovieRig = {
  type: "rig", id: "arm",
  links: ["mount", "turner"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "hinge", parent: "mount", child: "turner", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }] },
  }],
};

test("a joint keeps its angle between two goals that ask the same", (): void => {
  const { movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "kept", end: atMoment("end"), bodies: [placeBody("arm", HINGE, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("first", 5), momentAt("second", 9), momentAt("end", 10),
      ...([["first", "begin"], ["second", "first"]] as const).map(([at, from]) => ({
        ...goalOnValue({ id: `at ${at}`, at: atMoment(at), body: "arm", of: "hinge", axis: "turn", value: 40, spread: 0 }),
        approach: { from: atMoment(from), pace: { type: "eased" } } as const,
      })),
    ],
  });
  const curve = movement.pieces[0]!.coordinates[0]!;
  for (const second of [5, 7, 9]) near(evaluateStagedCurve(curve, second, 0)[0]!, 40, TRIAL_SETTING.tolerance.angle, `at ${second} s ${detail}`);
  assert.deepEqual(violations, [], detail);
});

test("a root keeps its table displacement when the driving hinge stops or goes on", () => {
  const failures: unknown[] = [];
  for (const next of [10, 20]) {
    const home = atMoment("home");
    const kept = { type: "kept", at: home } as const;
    const ride = spanOf(atMoment("begin"), home);
    const block = createBlockRig({ id: "load", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 1, sites: [] });
    const coordinate = { body: "arm", of: "hinge", axis: "turn" };
    const tolerance = { ...TRIAL_SETTING.tolerance, distance: 0.001 };
    const { timed, movement, violations, detail } = playRounds({
      ...TRIAL_SETTING, id: "stop", gravity: TRIAL_ORIGIN.position, tolerance, end: atMoment("end"),
      bodies: [placeBody("arm", HINGE, {}, true), placeBody("load", block)],
      statements: [
        momentAt("begin", 0), momentAt("home", 1), momentAt("end", 2),
        ...([["home", "begin", 10], ["end", "home", next]] as const).map(([at, from, value]) => ({
          ...goalOnValue({ id: "turn " + at, at: atMoment(at), ...coordinate, value, spread: 0 }),
          approach: { from: atMoment(from), pace: { type: "eased" } } as const,
        })),
        {
          type: "relation", id: "ride", during: ride, a: TRIAL_WORLD, b: onBody("load"),
          meet: "frames", lead: 1, hold: { x: { type: "open" } },
        },
        {
          type: "coupling", id: "advance", during: ride, tie: {
            type: "table", leader: { type: "coordinate", coordinate },
            follower: { type: "direction", relation: "ride", direction: "x" },
            rows: [{ leader: 0, follower: 0 }, { leader: 20, follower: 0.04 }],
          },
        },
        {
          type: "relation", id: "stopped", during: spanOf(home), a: TRIAL_WORLD, b: onBody("load"),
          meet: "frames", lead: 1, hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
        },
      ],
    });
    const observe = (pieces: readonly IAutoMovieResolvedPieces[]) => [1, 1.5, 2].flatMap((second) =>
      (["left", "right"] as const).map((side) => {
        const { bodies } = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0, 1], second, side,
        }));
        const load = bodies.find(({ body }) => body === 1);
        return { second, side, x: load?.root.position.x, rate: load?.velocity?.linear.x,
          driver: bodies.find(({ body }) => body === 0)?.values[0] };
      }));
    const final = observe(movement.pieces);
    const held = final.every(({ second, driver, x }) =>
      x !== undefined && Math.abs(x - 0.02) <= tolerance.distance &&
      (second === 1.5 || (driver !== undefined && Math.abs(driver - (second === 1 ? 10 : next)) <= tolerance.angle)));
    if (violations.length || !held) {
      const { made } = movement;
      failures.push({ next, final, carried: made && observe(made.carried.pieces), folded: made && observe(made.kept.given),
        held: made && observe(made.kept.pieces), corrections: movement.corrections.filter(({ body }) => body === 1), detail });
    }
  }
  assert.deepEqual(failures, []);
});
