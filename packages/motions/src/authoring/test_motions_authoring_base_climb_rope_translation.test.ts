import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { prepareHumanRootTrack } from "../internal/prepared-tracks/prepareHumanRootTrack";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ropeFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/ropeFixture";

/**
 * A climber that enters on a translating vertical bar keeps its material support.
 *
 * Scenarios:
 * 1. The rendered hand and feet follow the same material stations in a delayed,
 *    stretched one-hand course and its held tail, including the hand's regrip.
 * 2. An opaque moving bar or a floor entry cannot certify the carried course.
 * 3. A zero rise has no course, and a non-horizontal velocity cannot define an anchor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the moving support and admission boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Places a new climb after a prepared hanging pose and reads actual bones and prop placement from public Performance.
 * @evidence contracts/development/testing.md#independent-expectations Calculates the material sockets from the declared world speed and actual film offset, across held and released intervals.
 */
export async function test_motions_authoring_base_climb_rope_translation(): Promise<void> {
  const { at, body, rope, line, route, placed, continued, grip, tolerance } = await ropeFixture();
  const entry = continued(placed(at, route, ["right"])).entry;
  const rate = { x: 0.09, y: 0, z: -0.04 };
  const motion = AutoMovieMotionHumanBase.ropeTranslation({
    frame: rope.frame,
    velocity: rate,
  });
  const rail: IAutoMovieMotionHumanProp = { ...rope, motion };
  const climb = { route, hands: ["right"] as const };
  const missing = AutoMovieMotionHumanBase.measureClimb(
    motionActionContext(
      body,
      {},
      {
        base: entry.base,
        pose: entry.pose,
        posture: entry.posture,
        supports: entry.supports,
        props: [{ ...rail, motion: (t) => motion(t) }],
      },
    ),
    climb,
  );
  assert.ok(!missing.success);
  assert.equal(missing.axis, "route.line");
  const boarding = AutoMovieMotionHumanBase.measureClimb(
    motionActionContext(body, {}, { props: [rail] }),
    climb,
  );
  assert.ok(!boarding.success);
  assert.equal(boarding.axis, "base");
  const unheld = AutoMovieMotionHumanBase.measureClimb(
    motionActionContext(
      body,
      {},
      {
        base: entry.base,
        pose: entry.pose,
        posture: entry.posture,
        supports: entry.supports.filter(({ part }) => part !== "rightHand"),
        props: [rail],
      },
    ),
    climb,
  );
  assert.ok(!unheld.success);
  assert.equal(unheld.axis, "route.line");
  const stillRise = AutoMovieMotionHumanBase.measureClimb(at, {
    ...climb,
    route: { ...route, rise: 0 },
  });
  assert.ok(!stillRise.success);
  assert.equal(stillRise.axis, "route.rise");
  for (const velocity of [{ ...rate, y: 0.1 }])
    assert.throws(
      () => AutoMovieMotionHumanBase.ropeTranslation({ frame: rope.frame, velocity }),
      AutoMovieMotionHumanRefusal,
    );

  const subject = "climber";
  const lead = 0.4;
  const delay = 0.35;
  const tail = 0.6;
  const root = entry.pose.root;
  assert.ok(root !== null);
  const take = new AutoMovieMotionHumanPerformance({
    seed: "rope-translation",
    performers: [{ subject, body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    props: [rail],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "held-entry", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "hold", length: lead, fixed: true, event: false }],
        });
        const pose = AutoMovieMotionHumanBase.entered({ ...context, entry }, { phases });
        const translation = prepareHumanRootTrack({
          start: 0, end: lead,
          position: [0, lead].map((time) => ({
            type: "velocity", time, velocity: rate,
            value: AutoMovieEngineVector3.addScaled(root.translation, rate, time),
          })),
          rotation: [{ type: "stop", time: 0, value: root.rotation }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: preparedMotion.part({
            tracks: [translation, ...pose.tracks.filter(({ type }) => type !== "root")],
            contacts: pose.contacts, ends: { kind: "hanging" },
          }),
          parts: [],
        });
      },
    }).play({
      name: "change-station", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const sized = AutoMovieMotionHumanBase.measureClimb(context, climb);
        assert.ok(sized.success, sized.success ? undefined : sized.reason);
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "wait", length: delay, fixed: true, event: false },
            { name: "climb", length: 1.3 * sized.duration, fixed: true, event: false },
            { name: "hold", length: tail, fixed: true, event: false },
          ],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanBase.climb(context, { ...climb, phases, start: "climb", end: "hold" }),
          parts: [],
        });
      },
    }).node,
  });
  const [, change] = take.segments(subject);
  assert.ok(change !== undefined);
  const { offset, motion: display } = change;
  assert.ok(nclose(offset, lead, tolerance));
  assert.equal(change.context.entry.base.kind, "hanging");
  const shown = take.bones(subject);
  const bar: (t: number) => IAutoMovieRigidTransform = take.prop(rope.subject);
  const hands = display.contacts.filter(({ part }) => part === "rightHand");
  assert.ok(hands.length > 1);
  const failures: string[] = [];
  let previous: IAutoMovieMotionHumanPreparedContact | undefined;
  for (const contact of hands) {
    const begin = contact.start * display.end;
    const finish = contact.end * display.end;
    const station = socket("rightHand", begin);
    check(
      Math.hypot(station.x - line.x, station.z - line.z) <= tolerance,
      `the hand takes the line at ${begin} s`,
    );
    for (const u of [0.13, 0.38, 0.79]) {
      const time = begin + (finish - begin) * u;
      check(
        vclose(socket("rightHand", time), station, tolerance),
        `the grip holds its material station at ${time} s`,
      );
    }
    if (previous !== undefined) {
      const leaves = previous.end;
      const release = leaves * display.end;
      const t = (release + begin) / 2;
      const hand = socket("rightHand", t);
      check(
        release < begin && Math.hypot(hand.x - line.x, hand.z - line.z) > tolerance,
        `the hand releases and clears the line at ${t} s`,
      );
      for (const foot of ["leftFoot", "rightFoot"] as const) {
        const windows = display.contacts.filter(({ part }) => part === foot);
        // Support may end on the key where the hand closes. It must cover
        // the whole release gap up to that transfer.
        if (!windows.some(({ start, end }) => start <= leaves && contact.start <= end))
          failures.push(`${foot} does not cover release [${leaves}, ${contact.start}) with ${JSON.stringify(windows.map(({ start, end }) => [start, end]))}`);
        check(
          vclose(
            socket(foot, (3 * release + begin) / 4),
            socket(foot, (release + 3 * begin) / 4),
            tolerance,
          ),
          `${foot} holds its material station from ${release} s until ${begin} s`,
        );
      }
    }
    previous = contact;
  }
  const heldAt = display.end - tail / 8;
  const first = socket("rightHand", delay / 2);
  const last = socket("rightHand", heldAt);
  check(
    nclose(last.y - first.y, route.rise, tolerance),
    `the terminal station rises by the authored ${route.rise} m, measured ${last.y - first.y} m`,
  );
  for (const part of ["rightHand", "leftFoot", "rightFoot"] as const)
    check(vclose(socket(part, heldAt), socket(part, display.end - tail / 2), tolerance),
      `${part} follows the bar through the authored tail`);
  assert.deepEqual(failures, []);

  function check(condition: boolean, message: string): void {
    if (!condition) failures.push(message);
  }

  function socket(part: "rightHand" | "leftFoot" | "rightFoot", time: number): IAutoMovieVector3 {
    const film = offset + time;
    const pose = shown(film);
    const point = part === "rightHand" ? grip("right", pose) :
      pose[AutoMovieEngineBoneIndex[part === "leftFoot" ? "leftToes" : "rightToes"]]!.worldPosition;
    const prop = bar(film);
    check(
      vclose(
        prop.position,
        AutoMovieEngineVector3.addScaled(rope.frame.position, rate, film),
        tolerance,
      ),
      `the bar follows its authored translation at film second ${film}`,
    );
    return AutoMovieEngineVector3.subtract(point, prop.position);
  }
}
