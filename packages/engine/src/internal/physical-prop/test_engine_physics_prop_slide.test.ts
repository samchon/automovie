import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  type AutoMovieEnginePhysicalProp,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { PhysicalPropSlideFixture } from "../../../../../test/src/support/physics/PhysicalPropSlideFixture";
import { nclose } from "../../../../../test/src/features/internal/nclose";

const { admitted, near, refused, slide } = PhysicalPropSlideFixture;

export function test_engine_physics_prop_slide(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const sin: number = 0.5;
  const cos: number = Math.sqrt(3) / 2;
  const slope: IAutoMovieVector3 = { x: sin, y: cos, z: 0 };
  // Down the slope runs along (cos 30°, −sin 30°, 0).
  const down: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide(slope, 0.2, { x: 0, y: 0, z: 0 }, 2),
  );
  assert.deepEqual(down.interval, undefined, "straight slide has no integrated intervals");
  const accel: number = g * (sin - 0.2 * cos);
  assert.deepEqual(down.rest, Infinity, "never rests");
  near("down after 2 s", down.at(2).transform.position, {
    x: 0.5 * accel * 4 * cos,
    y: -0.5 * accel * 4 * sin,
    z: 0,
  });
  near("down acceleration", down.at(1).acceleration, {
    x: accel * cos,
    y: -accel * sin,
    z: 0,
  });

  const level: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 3, y: 0, z: 0 }, 2),
  );
  assert.ok(nclose(level.rest, 3 / (0.5 * g), 1e-9), `level rest ${level.rest}`);
  near("level at 0.3 s", level.at(0.3).transform.position, {
    x: 3 * 0.3 - 0.25 * g * 0.09,
    y: 0,
    z: 0,
  });
  const after: IAutoMovieMotionFrameSample = level.at(1.5);
  near("level held", after.transform.position, {
    x: 9 / g,
    y: 0,
    z: 0,
  });
  near("level held still", after.velocity, { x: 0, y: 0, z: 0 });

  const brake: number = g * (sin + 0.7 * cos);
  const up: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide(slope, 0.7, { x: -2 * cos, y: 2 * sin, z: 0 }, 1),
  );
  assert.ok(nclose(up.rest, 2 / brake, 1e-9), `uphill rest ${up.rest}`);
  near("uphill stop", up.at(1).transform.position, {
    x: (-2 / brake) * cos,
    y: (2 / brake) * sin,
    z: 0,
  });

  refused(
    slide({ x: 0, y: 1, z: 0 }, -0.1, { x: 1, y: 0, z: 0 }, 1),
    "surface",
    "surface.friction",
  );
  refused(
    slide({ x: 0, y: -1, z: 0 }, 0.5, { x: 1, y: 0, z: 0 }, 1),
    "surface",
    "surface.normal",
  );
  refused(
    slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 1, y: 1, z: 0 }, 1),
    "leaving",
    "velocity",
  );
  checkBoundaries();
  checkTransverse();
}

/**
 * The slide clock holds the incoming and outgoing endpoints.
 *
 * Scenarios:
 *
 * 1. At film second 4, 1.5 m/s under 3 m/s² braking travels 0.375 m
 *    in 0.5 s, even when the requested read window is shorter.
 * 2. A weakly braked uphill throw turns and accelerates downhill.
 * 3. On a 45-degree grade at unit friction, a stationary prop holds and
 *    a moving downhill prop keeps its speed until the supplied end.
 */
