import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { bindToolAxis } from "./bindToolAxis";

const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

test("bindToolAxis selects the matching custodyTool by prop and matches effectors structurally", () => {
  const parts: IHumanAction.Part[] = [
    {
      type: "custodyTool",
      props: { prop: "other", from: "otherHandle", tip: "otherTip" },
    },
    {
      type: "custodyTool",
      props: { prop: "spoon", from: "handle", tip: "bowl", edge: "rim" },
    },
    {
      type: "reachArm",
      props: {
        side: "right",
        stages: [
          {
            type: "goal",
            start: "stirStart",
            goal: {
              effector: { type: "held", prop: "spoon", site: "bowl" },
              target: { type: "world", transform: origin },
            },
          },
          {
            type: "stroke",
            start: "stirStart",
            end: "stirEnd",
            count: 2,
            // Deliberately different property insertion order than first.goal.effector.
            effector: { site: "bowl", prop: "spoon", type: "held" },
            stroke: {
              type: "trace",
              effector: { site: "bowl", type: "held", prop: "spoon" },
              frame: { type: "world", transform: origin },
              path: { type: "circle", radius: 0.05 },
            },
          },
        ],
      },
    },
  ];
  const bound = bindToolAxis(parts);
  const reach = bound[2];
  assert.ok(reach?.type === "reachArm");
  const [first, second] = reach.props.stages;
  assert.ok(first?.type === "goal" && first.goal.effector.type === "held");
  assert.deepEqual(first.goal.effector.axis, { from: "handle", to: "bowl", edge: "rim" });
  assert.ok(second?.type === "stroke" && second.stroke.type === "trace");
  assert.ok(second.stroke.effector?.type === "held");
  assert.deepEqual(second.stroke.effector.axis, { from: "handle", to: "bowl", edge: "rim" });
  assert.ok(second.effector?.type === "held");
  assert.deepEqual(second.effector.axis, { from: "handle", to: "bowl", edge: "rim" });
});
