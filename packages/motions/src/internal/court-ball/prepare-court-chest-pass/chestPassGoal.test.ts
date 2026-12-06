import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { CHEST_PASS_FRAME } from "./CHEST_PASS_FRAME";
import { CHEST_PASS_KEYS } from "./CHEST_PASS_KEYS";
import { CHEST_PASS_PALMS } from "./CHEST_PASS_PALMS";
import type { IChestPassGrip } from "./IChestPassGrip";
import { chestPassGoal } from "./chestPassGoal";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const KEYS: readonly (keyof typeof CHEST_PASS_KEYS)[] = [
  "ready",
  "stroke",
  "strokeEnd",
];

/**
 * A shared grip that records each palm it turns and returns its antipode, the
 * same rotation with distinguishable components.
 */
function grip(side: AutoMovieHumanSide): IChestPassGrip & {
  palms: IAutoMovieQuaternion[];
} {
  const palms: IAutoMovieQuaternion[] = [];
  return {
    prop: "ball",
    side,
    palms,
    rotation: (palm: IAutoMovieQuaternion): IAutoMovieQuaternion => {
      palms.push(palm);
      return { x: -palm.x, y: -palm.y, z: -palm.z, w: -palm.w };
    },
  };
}

function transform(goal: IAutoMovieMotionHumanEffectorGoal): IAutoMovieRigidTransform {
  assert.equal(goal.target.type, "offset");
  if (goal.target.type !== "offset") throw new Error("not an offset target");
  assert.equal(goal.target.of, CHEST_PASS_FRAME);
  return goal.target.transform;
}

async function context(): Promise<IAutoMovieMotionHumanActionContext> {
  return motionActionContext(await BODY, {});
}

describe("chestPassGoal", () => {
  test("aims a free palm side-on through release and turns it in the follow", async () => {
    const c: IAutoMovieMotionHumanActionContext = await context();
    for (const side of SIDES)
      for (const key of KEYS) {
        const goal: IAutoMovieMotionHumanEffectorGoal = chestPassGoal(c, side, 0.12, key);
        assert.deepEqual(goal.effector, { type: "hand", side });
        assert.equal(goal.track, "live");
        assert.deepEqual(
          transform(goal).rotation,
          CHEST_PASS_PALMS[side][key === "strokeEnd" ? "follow" : "push"],
        );
      }
  });

  test("turns the grip side's palm through the shared grip attitude", async () => {
    const c: IAutoMovieMotionHumanActionContext = await context();
    for (const side of SIDES)
      for (const key of KEYS) {
        // The trailing hand reads the lead hand's palm row.
        const lead: AutoMovieHumanSide = side === "left" ? "right" : "left";
        const shared: ReturnType<typeof grip> = grip(lead);
        const goal: IAutoMovieMotionHumanEffectorGoal = chestPassGoal(
          c,
          side,
          0.12,
          key,
          shared,
        );
        const palm: IAutoMovieQuaternion =
          CHEST_PASS_PALMS[lead][key === "strokeEnd" ? "follow" : "push"];
        assert.deepEqual(goal.effector, { type: "held", prop: "ball", site: "grip" });
        assert.deepEqual(shared.palms, [palm]);
        assert.deepEqual(transform(goal).rotation, {
          x: -palm.x,
          y: -palm.y,
          z: -palm.z,
          w: -palm.w,
        });
      }
  });

  test("places a gripped ball's centre on the key whatever its radius", async () => {
    const c: IAutoMovieMotionHumanActionContext = await context();
    for (const side of SIDES)
      for (const key of ["ready", "stroke"] as const) {
        // These keys spread nothing, so the centre is a palm at no radius.
        const free: IAutoMovieMotionHumanEffectorGoal = chestPassGoal(c, side, 0, key);
        for (const radius of [0.1, 0.12, 0.3])
          assert.deepEqual(
            transform(chestPassGoal(c, side, radius, key, grip(side))).position,
            transform(free).position,
          );
      }
  });
});