function checkBoundaries(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const level = admitted(
    slide({ x: 0, y: 1, z: 0 }, 3 / g, { x: 0, y: 0, z: 1.5 }, 4.1, 4),
  );
  assert.ok(
    nclose(level.rest, 4.5, 1e-12) &&
    level.end === level.rest &&
    level.instants.length === 1 &&
    level.instants[0]?.label === "rest" &&
    level.instants[0].time === level.rest,
    "one rest at film second 4.5",
  );
  near("after rest", level.at(5).transform.position, { ...zero, z: 0.375 });
  near("at release", level.at(4).velocity, zero);
  near("before release", level.at(3).transform.position, zero);
  near("before rest", level.at(4.49).velocity, { ...zero, z: 0.03 });
  near("at rest", level.at(4.5).velocity, zero);

  const slope: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
  const uphill: IAutoMovieVector3 = { x: -1, y: 1, z: 0 };
  const returning = admitted(slide(slope, 0.5, uphill, 2));
  // Each world component decelerates at 3g/4 on ascent, then the
  // downhill components accelerate at g/4 from the turning point.
  const turn: number = 4 / (3 * g);
  assert.deepEqual(returning.rest, Infinity, "turn is transient");
  assert.ok(
    returning.turn !== undefined && nclose(returning.turn, turn, 1e-12),
    "the uphill zero-rate second is returned",
  );
  const truncated = admitted(slide(slope, 0.5, uphill, turn / 2));
  assert.deepEqual(truncated.turn, undefined, "no turn before reversal");
  const unbraked = admitted(slide(slope, 0, uphill, 2, 1));
  const unbrakedTurn: number = 1 + 2 / g;
  assert.ok(
    unbraked.turn !== undefined && nclose(unbraked.turn, unbrakedTurn, 1e-12),
    "the zero-friction turning second uses the film clock",
  );
  near(
    "the frictionless turning rate",
    unbraked.at(unbrakedTurn).velocity,
    zero,
  );
  near("at the turn", returning.at(turn).velocity, zero);
  const displacement: number = -turn / 2 + g / 32;
  near(
    "half a second after turning",
    returning.at(turn + 0.5).transform.position,
    {
      x: displacement,
      y: -displacement,
      z: 0,
    },
  );
  near("return velocity", returning.at(turn + 0.5).velocity, {
    x: g / 8,
    y: -g / 8,
    z: 0,
  });

  const held = admitted(slide(slope, 1, zero, 2, 1));
  assert.deepEqual(held.rest, 1, "static friction holds at release");
  near("static hold", held.at(2).transform.position, zero);
  const coasting = admitted(slide(slope, 1, { x: 1, y: -1, z: 0 }, 2, 1));
  assert.deepEqual(coasting.rest, Infinity, "critical downhill motion persists");
  assert.deepEqual(coasting.end, 2, "read horizon");
  assert.deepEqual(coasting.instants.length, 0, "no rest instant");
  near("coasting inside", coasting.at(1.9).velocity, { x: 1, y: -1, z: 0 });
  near("at the horizon", coasting.at(2).velocity, zero);
  near("beyond the horizon", coasting.at(3).transform.position, {
    x: 1,
    y: -1,
    z: 0,
  });
  const slowing = admitted(slide(slope, 2, { x: 1, y: -1, z: 0 }, 2));
  assert.ok(nclose(slowing.rest, 2 / g, 1e-12), "downhill braking time");
  near("downhill braking distance", slowing.at(2).transform.position, {
    x: 1 / g,
    y: -1 / g,
    z: 0,
  });
}

/**
 * An across-slope launch turns downhill and reaches rest at its solved event.
 *
 * Scenarios:
 *
 * 1. Launch at 2 m/s across a 45-degree grade with friction 2.
 *    The downhill and transverse terminal displacements follow by
 *    integrating the velocity components to rest.
 */
function checkTransverse(): void {
  const across = admitted(
    slide({ x: 1, y: 1, z: 0 }, 2, { x: 0, y: 0, z: 2 }, 8, 3),
  );
  const a: number = AutoMovieEngineGravity.STANDARD / Math.SQRT2;
  // Friction acceleration is 2a. The quantity 2|v| + v_down starts
  // at 4 m/s, decreases at 3a, and vanishes only at rest.
  assert.ok(
    nclose(across.rest, 3 + 4 / (3 * a), 1e-12) &&
    across.end === across.rest &&
    across.instants[0]?.time === across.rest,
    "transverse stop time",
  );
  // With dτ = dt/|v|, |v| ± v_down = 2 exp(-(2 ∓ 1)aτ) and
  // v_cross = 2 exp(-2aτ). Integrating v |v| dτ from 0 to infinity
  // gives 1/(3a) downhill and 16/(15a) across. Allow the film's 1 mm
  // position refinement for the integrated terminal position.
  const end: IAutoMovieVector3 = across.at(across.rest).transform.position;
  const downhill: number = 1 / (3 * a * Math.SQRT2);
  assert.ok(
    Math.hypot(end.x - downhill, end.y + downhill, end.z - 16 / (15 * a)) <=
    AutoMovieEngineFilmTolerance.REFINEMENT,
    "solved stop position",
  );
  near("held beyond event", across.at(8).transform.position, end);
  near("event is at rest", across.at(across.rest).velocity, {
    x: 0,
    y: 0,
    z: 0,
  });
  const read: AutoMovieEnginePhysicalProp.ISlidePlan["interval"] = across.interval;
  if (read === undefined) throw new Error("Transverse slide must expose its retained intervals");
  const first: IAutoMovieMotionTrajectoryInterval = read(0);
  const next: IAutoMovieMotionTrajectoryInterval = read(first.end);
  assert.deepEqual(first.start, 0, "interval clock starts at release");
  assert.deepEqual(next.start, first.end, "adjacent interval owns its opening");
  assert.deepEqual(first.first[2], 2, "moving tangent at release");
  assert.deepEqual(across.at(across.start).velocity.z, 0, "held rate at release");
  assert.ok(first.startState !== read(0).startState, "interval calls own their arrays");
  const span: number = first.end - first.start;
  const midpoint: number[] = [0, 1, 2].map((axis): number =>
    (first.startState[axis]! + first.endState[axis]!) / 2 +
      (first.first[axis]! - first.last[axis]!) * span / 8,
  );
  const shown: IAutoMovieVector3 = across.at(
    across.start + span / 2,
  ).transform.position;
  assert.ok(
    Math.hypot(shown.x - midpoint[0]!, shown.y - midpoint[1]!, shown.z - midpoint[2]!) < 1e-12,
    "original Hermite midpoint",
  );
}
