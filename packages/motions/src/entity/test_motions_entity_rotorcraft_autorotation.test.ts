import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";
import { AutoMovieMotionRotorcraft } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../../../test/src/support/motions/fixtureEntities";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Bind a helicopter's prepared autorotation keys and blade travel to its rig.
 *
 * Scenarios:
 *
 * 1. A shot beginning at second 12 keeps its four authored cues, sampled body
 *    positions and accumulated travel on that same clock.
 * 2. The terminal pose holds, and a backward seek replays the earlier pose.
 * 3. A fixed joint or an entry on the flare marker reports its exact refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the film cues, named blade travel, endpoint hold, replay and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the template's public plan and refusal results.
 * @evidence contracts/development/testing.md#independent-expectations Reads the authored positions at the cue seconds and checks signed blade travel against the area under the keyed speeds.
 */
export function test_motions_entity_rotorcraft_autorotation(): void {
  const props: AutoMovieMotionRotorcraft.IAutorotation<"frame" | "spindle"> = {
    entity: fixtureEntities.turntable(),
    rotor: "spindle",
    descent: {
      position: { x: 0, y: 11, z: 2 },
      velocity: { x: 2, y: -1, z: 0 },
      time: 12,
      ground: 6,
      heading: 90,
      pitch: 0,
      speed: 3,
      spin: "clockwise",
      flare: 2,
      sink: 1,
      keys: [
        {
          time: 14,
          position: { x: 4, y: 8, z: 2 },
          velocity: { x: 2, y: -2, z: 0 },
          pitch: -20,
          speed: 5,
        },
        {
          time: 15,
          position: { x: 5.5, y: 6.5, z: 2 },
          velocity: { x: 1, y: -1, z: 0 },
          pitch: -8,
          speed: 7,
        },
        {
          time: 16,
          position: { x: 6, y: 6, z: 2 },
          velocity: { x: 0, y: -0.25, z: 0 },
          pitch: 0,
          speed: 1,
        },
      ],
    },
  };
  const result = AutoMovieMotionRotorcraft.autorotate(props);
  if (!result.success) throw new Error(result.fix);
  const plan = result.value;
  TestValidator.equals<IAutoMovieMotionEntityPlan.IInstant[]>(
    "the body's cues and authored blade keys share a film clock",
    plan.instants,
    [
      { name: "entry", time: 12 },
      { name: "flare", time: 14 },
      { name: "cushion", time: 15 },
      { name: "touchdown", time: 16 },
    ],
  );
  TestValidator.predicate(
    "the clock keeps the entry and touchdown as its bounds",
    plan.entity === props.entity && plan.start === 12 && plan.end === 16,
  );
  const radiansToDegrees = 180 / Math.PI;
  const [flare, cushion, touchdown] = props.descent.keys;
  for (const { time, position, radians } of [
    { ...touchdown, time: 18, radians: 18 },
    { ...flare, radians: 8 },
    { ...cushion, radians: 14 },
    { ...touchdown, radians: 18 },
    { ...flare, radians: 8 },
  ]) {
    const pose = plan.pose(time);
    TestValidator.predicate(
      `body and signed main rotor at ${time} s`,
      vclose(pose.root.position, position, 1e-10) &&
        nclose(pose.travels.spindle!, -radians * radiansToDegrees, 1e-9),
    );
  }
  TestValidator.predicate(
    "touchdown retains incoming velocity and holds afterwards",
    vclose(plan.rate(16)!.velocity, touchdown.velocity, 1e-10) &&
      vclose(plan.rate(18)!.velocity, { x: 0, y: 0, z: 0 }, 1e-10),
  );

  const fixed = AutoMovieMotionRotorcraft.autorotate({
    ...props,
    rotor: "frame",
  });
  const low = AutoMovieMotionRotorcraft.autorotate({
    ...props,
    descent: { ...props.descent, position: flare.position },
  });
  TestValidator.predicate(
    "a fixed link refuses the rotor binding",
    !fixed.success && fixed.type === "rotorBinding" && fixed.axis === "rotor",
  );
  TestValidator.predicate(
    "the entry height refusal keeps its original axis and value",
    !low.success && low.type === "height" && low.axis === "position.y" && low.value === 8,
  );
}
