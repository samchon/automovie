import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../index";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { testAffordance } from "../../test/motions/testAffordance";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { template } from "./template";

/**
 * Place a floor-to-landing ladder route as the `climbLadder` action.
 *
 * Scenarios:
 *
 * 1. A two-rung ascent to a loft plays the access's own clock as one fixed
 *    phase: a 0.3 s floor settle, twelve 0.65 s moves, two 0.4 s hand
 *    releases and a 0.3 s landing settle. It keeps the access's stance cues
 *    and adds no phase cue, names the `climbLadder` family, leaves the
 *    `landing` cue undecisive, declares no yields, ends standing on the loft
 *    and carries the ladder it read.
 * 2. A zero rung count refuses on `rungs` before the landing is read.
 * 3. A ladder without its left rail refuses the landing on `landing.point`
 *    with no playable value and no further finding.
 */
describe("climb ladder landing", () => {
  test("A floor-to-landing route keeps the access's clock and cues under the climbLadder family", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ladder: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "ladder",
      requireArchetypeFixture(AutoMovieArchetypeLadder.create({
        kind: "fixed",
        rungs: 5,
        spacing: 0.3,
        width: 0.41,
        rungDiameter: 0.03,
      })),
      { at: { x: 0, y: 0, z: 0.35 }, yaw: 180, fixed: true },
    );
    const loft: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "loft",
      {
        affordances: [
          testAffordance("edge", "surface", { x: 0, y: 0, z: 0 }, undefined, {
            width: 0.8,
            depth: 0.8,
          }),
        ],
      },
      { at: { x: 0, y: 0.9, z: 0.8 }, yaw: 0, fixed: true },
    );
    const params: IAutoMovieMotionHumanClimbLadder.IParams = {
      ladder: ladder.subject,
      rungs: 2,
      landing: { prop: loft.subject, point: "edge" },
    };
    const context = motionActionContext(body, params, { props: [ladder, loft] });
    const plan: IAutoMovieMotionHumanClimbLadder.IPrepared = requireMotionValue(template(context));

    // Both hands take their first rungs, each rung takes a hand then a foot
    // per side, and both feet step onto the landing: twelve moves of a beat.
    const moves: readonly string[] = [
      "leftGrip", "rightGrip",
      "leftHand1", "leftFoot1", "rightHand1", "rightFoot1",
      "leftHand2", "leftFoot2", "rightHand2", "rightFoot2",
      "leftLanding", "rightLanding",
    ];
    const settle: number = 0.3;
    const beat: number = 0.65;
    const release: number = 0.4;
    const landed: number = settle + moves.length * beat;
    const cues: readonly (readonly [string, number])[] = [
      ["floor", settle],
      ...moves.map((name: string, i: number): readonly [string, number] => [name, settle + (i + 1) * beat]),
      ["leftRelease", landed + release],
      ["rightRelease", landed + 2 * release],
      ["landing", landed + 2 * release + settle],
    ];
    const epsilon: number = 1e-9;
    // The support planner's own lift and bear arrivals interleave these
    // stance cues; the placed `climb` phase adds none.
    const names: ReadonlySet<string> = new Set(cues.map(([name]) => name));
    const staged: readonly IAutoMovieMotionEvent[] = plan.events.filter(({ name }) => names.has(name));
    assert.deepEqual(staged.map(({ name }: IAutoMovieMotionEvent): string => name), cues.map(([name]) => name));
    for (const [i, [name, time]] of cues.entries())
      assert.ok(nclose(staged[i]!.time, time, epsilon), `${name} at ${time} s`);
    assert.equal(plan.events.at(-1)?.name, "landing");
    assert.ok(!plan.events.some(({ name }) => name === "climb"), "the placed phase adds no cue");
    assert.ok(nclose(plan.end, cues.at(-1)![1], epsilon));

    // The action names its family; the landing cue stays an event for the
    // chain, and the law's descriptor decides the yielded channels.
    assert.equal(plan.family, "climbLadder");
    assert.equal(plan.decisive, undefined);
    assert.equal(plan.yields, undefined);
    assert.equal(plan.ends?.kind, "standing");
    for (const side of ["left", "right"] as const)
      assert.ok(plan.contacts.some(
        ({ part, support, end }) =>
          part === `${side}Foot` && support.kind === "prop" &&
          support.subject === loft.subject && support.point === `edge:${side}` && end === 1,
      ), `${side} foot holds the landing at the end`);
    assert.equal(plan.ladder.count, 5);
    assert.ok(nclose(plan.ladder.spacing, 0.3, epsilon));

    const zero: IAutoMovieMotionError = readMotionFinding(template({ ...context, params: { ...params, rungs: 0 } }));
    assert.deepEqual([zero.kind, zero.axis], ["parameter", "rungs"]);

    const oneRail: IAutoMovieMotionHumanProp = {
      ...ladder,
      affordances: (ladder.affordances ?? []).filter(({ id }) => id !== "leftRail"),
    };
    const refused: ReturnType<typeof template> = template(
      motionActionContext(body, params, { props: [oneRail, loft] }),
    );
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(
      refused.errors.map(({ kind, axis }: IAutoMovieMotionError): readonly [string, string] => [kind, axis]),
      [["affordance", "landing.point"]],
    );
    assert.match(refused.errors[0]!.reason, /two fixed side rails/);
  });
});
