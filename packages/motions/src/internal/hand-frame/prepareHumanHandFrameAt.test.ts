import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanHandFrameAt } from "./prepareHumanHandFrameAt";

describe("prepareHumanHandFrameAt", () => {
  const prepareView = async (rest?: (IAutoMovieVector3 | undefined)[]) => {
    const stored: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const body: IAutoMovieMotionHumanBody = {
      ...stored,
      rest: rest ?? stored.rest,
      surfaces: {
        ...stored.surfaces,
        regions: {
          ...stored.surfaces.regions,
          indexTipRight: {
            bone: "rightMiddleDistal",
            point: { x: 0.01, y: 0, z: 0 },
            normal: { x: 0, y: 0, z: 1 },
          },
        },
      },
    };
    const log = { bindings: [] as string[], demands: [] as (readonly AutoMovieHumanoidBone[] | undefined)[], samples: [] as number[] };
    const bone = (name: AutoMovieHumanoidBone, x: number): IAutoMovieResolvedBone => ({
      bone: name,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x, y: 0, z: 0 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const view: Pick<IAutoMovieMotionHumanPerformance.IView, "preparePerformer"> = {
      preparePerformer(subject: string): IAutoMovieMotionHumanPerformance.IDisplayedPerformer {
        if (subject !== "reader") throw new Error(`no performer named ${subject}`);
        log.bindings.push(subject);
        return {
          body,
          prepareBones(requested?: readonly AutoMovieHumanoidBone[]): (t: number) => IAutoMovieResolvedBones {
            log.demands.push(requested);
            return (t: number): IAutoMovieResolvedBones => {
              log.samples.push(t);
              const bones: (IAutoMovieResolvedBone | undefined)[] = [];
              bones[AutoMovieEngineBoneIndex.rightHand] = bone("rightHand", 0);
              bones[AutoMovieEngineBoneIndex.rightMiddleDistal] = bone("rightMiddleDistal", 7 + t);
              return bones;
            };
          },
        };
      },
    };
    return { body, log, view };
  };

  test("binds the performer and demands the carrying bones once, then samples each read", async () => {
    const { log, view } = await prepareView();
    const read = prepareHumanHandFrameAt(view, "reader", "right", "indexTip");
    assert.deepEqual(log.bindings, ["reader"]);
    assert.deepEqual(log.demands, [["rightHand", "rightMiddleDistal"]]);
    assert.deepEqual(log.samples, []);
    for (const t of [0.75, 0, 0.75])
      assert.ok(vclose(read(t).point, { x: 7.01 + t, y: 0, z: 0 }, 1e-9));
    assert.deepEqual(log.samples, [0.75, 0, 0.75]);
    assert.equal(log.bindings.length, 1);
    assert.equal(log.demands.length, 1);
  });

  test("refuses missing digit geometry before demanding any bone", async () => {
    const stored: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: (IAutoMovieVector3 | undefined)[] = stored.rest.slice();
    rest[AutoMovieEngineBoneIndex.rightMiddleDistal] = undefined;
    const { log, view } = await prepareView(rest);
    assert.throws(
      () => prepareHumanHandFrameAt(view, "reader", "right", "indexTip"),
      { message: "Cannot prepare right indexTip: missing rightMiddleDistal bone" },
    );
    assert.deepEqual(log.demands, []);
  });

  test("passes the view's refusal of an unknown performer through", async () => {
    const { log, view } = await prepareView();
    assert.throws(
      () => prepareHumanHandFrameAt(view, "absent", "right", "grip"),
      { message: "no performer named absent" },
    );
    assert.deepEqual(log.demands, []);
  });
});
