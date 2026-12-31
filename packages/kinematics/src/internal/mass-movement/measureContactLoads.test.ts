import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import { measureContactLoads } from "./measureContactLoads";
import { measureFlatSupport } from "./measureFlatSupport";
import { readContactWrench } from "./readContactWrench";
import { turnSupportQuestion } from "./turnSupportQuestion";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Four corners about a middle, on the ground or on an upright wall. */
function patch(relation: number, normal: IAutoMovieVector3, middle: IAutoMovieVector3, most: number | null): AutoMovieKinematicsMassSupport.IContact {
  return {
    relation, normal, friction: 0.8, force: null, share: null, most, pull: null, habit: null,
    corners: [-1, 1].flatMap((a) => [-1, 1].map((b): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.add(middle, normal.y === 1 ? { x: a * 0.05, y: 0, z: b * 0.13 } : { x: a * 0.05, y: b * 0.09, z: 0 }))),
  };
}

test.each([8, 16])("%i vertical turns reuse the flat outline when reporting the reaction", (count) => {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const props: AutoMovieKinematicsMassSupport.IProps = {
    mass: 70, gravity: { ...ZERO, y: -10 }, centre: up, acceleration: ZERO,
    turning: { ...ZERO, y: 2 }, force: ZERO, moment: ZERO, contacts: [patch(0, up, ZERO, null)],
    tolerance: 1e-6, loads: true,
  };
  const full = acceptStaged(AutoMovieKinematicsMassSupport.measure(props));
  const asked = turnSupportQuestion(props, readContactWrench(props));
  const contact = asked.question.contacts[0]!;
  let reads = 0;
  const question = {
    ...asked.question,
    contacts: [{ ...contact, get friction() { ++reads; return contact.friction; } }],
  };
  const flat = measureFlatSupport(question);
  assert.ok(flat?.bears && reads > 0);
  for (const known of [undefined, true]) {
    reads = 0;
    for (let i = 0; i < count; ++i) {
      const answer = measureContactLoads({ ...asked, question }, "test", full.reserve, known);
      assert.deepEqual(acceptStaged(answer), full.loads);
    }
    if (known) assert.equal(reads, 0);
    else assert.ok(reads >= count);
  }
});

test.each([false, true])("the wall bears a load behind the heel only up to release (loads %s)", (loads) => {
  const up = { ...ZERO, y: 1 };
  const heel = -0.058;
  const foot = {
    ...patch(0, up, ZERO, null), friction: 0.62,
    corners: [-0.1, 0.1].flatMap((x) => [heel, 0.13].map((z) => ({ x, y: 0, z }))),
  };
  const wall = {
    ...patch(5, { ...ZERO, z: 1 }, ZERO, null), friction: 0.62,
    corners: [-0.15, 0.15].flatMap((x) => [0.85, 0.95].map((y) => ({ x, y, z: -0.56 }))),
  };
  const feet = foot.corners.map((corner, relation) => ({ ...foot, relation, corners: [corner] }));
  const props: AutoMovieKinematicsMassSupport.IProps = {
    mass: 60, gravity: { ...ZERO, y: -10 }, centre: { x: 0, y: 0.5975, z: -0.4769 },
    acceleration: ZERO, turning: ZERO, force: ZERO, moment: ZERO, contacts: feet, tolerance: 1e-6, loads,
  };
  const measure = (change: Partial<typeof props>) =>
    acceptStaged(AutoMovieKinematicsMassSupport.measure({ ...props, ...change }));
  // Replay a forward acceleration just after release, including the
  // measured pitch moment. The pressure line moves farther behind the heel.
  const moving = {
    centre: { x: 0, y: 0.6036, z: -0.4675 }, turning: { ...ZERO, x: -4.87 },
    acceleration: { x: -15.725 / 60, y: 791.6323 / 60 - 10, z: 294.2605 / 60 },
  };
  for (const contacts of [[foot], feet]) {
    for (const state of [props, moving]) {
      const { centre, turning, acceleration } = state;
      const force = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(acceleration, props.gravity), props.mass);
      const pressure = centre.z - (turning.x + centre.y * force.z) / force.y;
      const held = measure({ ...state, contacts: [...contacts, wall] });
      const released = measure({ ...state, contacts });
      assert.ok(held.reserve > 0);
      if (loads) assert.ok(held.loads!.at(-1)!.force.z > 0);
      assert.ok(pressure < heel);
      assert.ok(Math.abs(released.reserve - (pressure - heel)) <= props.tolerance);
      assert.equal(released.loads, null);
      assert.ok(!released.binding.includes(wall.relation));
    }
    const overFeet = measure({ contacts, centre: { ...props.centre, z: 0 } });
    assert.ok(Math.abs(overFeet.reserve + heel) <= props.tolerance);
    if (loads) assert.equal(overFeet.loads!.length, contacts.length);
  }
});

test.each([null, 60])("a load that is known to be borne has the forces of its whole support, with %s N at most on a hand", (most: number | null): void => {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // Two soles on the ground and a hand on a wall in front.
  const contacts: readonly AutoMovieKinematicsMassSupport.IContact[] = [
    patch(0, up, { x: -0.12, y: 0, z: 0 }, null),
    patch(1, up, { x: 0.12, y: 0, z: 0.1 }, null),
    patch(2, { x: 0, y: 0, z: -1 }, { x: 0.2, y: 1.3, z: 0.5 }, most),
  ];
  // The mass leans past its toes, so that only the hand keeps it.
  const props: AutoMovieKinematicsMassSupport.IProps = {
    mass: 70, gravity: { x: 0, y: -9.81, z: 0 }, centre: { x: 0.05, y: 1, z: 0.26 }, acceleration: ZERO,
    turning: ZERO, force: ZERO, moment: ZERO, contacts, tolerance: 1e-3, loads: true,
  };
  const whole: AutoMovieKinematicsMassSupport.ISupport = acceptStaged(AutoMovieKinematicsMassSupport.measure(props));
  const loads: readonly AutoMovieKinematicsMassSupport.ILoad[] = acceptStaged(
    measureContactLoads(turnSupportQuestion(props, readContactWrench(props)), "test", whole.reserve),
  );
  assert.ok(whole.reserve > 0);
  assert.deepEqual(loads, whole.loads);
  const given: IAutoMovieVector3 = loads.reduce((sum, { force }) => AutoMovieGeometryVector3.add(sum, force), ZERO);
  assert.ok(AutoMovieGeometryVector3.distance(given, { x: 0, y: 70 * 9.81, z: 0 }) <= 1e-3, JSON.stringify(given));
  assert.ok(-loads[2]!.force.z > 10 && -loads[2]!.force.z <= (most ?? Infinity) + 0.1, JSON.stringify(loads[2]));
});
