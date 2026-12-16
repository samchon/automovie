import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlacedHumanPerformerReader } from "../../human-performance-reading/IPlacedHumanPerformerReader";
import type { preparePlacedHumanBoneDemand } from "../../human-performance-reading/preparePlacedHumanBoneDemand";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import type { IHumanReadJournal } from "./IHumanReadJournal";
import { prepareHumanReadJournal } from "./prepareHumanReadJournal";

test("settlement prepares each partner bone demand once and replays every live read in order", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const prepared: (readonly AutoMovieHumanoidBone[] | undefined)[] = [];
  const times: number[] = [];
  const plans: Set<ReturnType<typeof preparePlacedHumanBoneDemand>> = new Set();
  const partner: IPlacedHumanPerformerReader = {
    body,
    root: (): never => assert.fail(),
    prepareBones(requested, demand): (t: number) => IAutoMovieResolvedBones {
      if (demand !== undefined) plans.add(demand);
      prepared.push(requested === undefined ? undefined : [...requested]);
      return (t: number): IAutoMovieResolvedBones => {
        times.push(t);
        return [];
      };
    },
  };
  const journal: IHumanReadJournal = prepareHumanReadJournal({}, () => partner, (): never => assert.fail());
  const reader: IAutoMovieMotionHumanPerformerReader = journal.performer("b", partner);
  const request: AutoMovieHumanoidBone[] = ["leftUpperArm"];
  const arm: (t: number) => IAutoMovieResolvedBones = reader.prepareBones(request);
  arm(1);
  request[0] = "rightUpperArm";
  reader.prepareBones(request)(0);
  reader.prepareBones(["leftUpperArm"])(1);
  reader.prepareBones([])(2);
  reader.prepareBones()(3);
  assert.deepEqual(times, [1, 0, 1, 2, 3]);
  assert.equal(plans.size, 4);
  prepared.length = times.length = 0;
  const check: (() => boolean) | undefined = journal.recheck();
  assert.ok(check?.());
  assert.deepEqual(times, [1, 0, 1, 2, 3]);
  assert.deepEqual(prepared, [["leftUpperArm"], ["rightUpperArm"], [], undefined]);
  assert.equal(plans.size, 4);
});
