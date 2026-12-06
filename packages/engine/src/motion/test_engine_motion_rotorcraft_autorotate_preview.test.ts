import { AutoMovieEngineMotionRotorcraft as Rotorcraft } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
/**
 * Pins the rotorcraft preview's body trajectory, cues and signed blade travel.
 *
 * Scenarios:
 *
 * 1. An entry on the ground-relative flare marker returns a height refusal.
 * 2. Authored cues produce a continuous descent, easing pitch and an exact touchdown.
 * 3. Changing blade speed accumulates signed travel through each cue on the same clock.
 * 4. Unordered times, a negative blade speed, a climbing arc and excessive arrival sink refuse.
 */
export function test_engine_motion_rotorcraft_autorotate_preview(): void {
  const props: Rotorcraft.IAutorotation = {
    position: { x: 0, y: 11, z: 2 },
    velocity: { x: 2, y: -1, z: 0 },
    time: 1,
    ground: 6,
    heading: 90,
    pitch: 0,
    speed: 3,
    spin: "clockwise",
    flare: 2,
    sink: 1,
    keys: [
      {
        time: 3,
        position: { x: 4, y: 8, z: 2 },
        velocity: { x: 2, y: -2, z: 0 },
        pitch: -20,
        speed: 5,
      },
      {
        time: 4,
        position: { x: 5.5, y: 6.5, z: 2 },
        velocity: { x: 1, y: -1, z: 0 },
        pitch: -8,
        speed: 7,
      },
      {
        time: 5,
        position: { x: 6, y: 6, z: 2 },
        velocity: { x: 0, y: -0.25, z: 0 },
        pitch: 0,
        speed: 1,
      },
    ],
  };
  const [flare, cushion, touchdown] = props.keys;
  const onMarker = Rotorcraft.autorotate({
    ...props,
    position: { ...props.position, y: 8 },
  });
  TestValidator.predicate(
    "entry exactly at the flare marker preserves the height refusal",
    !onMarker.success &&
      onMarker.type === "height" &&
      onMarker.axis === "position.y" &&
      onMarker.value === 8 &&
      onMarker.feasible === null &&
      onMarker.fix === "Place the entry above the shot's ground and flare marker.",
  );
  const result = Rotorcraft.autorotate(props);
  if (!result.success) throw new Error(result.fix);
  const plan: Rotorcraft.IPlan = result.value;
  TestValidator.equals(
    "cue seconds on the enclosing flight clock",
    plan.instants,
    [
      { label: "entry", time: 1 },
      { label: "flare", time: 3 },
      { label: "cushion", time: 4 },
      { label: "touchdown", time: 5 },
    ],
  );
  TestValidator.predicate(
    "entry shows its supplied position and velocity at the offset start",
    plan.start === 1 &&
      plan.end === 5 &&
      plan.tilt === 20 &&
      vclose(plan.at(1).transform.position, props.position, EPSILON) &&
      vclose(plan.at(1).velocity, props.velocity, EPSILON),
  );
  const midFlare: IAutoMovieMotionFrameSample = plan.at(3.5);
  const sin: number = Math.sin((-7 * Math.PI) / 180) * Math.SQRT1_2;
  const cos: number = Math.cos((-7 * Math.PI) / 180) * Math.SQRT1_2;
  TestValidator.predicate(
    "the flare follows the authored cubic and pitches in world space",
    vclose(midFlare.transform.position, { x: 4.875, y: 7.125, z: 2 }, EPSILON) &&
      vclose(midFlare.velocity, { x: 1.5, y: -1.5, z: 0 }, EPSILON) &&
      vclose(midFlare.acceleration, { x: -1, y: 1, z: 0 }, EPSILON) &&
      vclose(midFlare.angularVelocity, { ...ZERO, z: -Math.PI / 8 }, EPSILON) &&
      qclose(midFlare.transform.rotation, { x: sin, y: cos, z: -sin, w: cos }, EPSILON),
  );
  const midCushion: IAutoMovieMotionFrameSample = plan.at(4.5);
  const arrival: IAutoMovieMotionFrameSample = plan.at(5);
  TestValidator.predicate(
    "the cushion decreases sink and reaches ground with the incoming rate",
    vclose(midCushion.transform.position, { x: 5.875, y: 6.15625, z: 2 }, EPSILON) &&
      vclose(midCushion.velocity, { x: 0.5, y: -0.4375, z: 0 }, EPSILON) &&
      vclose(midCushion.acceleration, { x: -1, y: 0.75, z: 0 }, EPSILON) &&
      vclose(arrival.transform.position, touchdown.position, EPSILON) &&
      vclose(arrival.velocity, touchdown.velocity, EPSILON) &&
      vclose(plan.at(0).velocity, ZERO, EPSILON) &&
      vclose(plan.at(6).transform.position, touchdown.position, EPSILON) &&
      vclose(plan.at(6).velocity, ZERO, EPSILON) &&
      vclose(plan.at(6).acceleration, ZERO, EPSILON),
  );

  midFlare.transform.position.y = -100;
  plan.rotors(3.5)[0] = -100;
  plan.turns(3.5)[0] = 100;
  TestValidator.predicate(
    "editing a returned body sample leaves its next read intact",
    nclose(plan.at(3.5).transform.position.y, 7.125, EPSILON),
  );
  for (const [t, speed, radians] of [
    [6, 0, 18],
    [3.5, 6, 10.75],
    [1, 3, 0],
    [4, 7, 14],
    [3, 5, 8],
    [5, 1, 18],
    [0, 0, 0],
    [4.5, 4, 16.75],
    [3.5, 6, 10.75],
  ] as const) {
    const rotors: number[] = plan.rotors(t);
    const turns: number[] = plan.turns(t);
    TestValidator.predicate(
      `one clockwise blade integrates the keyed speed at ${t} s`,
      rotors.length === 1 &&
        turns.length === 1 &&
        nclose(rotors[0]!, speed, EPSILON) &&
        nclose(turns[0]!, (-radians * 180) / Math.PI, EPSILON),
    );
  }

  const badClock = Rotorcraft.autorotate({
    ...props,
    keys: [flare, { ...cushion, time: flare.time }, touchdown],
  });
  const badBlade = Rotorcraft.autorotate({
    ...props,
    keys: [flare, { ...cushion, speed: -7 }, touchdown],
  });
  const badArc = Rotorcraft.autorotate({
    ...props,
    keys: [
      flare,
      { ...cushion, velocity: { ...cushion.velocity, y: -7 } },
      touchdown,
    ],
  });
  const badSink = Rotorcraft.autorotate({
    ...props,
    keys: [flare, cushion, { ...touchdown, velocity: { ...ZERO, y: -1.25 } }],
  });
  TestValidator.predicate(
    "clock, blade, descent and arrival bounds refuse at their authored inputs",
    !badClock.success &&
      badClock.type === "waypoints" &&
      badClock.axis === "keys[1].time" &&
      !badBlade.success &&
      badBlade.type === "rotors" &&
      badBlade.axis === "keys[1].speed" &&
      !badArc.success &&
      badArc.type === "waypoints" &&
      badArc.axis === "keys[1].velocity.y" &&
      !badSink.success &&
      badSink.type === "sink" &&
      badSink.axis === "keys[2].velocity.y" &&
      badSink.feasible?.minimum === -1,
  );
}

const EPSILON: number = 1e-10;
