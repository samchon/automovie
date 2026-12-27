import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";

/** Degrees by which a shank may turn at a bend of its knee: none over the first 30, and then as many as the bend grows. */
const roomAt = (bend: number): number => Math.max(0, bend - 30);

const RIG: IAutoMovieRig = {
  type: "rig", id: "leg",
  links: ["thigh", "shank", "foot"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    {
      id: "bends", parent: "thigh", child: "shank", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 150 }, rest: 0 }] },
    },
    {
      id: "turns", parent: "shank", child: "foot", frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{
          id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 120 }, rest: 0,
          rangeBy: { coordinate: { of: "bends", axis: "turn" }, rows: [0, 30, 150].map((at) => ({ at, least: 0, most: roomAt(at) })) },
        }],
      },
    },
  ],
};

test("a joint whose range follows another one keeps within it between two seconds that both do", (): void => {
  const goals = [["bends", 60], ["turns", 30]] as const;
  const { movement, detail } = playRounds({
    ...TRIAL_SETTING, id: "ranged", end: atMoment("end"), bodies: [placeBody("leg", RIG, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("meets", 1), momentAt("end", 1.5),
      ...goals.map(([of, value]) => ({
        ...goalOnValue({ id: of, at: atMoment("meets"), body: "leg", of, axis: "turn", value, spread: 0 }),
        approach: { from: atMoment("begin"), pace: { type: "eased" } } as const,
      })),
    ],
  });
  const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
  const read = (coordinate: number, second: number): number => evaluateStagedCurve(curves[coordinate]!, second, 0)[0]!;
  // Half way through, one even course for each joint would turn by 15 degrees where none is admitted.
  for (let step: number = 0; step <= 40; ++step) {
    const [bend, turn]: readonly [number, number] = [read(0, step / 40), read(1, step / 40)];
    assert.ok(turn <= roomAt(bend) + TRIAL_SETTING.tolerance.angle, `turned by ${turn} at a bend of ${bend} at ${step / 40} s ${detail}`);
  }
  assert.ok(Math.abs(read(1, 1) - 30) <= TRIAL_SETTING.tolerance.angle, `it ends at ${read(1, 1)} ${detail}`);
});
