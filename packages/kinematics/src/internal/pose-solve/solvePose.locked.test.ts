import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { stateBodies } from "../test/stateBodies";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

const HOOVES = [["fore-left", 0.2, 1.3, 1], ["fore-right", -0.2, 1.3, 1], ["hind-left", 0.2, -0.3, -1], ["hind-right", -0.2, -0.3, -1]] as const;

test.each([
  ["at its wish", { x: 0.3, y: 1.45, z: 0 }],
  ["where it stands", { x: 0, y: 1.55, z: 0 }],
] as const)("four hooves that lock the way aside still let the root go down, begun %s", (_, position): void => {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: FOUR_LEGGED_RIG, place: { ...TRIAL_ORIGIN, position },
      // Two bars of 0.5 and 0.6 m span 1.05 m from the carrier to the hoof. The knees of both pairs bend apart.
      values: HOOVES.flatMap(([leg, , , way]) => [{ of: `${leg}-upper`, axis: "swing", value: -19.05 * way }, { of: `${leg}-lower`, axis: "bend", value: 34.83 * way }]),
    }],
    statements: [
      // A hoof looks down on the ground and turns there about X alone, so its leg stays in the upright plane along Z.
      ...HOOVES.map(([leg, x, z]) => wishFrame({
        id: leg, rank: 100, around: offsetFrom(TRIAL_WORLD, { x, y: 0, z }, turnBy("x", 180)), of: onBody("four-legged", `${leg}-hoof`), hold: { x: 0, y: 0, z: 0, turnY: 0, turnZ: 0 },
      })),
      wishFrame({ id: "goes", rank: 1000, of: onBody("four-legged"), hold: { x: 0.3, y: 1.45, z: 0 } }),
    ],
  });
  const { pose, answers, stopped, rounds } = acceptStaged(solvePose(askPose(stated, { rounds: 20 })));
  const { root, values } = pose.bodies[0]!;
  const missed = answers.filter(({ outcome }) => outcome.type !== "met").map(({ statement, part }) => [stated.staging.statements[statement]!.address.path.at(-1), part]);
  const told: string = JSON.stringify({ root, values: [...values], missed, stopped, rounds });
  assert.deepEqual(missed, [["goes", "x"]], told);
  // The hooves stand as wide apart as the hips. Their 1 mm, and 0.1 degrees over the 0.95 m to the hip, leave 3 mm.
  near(root.position.x, 0, 0.003, told);
  near(root.position.y, 1.45, 0.001, told);
  near(root.position.z, 0, 0.001, told);
});
