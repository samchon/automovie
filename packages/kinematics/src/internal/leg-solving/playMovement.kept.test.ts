import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";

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
