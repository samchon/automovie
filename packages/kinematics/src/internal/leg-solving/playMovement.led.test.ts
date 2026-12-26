import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieStagedCurve } from "@automovie/interface";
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

/** A joint that stays at rest over the first 30 degrees of another one and then turns as fast as that. */
const followed = (leader: number): number => Math.max(0, leader - 30);

const jointOf = (id: string, parent: string): IAutoMovieRigJoint => ({
  id, parent, child: id, frame: TRIAL_ORIGIN,
  motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }] },
});

const RIG: IAutoMovieRig = {
  type: "rig", id: "arm",
  links: ["mount", "leads", "follows"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [jointOf("leads", "mount"), jointOf("follows", "leads")],
  couplings: [{
    type: "table", id: "tie", leader: { of: "leads" }, follower: { of: "follows" },
    rows: [-170, 0, 30, 170].map((leader) => ({ leader, follower: followed(leader) })),
  }],
};

test("a joint that another one leads follows it all the way to a target", (): void => {
  const { movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "led", end: atMoment("end"), bodies: [placeBody("arm", RIG, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("meets", 1), momentAt("end", 1.5),
      {
        ...goalOnValue({ id: "reaches", at: atMoment("meets"), body: "arm", of: "leads", axis: "turn", value: 90, spread: 0 }),
        approach: { from: atMoment("begin"), pace: { type: "eased" } },
      },
    ],
  });
  const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
  const read = (coordinate: number, second: number): number => evaluateStagedCurve(curves[coordinate]!, second, 0)[0]!;
  near(read(0, 1), 90, TRIAL_SETTING.tolerance.angle, `where it meets ${detail}`);
  for (let step: number = 0; step <= 60; ++step)
    near(read(1, step / 40), followed(read(0, step / 40)), TRIAL_SETTING.tolerance.angle, `led at ${step / 40} s ${detail}`);
  assert.deepEqual(violations, [], detail);
});
