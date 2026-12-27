import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { acceptStaged } from "../test/acceptStaged";
import { measureContactLoads } from "./measureContactLoads";
import { readContactWrench } from "./readContactWrench";
import { turnSupportQuestion } from "./turnSupportQuestion";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/** Four corners about a middle, on the ground or on an upright wall. */
function patch(relation: number, normal: Vector, middle: Vector, most: number | null): AutoMovieKinematicsMassSupport.IContact {
  return {
    relation, normal, friction: 0.8, force: null, share: null, most, pull: null, habit: null,
    corners: [-1, 1].flatMap((a) => [-1, 1].map((b): Vector =>
      V.add(middle, normal.y === 1 ? { x: a * 0.05, y: 0, z: b * 0.13 } : { x: a * 0.05, y: b * 0.09, z: 0 }))),
  };
}

test.each([null, 60])("a load that is known to be borne has the forces of its whole support, with %s N at most on a hand", (most: number | null): void => {
  const up: Vector = { x: 0, y: 1, z: 0 };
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
  const given: Vector = loads.reduce((sum, { force }) => V.add(sum, force), ZERO);
  assert.ok(V.distance(given, { x: 0, y: 70 * 9.81, z: 0 }) <= 1e-3, JSON.stringify(given));
  assert.ok(-loads[2]!.force.z > 10 && -loads[2]!.force.z <= (most ?? Infinity) + 0.1, JSON.stringify(loads[2]));
});
