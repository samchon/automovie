import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPhases } from "@automovie/interface";

import { bearingCompress } from "./bearingCompress";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const BY = { type: "link", entity: "b", link: "rightHand" } as const;

async function scene() {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const context = motionActionContext(body, {}, {
    partners: [{ subject: "b", body, plan: { end: 2, events: [], contacts: [], posture: () => posture } }],
  });
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.5,
    hold: 0.5,
    release: 0.5,
  });
  const most: number =
    AutoMovieMotionHumanDefaults.number(context, { key: "compress.limit" }).value * body.measure.chestDepth;
  return { body, context, phases, most };
}

function refusal(kind: string, axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;
}

test("refuses a depth outside the open band (0, limit x chest depth]", async () => {
  const { context, phases, most } = await scene();
  const props = (depth: number) => ({ phases, site: { type: "site", site: "sternum" } as const, by: BY, start: "contact" as const, end: "release" as const, depth });
  assert.throws(() => bearingCompress(context, props(0)), refusal("parameter", "depth"));
  assert.throws(() => bearingCompress(context, props(-0.01)), refusal("parameter", "depth"));
  assert.throws(() => bearingCompress(context, props(most * 1.01)), refusal("reach", "depth"));
  assert.doesNotThrow(() => bearingCompress(context, props(most)));
});

test("refuses a pressing contact that no placed performer holds", async () => {
  const { context, phases, most } = await scene();
  assert.throws(
    () =>
      bearingCompress(context, {
        phases,
        site: { type: "site", site: "sternum" },
        by: { type: "link", entity: "c", link: "rightHand" },
        start: "contact",
        end: "release",
        depth: most / 2,
      }),
    refusal("participant", "by"),
  );
});

test("yields the own chest site inward along its surface normal", async () => {
  const { body, context, phases, most } = await scene();
  const part = bearingCompress(context, {
    phases,
    site: { type: "site", site: "sternum" },
    by: BY,
    start: "contact",
    end: "release",
    depth: most / 2,
  });
  const sternum = body.surfaces.regions.sternum;
  assert.equal(part.tracks.length, 1);
  const track = part.tracks[0]!;
  assert.equal(track.type, "compression");
  if (track.type !== "compression") return;
  assert.equal(track.bone, sternum.bone);
  assert.deepEqual(track.point, sternum.point);
  assert.deepEqual(track.inward, AutoMovieEngineVector3.scale(sternum.normal, -1));
  assert.deepEqual(part.inputs, [{ name: track.input, target: BY }]);
});
