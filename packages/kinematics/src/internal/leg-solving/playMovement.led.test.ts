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

test("Check dependent slides and driven limits under retiming and rotation", () => {
  for (const end of [1, 2]) for (const direction of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }]) {
    const ids = ["mount", "first", "middle", "tip"];
    const rig: IAutoMovieRig = {
      type: "rig", id: "rail",
      links: ids.map((id) => ({ id, mass: null, solids: [] })),
      joints: ids.slice(1).map((id, i) => ({
        id, parent: ids[i]!, child: id, frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{
          id: "travel", motion: "slide", direction, range: { least: 0, most: 1 }, rest: 0,
        }] },
      })),
      couplings: [2, 1].map((i) => ({
        id: "take" + i, type: "table", leader: { of: ids[i]! }, follower: { of: ids[i + 1]! },
        rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.5 }],
      })),
    };
    const { movement, violations, detail } = playRounds({
      ...TRIAL_SETTING, id: "extend", end: atMoment("end"), bodies: [placeBody("rail", rig, {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", end),
        {
          ...goalOnValue({ id: "extend", at: atMoment("end"), body: "rail", of: "first", axis: "travel", value: 0.8, spread: 0 }),
          approach: { from: atMoment("begin"), pace: { type: "eased" } },
        },
      ],
    });
    assert.deepEqual(violations, [], detail);
    const { coordinates } = movement.pieces[0]!;
    for (const fraction of [1, 0.25, 0.75, 0, 0.5]) {
      const [a, b, c] = coordinates.map((curve) => evaluateStagedCurve(curve, end * fraction)[0]!);
      if (fraction === 1) near(a!, 0.8, TRIAL_SETTING.tolerance.distance, detail);
      near(b!, a! / 2, TRIAL_SETTING.tolerance.distance / 10, detail);
      near(c!, a! / 4, TRIAL_SETTING.tolerance.distance / 10, detail);
    }
  }
});

test("a joint whose range another one opens keeps to it between two poses", (): void => {
  const hinge = (id: string, parent: string, range: object): IAutoMovieRigJoint => {
    const joint: IAutoMovieRigJoint = jointOf(id, parent);
    assert.ok(joint.motion.type === "axes");
    return { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, ...range })) } };
  };
  const { couplings: _, ...rest } = RIG;
  const { movement, detail } = playRounds({
    ...TRIAL_SETTING, id: "opened", end: atMoment("end"),
    bodies: [placeBody("arm", {
      ...rest,
      joints: [jointOf("leads", "mount"), hinge("follows", "leads", {
        range: { least: 0, most: 170 },
        rangeBy: { coordinate: { of: "leads" }, rows: [{ at: -170, least: 0, most: 0 }, { at: 30, least: 0, most: 0 }, { at: 170, least: 0, most: 140 }] },
      })],
    }, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("meets", 1), momentAt("end", 1.5),
      ...([["leads", 60], ["follows", 30]] as const).map(([of, value]) => ({
        ...goalOnValue({ id: of, at: atMoment("meets"), body: "arm", of, axis: "turn", value, spread: 0 }),
        approach: { from: atMoment("begin"), pace: { type: "eased" } } as const,
      })),
    ],
  });
  const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
  const read = (coordinate: number, second: number): number => evaluateStagedCurve(curves[coordinate]!, second, 0)[0]!;
  near(read(1, 1), 30, TRIAL_SETTING.tolerance.angle, `where it meets ${detail}`);
  const beyond: readonly number[] = Array.from({ length: 61 }, (_, step) => read(1, step / 40) - followed(read(0, step / 40)));
  assert.ok(Math.max(...beyond) <= TRIAL_SETTING.tolerance.angle, `${Math.max(...beyond)} degrees beyond its range ${detail}`);
});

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
