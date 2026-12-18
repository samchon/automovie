import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareCustodyTransfer } from "./prepareCustodyTransfer";

test("moves a held prop to a socket, the other hand or a partner at one instant", async () => {
  const context = await holding();
  const mounted = requireMotionValue(
    transfer(context, {
      prop: "arrow",
      to: { type: "mount", entity: "bow", site: "nock" },
      time: "loose",
    }),
  );
  assert.deepEqual(mounted.mounts, [
    { prop: "arrow", onto: "bow", point: "nock", start: 0.25 },
  ]);
  assert.deepEqual(spans(mounted.contacts), [["rightHand", 0, 0.25]]);

  const passed = requireMotionValue(
    transfer(context, {
      prop: "arrow",
      to: { type: "hand", side: "left" },
      time: "loose",
    }),
  );
  assert.deepEqual(spans(passed.contacts), [
    ["rightHand", 0, 0.25],
    ["leftHand", 0.25, 1],
  ]);
  assert.deepEqual(
    passed.holds.map(({ side, prop, start }) => ({ side, prop, start })),
    [{ side: "left", prop: "arrow", start: 0.25 }],
  );
  assert.deepEqual(passed.events, [{ name: "taken", time: 1 }]);

  const lost = requireMotionValue(
    transfer(context, {
      prop: "arrow",
      to: { type: "hand", subject: "b", side: "left" },
      time: "loose",
    }),
  );
  assert.deepEqual(spans(lost.contacts), [["rightHand", 0, 0.25]]);
  assert.deepEqual(lost.holds, []);
});

test("refuses a holder that cannot take the prop", async () => {
  const context = await holding();
  const refused = (
    props: IAutoMovieMotionHumanCustody.ITransfer<"loose">,
  ): [string, string] => {
    const { kind, axis } = readMotionFinding(transfer(context, props));
    return [kind, axis];
  };
  assert.deepEqual(
    refused({
      prop: "arrow",
      to: { type: "hand", side: "right" },
      time: "loose",
    }),
    ["affordance", "pass.props.to.side"],
  );
  assert.deepEqual(
    refused({
      prop: "arrow",
      to: { type: "mount", entity: "bow", site: "rest" },
      time: "loose",
    }),
    ["affordance", "pass.props.to.site"],
  );
  assert.deepEqual(
    refused({
      prop: "arrow",
      to: { type: "mount", entity: "arrow", site: "tail" },
      time: "loose",
    }),
    ["parameter", "pass.props.to.entity"],
  );
  assert.deepEqual(
    refused({
      prop: "bow",
      to: { type: "hand", subject: "b", side: "left" },
      time: "loose",
    }),
    ["affordance", "pass.props.prop"],
  );
});

/** A standing performer with an arrow in the right hand and a loose bow. */
async function holding(): Promise<IAutoMovieMotionHumanActionContext> {
  const props: IAutoMovieMotionHumanProp[] = (
    [["arrow", "tail"], ["bow", "nock"]] as const
  ).map(([subject, id]) => ({
    subject,
    frame: {
      position: { x: 0, y: 1, z: 0.5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    affordances: [
      {
        id,
        kind: "socket",
        frame: AutoMovieCoreTransform.identity(),
        extent: null,
      },
    ],
  }));
  return motionActionContext(await humanFixtureBody("m-average"), {}, {
    props,
    holds: { right: "arrow" },
  });
}

/** The operation on a clock of four seconds that names second one. */
function transfer(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.ITransfer<"loose">,
): ReturnType<typeof prepareCustodyTransfer> {
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "hold", length: 1, fixed: true, event: false },
        { name: "loose", length: 3, fixed: true, event: false },
      ],
    }),
  );
  return prepareCustodyTransfer(context, phases, props, "pass");
}

/** Each grip's hand and its share of the act. */
function spans(
  contacts: readonly { part: string; start: number; end: number }[],
): [string, number, number][] {
  return contacts.map(({ part, start, end }) => [part, start, end]);
}
