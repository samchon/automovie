import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

test("a ball keeps to its border between two poses, where a base leads one swing and a goal the other", (): void => {
  const freedom = { range: { least: -40, most: 40 }, rest: 0 };
  const swing = (axis: "x" | "y") => ({ of: "ball", axis });
  const { movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "swings", end: atMoment("end"),
    bodies: [placeBody("arm", {
      type: "rig", id: "arm", links: ["mount", "ball"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{
        id: "ball", parent: "mount", child: "ball", frame: TRIAL_ORIGIN,
        motion: { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom },
      }],
    }, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("half", 0.5), momentAt("end", 1),
      baseOf("goes", "arm", spanOf(atMoment("begin"), atMoment("end")), ([["begin", 0], ["half", 38], ["end", 0]] as const).map(
        ([at, value]) => ({ at: atMoment(at), values: [{ ...swing("x"), value }] }),
      )),
      {
        ...goalOnValue({ id: "reaches", at: atMoment("end"), body: "arm", ...swing("y"), value: 38, spread: 0 }),
        approach: { from: atMoment("begin"), pace: { type: "eased" } },
      },
    ],
  });
  const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
  const read = (coordinate: number, second: number): number => evaluateStagedCurve(curves[coordinate]!, second, 0)[0]!;
  const shares: readonly number[] = Array.from({ length: 101 }, (_, step) => AutoMovieGeometryMath.hypot(read(0, step / 100), read(1, step / 100)) / 40);
  assert.ok(Math.max(...shares) <= 1 + TRIAL_SETTING.tolerance.angle / 40, `a share of ${Math.max(...shares)} ${detail}`);
  near(read(1, 1), 38, TRIAL_SETTING.tolerance.angle, `where it meets ${detail}`);
  assert.deepEqual(violations, [], detail);
});
