import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { narrowPose } from "./narrowPose";
import { numberBodies } from "./numberBodies";

type IProps = AutoMovieKinematicsPoseSolve.IProps;
type ISolids = AutoMovieKinematicsStatementMeasuring.ISolids;

/** One hinge of `bent` is wanted at 20 degrees. The other bodies stand beside it and are named by nothing. */
function ask(...ids: readonly string[]): IProps {
  const { staging, schedule: { seconds } } = timeStaging({
    ...TRIAL_SETTING, id: "beside", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, createRowRig(id, ["low"]), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      goalOnValue({ id: "bends", at: atMoment("middle"), body: "bent", of: "low", axis: "turn", value: 20, spread: 0 }),
    ],
  });
  const body: number = ids.indexOf("bent");
  return narrowPose({
    staging, seconds, second: 1, side: "right",
    part: { statements: Int32Array.of(3), unknowns: [{ body, root: false, coordinates: Int32Array.of(0) }], after: new Int32Array(0) },
    near: poseOf(body), guess: null, costs: Float64Array.of(1), habits: new Int32Array(0), kept: [], ways: [], moved: [],
    solids: null, bases: null, masses: [], reach: null, rates: null, rounds: 1,
  }).props;
}

const poseOf = (body: number): IAutoMovieResolvedPose =>
  ({ bodies: [{ body, root: TRIAL_ORIGIN, values: Float64Array.of(0), velocity: null, rates: null }] });

const unasked = (): never => assert.fail("It has no solids.");

describe("The numbers of the bodies in a question about one pose", (): void => {
  const alone: IProps = ask("bent");

  for (const ids of [["bent", "other"], ["other", "bent"], ["other", "bent", "third"]])
    test(`do not tell that it stands among ${ids.join(", ")}`, (): void => {
      const { props, widen } = numberBodies(ask(...ids), unasked);
      assert.deepEqual(props, numberBodies(alone, unasked).props);
      const solved: AutoMovieKinematicsPoseSolve.ISolved = {
        pose: poseOf(0), answers: [], limits: [], rounds: 1, stopped: "settled", eased: true,
      };
      assert.deepEqual(widen(solved), { ...solved, pose: poseOf(ids.indexOf("bent")) });
    });

  test("both neighbours follow their body and their own elapsed time", (): void => {
    const at = (body: number, value: number): IAutoMovieResolvedPose =>
      ({ bodies: [{ ...poseOf(body).bodies[0]!, values: Float64Array.of(value) }] });
    const reach = (body: number) => ({
      from: at(body, 10), over: 0.25, other: { from: at(body, 25), over: 0.75 }, jointsOnly: true,
    });
    const separate = { ...alone, reach: reach(0) };
    assert.equal(numberBodies(separate, unasked).props, separate);
    const renumbered = numberBodies({ ...ask("other", "bent"), reach: reach(1) }, unasked);
    assert.deepEqual(renumbered.props, separate);
  });

  test("stay where every body is read, and the question is the same object", (): void => {
    assert.equal(numberBodies(alone, unasked).props, alone);
  });

  test("take only the solids of its own bodies, and name the pairs by these links", (): void => {
    const bodiesOf = (count: number): ISolids["bodies"] => ({ links: Array(count) }) as unknown as ISolids["bodies"];
    const pairOf = (a: number, b: number): ISolids["pairs"][number] =>
      ({ pair: { type: "apart", a, b, gap: 0.1 }, statement: null, rank: 200 });
    const own: ISolids["bodies"] = bodiesOf(2);
    const prepared: string[][] = [];
    // Both rigs have two links, so those of `bent` are the links 2 and 3 of all.
    const { props } = numberBodies(
      { ...ask("other", "bent"), solids: { bodies: bodiesOf(4), first: Int32Array.of(-1, 2), pairs: [pairOf(2, 3)], slack: 0.0005 } },
      (rigs) => {
        prepared.push(rigs.map(({ rig }) => rig.id));
        return { bodies: own, first: Int32Array.of(0) };
      },
    );
    assert.deepEqual(prepared, [["bent"]]);
    assert.equal(props.solids!.bodies, own);
    assert.deepEqual([...props.solids!.first], [0]);
    assert.deepEqual(props.solids!.pairs, [pairOf(0, 1)]);
  });
});


test("a foreign body leaves the neighbours, guess and former pose of a hinge unchanged", () => {
  const { staging, schedule: { seconds } } = timeStaging({
    ...TRIAL_SETTING, id: "other", end: atMoment("end"),
    bodies: ["idle", "bent"].map((id) => placeBody(id, createRowRig(id, ["low"]), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      goalOnValue({ id: "bend", at: atMoment("middle"), body: "bent", of: "low", axis: "turn", value: 20, spread: 0 }),
    ],
  });
  const pose = (angle: number) => ({
    bodies: [100, angle].map((value, body) => ({ ...poseOf(body).bodies[0]!, values: Float64Array.of(value) })),
  });
  const question = narrowPose({
    ...ask("bent"), staging, seconds, second: 1,
    part: { statements: Int32Array.of(3), unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }], after: new Int32Array() },
    near: pose(12), guess: pose(17), former: pose(19),
    reach: { from: pose(15), over: 0.25, other: { from: pose(25), over: 0.75 }, jointsOnly: true },
  });
  const { props, widen } = numberBodies(question.props, unasked);
  for (const [request, body] of [[question.props, 1], [props, 0]] as const) {
    const { near, guess, former, reach } = request;
    assert.ok(guess && former && reach?.other);
    assert.deepEqual([reach.over, reach.other.over, reach.jointsOnly], [0.25, 0.75, true]);
    assert.deepEqual([near, guess, former, reach.from, reach.other.from].map(({ bodies }) =>
      bodies.map((one) => [one.body, one.values[0]])), [12, 17, 19, 15, 25].map((value) => [[body, value]]));
  }
  const answer = question.widen(widen({
    pose: props.former!, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true, yields: Int32Array.of(0),
  }));
  assert.deepEqual(answer.pose.bodies.map(({ body, values }) => [body, ...values]), [[1, 19]]);
  assert.deepEqual(answer.yields, Int32Array.of(3));
});
