import {
  AutoMovieEngineMotionKeyCurve,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_motion_key_curve(): void {
  // 1.
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "pass", time: 0, value: 2 },
    { type: "stop", time: 0.5, value: 3 },
    { type: "velocity", time: 1.25, value: -1, velocity: -4 },
    { type: "pass", time: 2, value: -3 },
  ];
  const curve: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(keys),
  );
  assert.ok(
    keys.every((key: AutoMovieEngineMotionKeyCurve.IKey): boolean => curve.at(key.time) === key.value) &&
    curve.at(-1) === 2 &&
    curve.at(5) === -3,
    "each key's time reads its value, and the ends hold outside",
  );

  // 2.
  const rest: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 2, value: 10 },
    ]),
  );
  // A tenth of a millisecond from a stop the quintic's own slope is
  // 5 · 30 s^2 (1 - s)^2 per second with s = 5e-5, under 4e-7; the difference
  // quotient's rounding is about 1e-10.
  const h: number = 1e-4;
  assert.ok(
    Math.abs(rest.at(1) - 5) <= 1e-12 &&
    Math.abs(rest.at(0.5) - 1.03515625) <= 1e-12 &&
    Math.abs((rest.at(h) - rest.at(0)) / h) <= 1e-6 &&
    Math.abs((rest.at(2) - rest.at(2 - h)) / h) <= 1e-6,
    "two stops read the minimum-jerk quintic and rest at both ends",
  );

  // 3.
  const strike: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3 },
      { type: "stop", time: 2, value: 4 },
    ]),
  );
  // Each side's second derivative at the key is 6 per second squared, so a
  // one-sided quotient over a microsecond is off by 3e-6, and its rounding by
  // about 1e-10.
  const d: number = 1e-6;
  assert.ok(
    Math.abs(strike.at(0.5) - 0.125) <= 1e-12 &&
    Math.abs(strike.at(1.5) - 2.875) <= 1e-12 &&
    Math.abs((strike.at(1) - strike.at(1 - d)) / d - 3) <= 1e-5 &&
    Math.abs((strike.at(1 + d) - strike.at(1)) / d - 3) <= 1e-5,
    "a velocity key is passed at its declared rate",
  );

  // 4.
  const flat: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(
      [0, 1, 1, 1, 2].map(
        (value: number, time: number): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: "pass",
          time,
          value,
        }),
      ),
    ),
  );
  assert.ok(
    [1.1, 1.5, 2, 2.5, 2.9].every((time: number): boolean => flat.at(time) === 1),
    "three equal adjacent keys stay flat between them",
  );

  // 5.
  const angle: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare(
      [
        { type: "pass", time: 0, value: 170 },
        { type: "pass", time: 1, value: -170 },
      ],
      { angle: true },
    ),
  );
  assert.ok(Math.abs(angle.at(0.5) - 180) <= 1e-12, "an angle turns the short way round");

  // 6.
  const times: number[] = [0.1, 0.4, 0.7, 1.1, 1.6, 1.9];
  const forward: number[] = times.map(curve.at);
  const backward: number[] = [...times].reverse().map(curve.at).reverse();
  assert.deepEqual(backward, forward, "a time reads the same value in any order");

  // 7.
  const wrongClock = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "pass", time: 1, value: 0 },
    { type: "pass", time: 1, value: 1 },
  ]);
  assert.ok(
    !wrongClock.success &&
    wrongClock.type === "times" &&
    wrongClock.axis === "keys[1].time",
    "key times that do not increase are refused",
  );

  // 8.
  const monotone: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "pass", time: 0, value: 0 },
      { type: "pass", time: 1, value: 0.1 },
      { type: "pass", time: 2, value: 1 },
    ]),
  );
  const reads: number[] = Array.from({ length: 201 }, (_, i: number): number =>
    monotone.at(i / 100),
  );
  assert.ok(
    Math.abs(monotone.at(0.5) - 0.0125) <= 1e-12 &&
    reads.every((value: number, i: number): boolean => i === 0 || value >= reads[i - 1]!),
    "pass keys on monotone values never turn back",
  );

  // 9.
  const refusal = AutoMovieEngineMotionKeyCurve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 4 },
  ]);
  assert.ok(
    !refusal.success &&
    refusal.type === "velocity" &&
    refusal.axis === "keys[1].velocity" &&
    refusal.feasible?.minimum === 0 &&
    refusal.feasible.maximum === 3,
    "a rate that turns the curve back is refused with the monotone rates",
  );

  // 10.
  const impact: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "velocity", time: 1, value: 1, velocity: 3, after: 1 },
      { type: "stop", time: 2, value: 2 },
    ]),
  );
  assert.ok(
    Math.abs(impact.at(1.5) - 1.625) <= 1e-12 &&
    Math.abs(impact.rate(1 - 1e-9) - 3) <= 1e-6 &&
    Math.abs(impact.rate(1) - 1) <= 1e-12,
    "a key arriving and leaving at different rates keeps both",
  );

  // 11.
  const quintic: AutoMovieEngineMotionKeyCurve.IPrepared = admitted(
    AutoMovieEngineMotionKeyCurve.prepare([
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 1, value: 1 },
    ]),
  );
  assert.ok(
    Math.abs(quintic.rate(0.5) - 1.875) <= 1e-12 &&
    quintic.rate(-1) === 0 &&
    quintic.rate(2) === 0,
    "the quintic's rate peaks at 1.875 and rests outside the keys",
  );

  // 12.
  const line: AutoMovieEngineMotionKeyCurve.IPreparedVector = admitted(
    AutoMovieEngineMotionKeyCurve.prepareVector([
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
      { type: "stop", time: 1, value: { x: 1, y: 2, z: 3 } },
    ]),
  );
  const quarter: { x: number; y: number; z: number } = line.at(0.25);
  assert.ok(
    Math.abs(quarter.x - 0.103515625) <= 1e-12 &&
    Math.abs(quarter.y - 0.20703125) <= 1e-12 &&
    Math.abs(quarter.z - 0.310546875) <= 1e-12,
    "vector stops move along their line on the quintic",
  );

  // 13.
  const turn: AutoMovieEngineMotionKeyCurve.IPreparedRotation = admitted(
    AutoMovieEngineMotionKeyCurve.prepareRotation([
      { type: "stop", time: 0, value: { x: 0, y: 0, z: 0, w: 1 } },
      {
        type: "stop",
        time: 1,
        value: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      },
    ]),
  );
  const half: { x: number; y: number; z: number; w: number } = turn.at(0.5);
  assert.ok(
    Math.abs(half.x) <= 1e-12 &&
    Math.abs(half.y - Math.sin(Math.PI / 8)) <= 1e-12 &&
    Math.abs(half.z) <= 1e-12 &&
    Math.abs(half.w - Math.cos(Math.PI / 8)) <= 1e-12,
    "rotation stops turn on the shortest arc on the quintic",
  );
}

function admitted<T>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal,
): T {
  if (!result.success) throw new Error(result.fix);
  return result.value;
}
