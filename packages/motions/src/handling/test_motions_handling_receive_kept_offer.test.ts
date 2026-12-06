import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin the events and custody of both roles when the giver keeps the prop.
 *
 * Scenarios:
 *
 * 1. Withdrawal ends the offer at film 3 s. The receiving hand stops short
 *    at that second and returns without gripping.
 * 2. Decline holds the offer to film 3.5 s. The receiver adds no action event
 *    or grip. Both outcomes leave the mug held on the giver's right.
 * 3. The cuts from the offer's end keep the grip for both stand and walk.
 * 4. A named grip absent from the mug is refused on `handle`.
 */
export async function test_motions_handling_receive_kept_offer(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
    entry.entry.pose,
  )[
    AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const contact: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.32,
    z: shoulder.z + 0.27,
  };
  const met: IAutoMovieMotionMeeting = {
    kind: "handover",
    frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
    roles: [
      { name: "giver", subject: "a" },
      { name: "receiver", subject: "b" },
    ],
    contacts: { giver: contact, receiver: contact },
    normals: { giver: { x: 0, y: -1, z: 0 }, receiver: { x: 0, y: 1, z: 0 } },
    instants: { ready: 3, stroke: 3, relax: 3.5 },
    solid: true,
  };
  const mug: ReturnType<typeof AutoMovieMotionHumanObject.prop> =
    AutoMovieMotionHumanObject.prop(
      "mug",
      AutoMovieArchetypeDrinkware.create({ id: "mug", kind: "mug" }),
      { at: contact, yaw: 0 },
    );
  const site = { prop: "mug", handle: "handle" };
  const outcomes: readonly AutoMovieMotionHumanExchange.RetainedOutcome[] = [
    "withdraw",
    "decline",
  ];
  for (const outcome of outcomes) {
    const from: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandOverParams> =
      motionActionContext(
        body,
        { ...site, to: "b", outcome },
        {
          offset: 2,
          subject: "a",
          holds: { right: "mug" },
          props: [mug],
          meeting: () => met,
        },
      );
    const to: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IReceiveParams> =
      motionActionContext(
        body,
        { ...site, partner: "a", outcome },
        {
          offset: 2,
          subject: "b",
          props: [mug],
          meeting: () => met,
        },
      );
    const giver: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.handOver(
      from,
    );
    const receiver: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.receive(
      to,
    );
    const withdrawing: boolean = outcome === "withdraw";
    TestValidator.equals(
      `${outcome} giver events`,
      giver.events.map(({ name }) => name),
      ["offered", "offerEnd"],
    );
    TestValidator.equals(
      `${outcome} receiver events`,
      receiver.events.map(({ name }) => name),
      withdrawing ? ["stopped"] : [],
    );
    TestValidator.predicate(
      `${outcome} uses the shared clock`,
      nclose(giver.events[0]!.time, 1, SECONDS_ERROR) &&
        nclose(giver.events[1]!.time, withdrawing ? 1 : 1.5, SECONDS_ERROR) &&
        nclose(giver.end, withdrawing ? 2 : 2.5, SECONDS_ERROR) &&
        nclose(receiver.end, giver.end, SECONDS_ERROR) &&
        (!withdrawing || nclose(receiver.events[0]!.time, 1, SECONDS_ERROR)),
    );
    TestValidator.predicate(
      `${outcome} keeps the giver's grip through the return`,
      giver.decisive === "offered" &&
        giver.holds.some(({ prop, side }) => prop === "mug" && side === "right") &&
        giver.contacts.some(({ kind, part, start, end, support }) =>
          kind === "grip" &&
          part === "rightHand" &&
          support.kind === "prop" &&
          support.subject === "mug" &&
          nclose(start, 0, SECONDS_ERROR) &&
          nclose(end, 1, SECONDS_ERROR),
        ) &&
        receiver.holds.length === 0 &&
        receiver.contacts.every(({ kind }) => kind !== "grip"),
    );
    for (const cut of [giver.interrupts.stand, giver.interrupts.walk])
      TestValidator.predicate(
        `${outcome} cut preserves custody from offerEnd`,
        cut?.[0]?.window.start === "offerEnd" && cut[0].keep?.includes("grip") === true,
      );
    if (withdrawing)
      TestValidator.predicate(
        "withdrawal reports its short reach",
        receiver.defaults.some(({ key }) => key === "place.setback"),
      );
    const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanExchange.handOver({
          ...from,
          params: { ...from.params, handle: "missing" },
        }),
    );
    TestValidator.predicate(
      "a missing grip is refused on handle",
      missing?.kind === "affordance" && missing.axis === "handle",
    );
  }
}

const SECONDS_ERROR: number = 1e-9;
