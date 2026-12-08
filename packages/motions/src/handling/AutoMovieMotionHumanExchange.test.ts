import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDominance,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanPerformance,
} from "../index";

import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { testAffordance } from "../internal/test/motions/testAffordance";

/*
 * The pump frequency of a greeting handshake, hertz (Tagne et al. 2016),
 * written here rather than read from the law.
 */
const PUMP_HERTZ: number = 2.43;

/*
 * The least both-hands hold of a hand-over, seconds: the defaults key
 * `handover.overlap` (Chan et al. 2012), written here rather than read.
 */
const OVERLAP: number = 0.1;

/** Seconds two events of one plan may differ by and still be one instant. */
const SAME: number = 1e-9;

function bottle(): IAutoMovieMotionHumanProp {
  return {
    subject: "bottle",
    frame: {
      position: { x: -0.18, y: 0.9, z: 0.3 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "glass",
        material: "glass",
        transform: {
          position: { x: 0, y: 0.095, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "capsule",
        radius: 0.035,
        halfLength: 0.06,
      },
    ],
    affordances: [
      testAffordance("low", "handle", { x: 0, y: 0.06, z: 0 }),
      testAffordance("high", "handle", { x: 0, y: 0.15, z: 0 }),
    ],
  };
}

function segment(
  performance: IAutoMovieMotionHumanPerformance.IView,
  subject: string,
  name: string,
): IAutoMovieMotionHumanSegment {
  const found: IAutoMovieMotionHumanSegment | undefined = performance
    .segments(subject)
    .find((s: IAutoMovieMotionHumanSegment): boolean => s.name === name);
  assert.ok(found, `${subject} plays ${name}`);
  return found;
}

function event(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const found = segment.motion.events.find((e) => e.name === name);
  assert.ok(found, `${segment.context.subject} publishes ${name}`);
  return found.time;
}

function shake(
  body: IAutoMovieMotionHumanBody,
  params: Partial<AutoMovieMotionHumanExchange.IHandshakeParams>,
  dominance?: Partial<IAutoMovieMotionHumanDominance>,
): IAutoMovieMotionHumanPerformance.IView {
  return new AutoMovieMotionHumanPerformance({
    seed: "exchange-shake",
    performers: (["a", "b"] as const).map((subject, i) => ({
      subject,
      body,
      at: { x: 0, y: 0, z: 0.85 * i },
      yaw: 180 * i,
      proficiency: { type: "level" as const, level: "trained" as const },
      ...(dominance === undefined ? {} : { dominance }),
    })),
    composition: AutoMovieMotionHumanChain.together(
      (["a", "b"] as const).map((subject) => ({
        chain: AutoMovieMotionHumanChain.subject(subject).play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        }),
        playing: {
          name: "handshake" as const,
          template: AutoMovieMotionHumanExchange.handshake,
          params: { partner: subject === "a" ? "b" : "a", ...params },
        },
      })),
    ).node,
  });
}

