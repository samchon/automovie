import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { leadTargets } from "./leadTargets";

test("targets that are posed on one movement read its solids once", (): void => {
  const bar: IAutoMovieRig = createReachRig("bar", ["x"], 1, 0);
  const rig: IAutoMovieRig = {
    ...bar,
    links: [bar.links[0]!, {
      ...bar.links[1]!,
      solids: [{ kind: "sphere", id: "pad", material: "steel", radius: 0.05, transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } }],
    }],
  };
  // The bar of 1 m hangs lower by the sine of its angle.
  const lows: readonly number[] = [0.2, 0.5, 0.3];
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "nods", end: atMoment("end"),
    bodies: [
      placeBody("bar", rig, {}, true),
      placeBody("stop", createBlockRig({ id: "stop", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }),
        { place: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 1 } } }, true),
    ],
    statements: [
      momentAt("begin", 0), ...lows.map((_, index) => momentAt(`low${index}`, index + 1)), momentAt("end", 4),
      { type: "meeting", id: "touch", during: spanOf(atMoment("begin")), law: { type: "solid", depth: 0 }, a: { bodies: ["bar"] }, b: { bodies: ["stop"] } },
      ...lows.map((low, index): IAutoMovieStagingGoal => ({
        type: "goal", id: `nod${index}`, when: { type: "moment", at: atMoment(`low${index}`) },
        aim: {
          type: "measure", within: { least: low, most: low },
          measure: { type: "distance", from: TRIAL_WORLD, to: onBody("bar", "tip"), along: { x: 0, y: -1, z: 0 } },
        },
      })),
    ],
  });
  const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 0));
  const first: IMovement = acceptStaged(firstWay(
    timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step,
  ));
  let readers: number = 0;
  const { targets } = leadTargets({
    ...timed, passes: { ...timed.passes, readClearances: (props) => { ++readers; return timed.passes.readClearances(props); } },
  }, first, step);
  assert.equal(targets.length, lows.length);
  for (const [index, { knot }] of targets.entries())
    near(AutoMovieGeometryMath.sin(knot.pose.bodies[0]!.values[0]! * Math.PI / 180), lows[index]!, TRIAL_SETTING.tolerance.distance, `at ${knot.second} s`);
  assert.equal(readers, 1);
});
