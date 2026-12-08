import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import { prepareHumanMeetingShare } from "./prepareHumanMeetingShare";

/** The fist bump's two roles, the acting performer "a" the initiator. */
const ROLES: IAutoMovieMotionHumanMeeting.IShareRole[] = [
  { name: "initiator", subject: "a", side: "right" },
  { name: "responder", subject: "b", side: "right" },
];

/** One call the share made to the performance's meeting. */
interface ICall {
  kind: IAutoMovieMotionMeetingKind;
  role: string;
  window: IAutoMovieMotionMeeting.IWindow | undefined;
}

/**
 * A performer "a" whose performance answers every meeting with a contact at
 * `stroke` film seconds, in a frame at `origin` facing +Z, and records each
 * call.
 */
async function performer(props: { offset?: number; stroke?: number; refuse?: Error }) {
  const body = await humanFixtureBody("m-average");
  const calls: ICall[] = [];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, {
    subject: "a",
    ...(props.offset === undefined ? {} : { offset: props.offset }),
    meeting: (kind, role, _partners, window): IAutoMovieMotionMeeting => {
      calls.push({ kind, role, window });
      if (props.refuse !== undefined) throw props.refuse;
      const stroke: number = props.stroke ?? 2.5;
      return {
        kind: kind.name,
        frame: { origin: { x: 1, y: 0, z: 2 }, yaw: 0 },
        contacts: { initiator: { x: 0, y: 1.2, z: -0.05 }, responder: { x: 0, y: 1.2, z: 0.05 } },
        instants: { ready: stroke, stroke, relax: stroke + 0.1 },
        roles: ROLES.map(({ name, subject }) => ({ name, subject })),
        solid: true,
      };
    },
  });
  return { context, calls };
}

function share(
  context: IAutoMovieMotionHumanActionContext,
  extra: Partial<IAutoMovieMotionHumanMeeting.IShareOrdinary> = {},
): IAutoMovieMotionHumanMeeting.IShared {
  return prepareHumanMeetingShare(context, { kind: "fistBump", roles: ROLES, ...extra });
}

function refusal(axis: string, kind: string = "participant") {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;
}

test("asks the meeting once from a window's start and holds for the window's span", async () => {
  const { context, calls } = await performer({ offset: 0.5 });
  const shared = share(context, { window: { start: 2, end: 2.25 } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]!.role, "initiator");
  // Only the start goes to the meeting; the span becomes the kind's hold.
  assert.deepEqual(calls[0]!.window, { start: 2 });
  assert.ok(calls[0]!.kind.name.endsWith(":0.25"));
  // The contact second is returned on this action's clock.
  assert.equal(shared.time, 2);
});

test("starts at a given second, or leaves the meeting its own timing", async () => {
  const { context, calls } = await performer({});
  share(context, { time: 2, hold: 0.5 });
  share(context);
  assert.deepEqual(calls.map(({ window }) => window), [{ start: 2 }, undefined]);
  assert.ok(calls[0]!.kind.name.endsWith(":0.5"));
  assert.ok(!calls[1]!.kind.name.includes(":0"));
});

test("places each role's frame at its contact in the meeting's frame", async () => {
  const { context } = await performer({});
  const { frames } = share(context);
  // Facing +Z at yaw 0, a local contact is the frame's origin plus itself.
  for (const [name, z] of [["initiator", 1.95], ["responder", 2.05]] as const) {
    const { x, y, z: at } = frames[name]!.position;
    assert.ok(Math.abs(x - 1) <= 1e-12 && Math.abs(y - 1.2) <= 1e-12 && Math.abs(at - z) <= 1e-12, name);
  }
});

test("refuses a contact that falls before this action starts", async () => {
  const { context } = await performer({ offset: 5, stroke: 3 });
  assert.throws(() => share(context), (error: unknown): boolean =>
    refusal("roles")(error) && (error as AutoMovieMotionHumanRefusal).value === 3);
});

test("refuses roles the acting performer is not in, or that repeat", async () => {
  const { context, calls } = await performer({});
  assert.throws(
    () => prepareHumanMeetingShare(context, { kind: "fistBump", roles: ROLES.map((r) => ({ ...r, subject: r.subject + "2" })) }),
    refusal("roles"),
  );
  assert.throws(
    () => prepareHumanMeetingShare(context, { kind: "fistBump", roles: [ROLES[0]!, { ...ROLES[1]!, name: "initiator" }] }),
    refusal("roles[1].name", "parameter"),
  );
  assert.throws(
    () => prepareHumanMeetingShare(context, { kind: "fistBump", roles: [ROLES[0]!, { ...ROLES[1]!, subject: "a" }] }),
    refusal("roles[1].subject"),
  );
  // No refused share reached the performance.
  assert.equal(calls.length, 0);
});

test("blames the role whose performer the performance lacks, naming the role and the performer", async () => {
  // The performance's own refusal of a performer it has none of.
  const { context } = await performer({ refuse: refuseHumanMissing("performer", "b", ["a"]) });
  assert.throws(() => share(context), (error: unknown): boolean =>
    refusal("roles[1].subject")(error) &&
    (error as AutoMovieMotionHumanRefusal).value === "b" &&
    (error as AutoMovieMotionHumanRefusal).message.includes('role "responder" names b') &&
    (error as AutoMovieMotionHumanRefusal).message.includes("the performance has no performer named b"));
});

test("passes a failure that is not a missing performer through unchanged", async () => {
  // Only the performance's typed missing-performer refusal is a role's fault.
  // A thrown record, a crash, a plain error whose text names a subject and a
  // missing performer no role names surface as themselves, never as a roles
  // refusal whose reason prints "[object Object]".
  const record: Error = Object.assign(Object.create(null) as Error, { reason: "unrelated" });
  const crash: TypeError = new TypeError("Cannot read properties of undefined (reading 'x')");
  const text: Error = new Error("no performer b");
  const stranger: Error = refuseHumanMissing("performer", "c", ["a", "b"]);
  for (const thrown of [record, crash, text, stranger]) {
    const { context } = await performer({ refuse: thrown });
    assert.throws(() => share(context), (error: unknown): boolean => error === thrown);
  }
});
