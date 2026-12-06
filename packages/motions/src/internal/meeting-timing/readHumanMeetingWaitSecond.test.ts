import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { readHumanMeetingWaitSecond } from "./readHumanMeetingWaitSecond";

/** The partner's placed action: entered at film second 2, its events on its own clock. */
const PARTNER: IAutoMovieMotionHumanPlacedAction = {
  subject: "b",
  name: "stand",
  family: "stand",
  params: {},
  motion: {
    ...preparedMotion.of([]),
    events: [
      { name: "ready", time: 0.1 },
      { name: "contact", time: 0.4 },
    ],
  },
  offset: 2,
  entryTime: 2,
  end: 3,
};

/** An entity whose plan names `instants`; nothing else of it is read. */
function entity(id: string, instants: Readonly<Record<string, number>>): IAutoMovieMotionEntityReader {
  function unread(): never {
    throw new Error("not read by a wait");
  }
  return {
    entity: id,
    root: unread,
    link: unread,
    site: unread,
    segment: unread,
    rate: unread,
    cycle: unread,
    instant: (name: string): number | undefined => instants[name],
    claims: unread,
    restsThrough: unread,
  };
}

async function context(): Promise<IAutoMovieMotionHumanActionContext> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return motionActionContext(body, {}, { offset: 1.5, actions: { b1: PARTNER } });
}

describe("readHumanMeetingWaitSecond", () => {
  test("reads the partner action's event plus the delay on the entering clock", async () => {
    const ctx = await context();
    // 2 + 0.4 + 0.25 - 1.5
    assert.ok(Math.abs(readHumanMeetingWaitSecond(ctx, { partner: "b1", event: "contact", delay: 0.25 }) - 1.15) < 1e-12);
    assert.ok(Math.abs(readHumanMeetingWaitSecond(ctx, { partner: "b1", event: "ready", delay: 0 }) - 0.6) < 1e-12);
  });

  test("waits the seeded reaction to the partner's very event when no delay is given", async () => {
    const ctx = await context();
    for (const event of ["ready", "contact"]) {
      const reaction: number = AutoMovieMotionHumanVariation.reaction(ctx, {
        stimulus: `b1.${event}`,
      }).delay;
      assert.ok(reaction > 0);
      const at: number = readHumanMeetingWaitSecond(ctx, { partner: "b1", event });
      const eventTime: number = event === "ready" ? 0.1 : 0.4;
      assert.ok(Math.abs(at - (2 + eventTime + reaction - 1.5)) < 1e-12, event);
    }
  });

  test("refuses an event the partner action lacks, offering its events", async () => {
    const ctx = await context();
    assert.throws(
      () => readHumanMeetingWaitSecond(ctx, { partner: "b1", event: "release", delay: 0 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "partner" &&
        error.value === "release" &&
        JSON.stringify(error.feasible) ===
          JSON.stringify({ kind: "alternatives", values: ["ready", "contact"] }),
    );
  });

  test("reads an entity plan's instant when no action holds the anchor", async () => {
    const ctx = await context();
    const withEntity: IAutoMovieMotionHumanActionContext = {
      ...ctx,
      entity: (id: string): IAutoMovieMotionEntityReader => entity(id, { open: 3.25 }),
    };
    // 3.25 + 0.5 - 1.5
    assert.ok(Math.abs(readHumanMeetingWaitSecond(withEntity, { partner: "door", event: "open", delay: 0.5 }) - 2.25) < 1e-12);
    assert.throws(
      () => readHumanMeetingWaitSecond(withEntity, { partner: "door", event: "shut", delay: 0.5 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "partner" &&
        error.value === "shut",
    );
  });

  test("rethrows the missing action's own error when the context reads no entities", async () => {
    const ctx = await context();
    const missing: Error = new Error("no placed action door");
    const strict: IAutoMovieMotionHumanActionContext = {
      ...ctx,
      action: (): IAutoMovieMotionHumanPlacedAction => {
        throw missing;
      },
    };
    assert.equal(strict.entity, undefined);
    assert.throws(
      () => readHumanMeetingWaitSecond(strict, { partner: "door", event: "open", delay: 0 }),
      (error: unknown): boolean => error === missing,
    );
  });
});
