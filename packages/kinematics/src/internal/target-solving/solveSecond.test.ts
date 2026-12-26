import type { AutoMovieCompilerSide } from "@automovie/interface";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { solveSecond } from "./solveSecond";

test("a hinge at its stop can leave inward only on a one-sided solve", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "stop", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: ["begin", "middle", "end"].flatMap((id, second) => [
      momentAt(id, second),
      goalOnValue({ id: id + "Goal", at: atMoment(id), body: "arm", of: "h0", axis: "turn", value: 169, spread: 2 }),
    ]),
  }, (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const rate = (second: number, rated?: AutoMovieCompilerSide): number =>
      acceptStaged(solveSecond(timed, {
        unit: "stop", second, pieces, solved: [], stated: () => true,
        ...(rated === undefined ? {} : { rated }),
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(170), rates: Float64Array.of(-10),
          velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      })).pose.bodies[0]!.rates![0]!;
    near(rate(0), -10, 1e-9, "begin");
    near(rate(1, "right"), -10, 1e-9, "one side");
    near(rate(1), 0, 1e-9, "common rate");
  });
});
