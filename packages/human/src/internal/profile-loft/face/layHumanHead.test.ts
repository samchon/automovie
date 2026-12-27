import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanHead } from "./IHumanHead";
import { layHumanHead } from "./layHumanHead";

test.each(["smallWoman", "largeMan"] as const)(
  "each cranial lookup builds its own search grid only at first use on %s",
  (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const identity: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params, measures);
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
    const original: IHumanLimbForm.ISwelling = HUMAN_HEAD_FORM.swellings.mastoid!;
    let sections: number = 0;
    const form: IHumanLimbForm = {
      ...HUMAN_HEAD_FORM,
      swellings: {
        ...HUMAN_HEAD_FORM.swellings,
        mastoid: { ...original, get place(): number {
          ++sections;
          return original.place;
        } },
      },
    };
    const neck = layHumanTestNeck(joints, measures, identity);
    const head: IHumanHead = layHumanHead(joints, measures, identity, neck, [], form);
    const control: IHumanHead = layHumanHead(joints, measures, identity, neck, []);
    assert.deepEqual(head.landmarks, control.landmarks);
    const [left, height] = control.landmarks.labraleSuperius;
    const [, up, ahead] = control.tragion;
    function work(read: () => number, expected: number): number {
      const before: number = sections;
      assert.equal(read(), expected);
      return sections - before;
    }
    function front(): number { return head.front(left, height); }
    function side(): number { return head.side(up, ahead); }
    const lip: number = control.front(left, height);
    const ear: number = control.side(up, ahead);
    const first: number[] = [work(front, lip), work(side, ear)];
    const again: number[] = [work(front, lip), work(side, ear)];
    const repeated: number[] = [work(front, lip), work(side, ear)];
    assert.deepEqual(repeated, again);
    // The same Newton search revisits the same trial sections. At most the
    // last section of the preceding lookup can still be current.
    assert.ok(first.every((count, i) => count > again[i]! + 1), JSON.stringify({ first, again }));
  },
);