describe("AutoMovieMotionHumanExchange", () => {
  test("a transfer opens the giver's hand after the receiver's grip has held, and the receiver takes the prop", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const performance: IAutoMovieMotionHumanPerformance.IView =
      new AutoMovieMotionHumanPerformance({
        seed: "exchange-transfer",
        performers: (["a", "b"] as const).map((subject, i) => ({
          subject,
          body,
          at: { x: 0, y: 0, z: 0.85 * i },
          yaw: 180 * i,
          proficiency: { type: "level" as const, level: "trained" as const },
        })),
        props: [bottle()],
        composition: AutoMovieMotionHumanChain.together([
          {
            chain: AutoMovieMotionHumanChain.subject("b").play({
              name: "stand",
              template: AutoMovieMotionHumanEveryday.stand,
              params: { hold: 0.3 },
            }),
            playing: {
              name: "receive",
              template: AutoMovieMotionHumanExchange.receive,
              params: { prop: "bottle", partner: "a", handle: "high" },
            },
          },
          {
            chain: AutoMovieMotionHumanChain.subject("a")
              .play({
                name: "stand",
                template: AutoMovieMotionHumanEveryday.stand,
                params: { hold: 0.3 },
              })
              .play({
                name: "pickUp",
                template: AutoMovieMotionHumanHandling.pickUp,
                params: { prop: "bottle", handle: "low", hand: "right" },
              }),
            playing: {
              name: "handOver",
              template: AutoMovieMotionHumanExchange.handOver,
              params: { prop: "bottle", to: "b", handle: "high" },
            },
          },
        ] as const).node,
      });
    const giving: IAutoMovieMotionHumanSegment = segment(performance, "a", "handOver");
    const taking: IAutoMovieMotionHumanSegment = segment(performance, "b", "receive");
    const release: number = giving.offset + event(giving, "release");
    const offerEnd: number = giving.offset + event(giving, "offerEnd");
    const offered: number = giving.offset + event(giving, "offered");
    const closed: number = taking.offset + event(taking, "gripClosed");
    const taken: number = taking.offset + event(taking, "taken");
    assert.ok(
      Math.abs(release - offerEnd) <= SAME,
      `release ${release} is offerEnd ${offerEnd}`,
    );
    assert.ok(
      Math.abs(closed - offered) <= SAME,
      `the receiver closes at the shared contact: ${closed} against ${offered}`,
    );
    assert.ok(
      release - closed >= OVERLAP - SAME,
      `both hands hold for the overlap: ${release - closed} s`,
    );
    assert.ok(taken > release, `taken ${taken} after release ${release}`);
  });

  test("a shake clasps at ready, pumps its cycles at the studied rate and releases at relax", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const count of [1, 3]) {
      const performance: IAutoMovieMotionHumanPerformance.IView = shake(body, {
        count,
      });
      for (const subject of ["a", "b"]) {
        const part: IAutoMovieMotionHumanSegment = segment(
          performance,
          subject,
          "handshake",
        );
        const ready: number = event(part, "ready");
        for (const name of ["clasp", "gripClosed"])
          assert.ok(
            Math.abs(event(part, name) - ready) <= SAME,
            `${subject} ${name} at ready`,
          );
        assert.ok(
          Math.abs(event(part, "shakeEnd") - ready - count / PUMP_HERTZ) <= 1e-6,
          `${subject} pumps ${count} cycles at ${PUMP_HERTZ} Hz`,
        );
        assert.ok(
          Math.abs(event(part, "release") - event(part, "relax")) <= SAME,
          `${subject} releases at relax`,
        );
        assert.ok(event(part, "relax") >= event(part, "shakeEnd"));
      }
      const a: IAutoMovieMotionHumanSegment = segment(performance, "a", "handshake");
      const b: IAutoMovieMotionHumanSegment = segment(performance, "b", "handshake");
      assert.ok(
        Math.abs(a.offset + event(a, "ready") - b.offset - event(b, "ready")) <= 1e-6,
        "both partners clasp at one film second",
      );
    }
  });

  test("a pump count that is not a whole number of at least one is refused beside an admitted one", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const count of [0, 1.5])
      assert.throws(
        () => shake(body, { count }),
        /count/,
        `count ${count} is refused`,
      );
    assert.doesNotThrow(() => shake(body, { count: 1 }));
  });

  test("an unnamed hand is the performer's dominant hand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const hand of ["left", "right"] as const) {
      const performance: IAutoMovieMotionHumanPerformance.IView = shake(
        body,
        {},
        { hand },
      );
      const other: string = hand === "left" ? "right" : "left";
      const digits = (side: string): boolean =>
        segment(performance, "a", "handshake").motion.tracks.some(
          (track) => track.type === "joint" && track.bone.startsWith(`${side}Index`),
        );
      assert.ok(digits(hand), `a ${hand}-handed shake closes the ${hand} hand`);
      assert.ok(!digits(other), `a ${hand}-handed shake leaves the ${other} hand`);
    }
  });
});
