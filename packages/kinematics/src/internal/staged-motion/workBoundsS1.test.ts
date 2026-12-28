import type {
  IAutoMovieNumberTable,
  IAutoMovieRig,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStatementResolving } from "../../services/AutoMovieKinematicsStatementResolving";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { playStated } from "../test/playStated";
import { readStaged } from "../test/readStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { spanOf } from "../test/trial/spanOf";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";

test.each([8, 16])("work bounds S1 skips all %i terminal writes before the first cut", (count) => {
  const { motion } = playStated({
    end: 2, statements: [],
    bodies: Array.from({ length: count }, (_, i) => ({ id: "b" + i, rig: drawRig([-1]) })),
  });
  const curves = motion.curves.slice();
  for (const [i, body] of motion.bodies.entries()) {
    const place = body.placements[0]!.place;
    curves[place] = { ...curves[place]!, times: Float64Array.of(0, 1), terminal: Float64Array.of(i + 1, 0, 0) };
  }
  const plan = prepareStagedMotion({ ...motion, curves }, motion.bodies.map(() => true));
  let checks = 0;
  let writes = 0;
  const terminals = plan.terminals.map((cut) => ({
    ...cut,
    get second() { ++checks; return cut.second; },
    get values() { ++writes; return cut.values; },
  }));
  const sample = (second: number, side: "left" | "right") => {
    const { bodies } = playMoment({ ...plan, terminals }, second, side, false);
    assert.deepEqual([...bodies.values()].map(({ links }) => links.frames[0]),
      motion.bodies.map((_, i) => second === 1 && side === "right" ? i + 1 : 0));
  };
  for (let i = 0; i < count; ++i) sample(i / count, "right");
  sample(1, "left");
  const before = { checks, writes };
  sample(1, "right");
  assert.equal(writes, count);
  assert.deepEqual(before, { checks: 0, writes: 0 });
});

test.each([8, 16])("work bounds S1 copies no remedy for %i sound anchors", (count) => {
  const points = Uint32Array.from({ length: count }, (_, i) => i);
  const rest = Float64Array.from({ length: 3 * count }, (_, i) => i);
  let copies = 0;
  const at = rest.slice();
  Object.defineProperty(at, "subarray", {
    value(start: number, end: number) {
      ++copies;
      return rest.subarray(start, end);
    },
  });
  const rig: IAutoMovieRig = {
    ...drawRig([-1]), materials: [{ id: "stuff" }],
    loose: [{
      type: "cord", id: "chain", material: "stuff", damping: 0.1,
      closed: false, radius: 0.01, density: 0.2, stretch: 900, bend: 1, twist: 1,
      rest, fixed: [{ link: "l0", points, at }],
    }],
  };
  const read = () => AutoMovieKinematicsRigAdmission.admit({ rig });
  const first = acceptStaged(read());
  const cold = copies;
  assert.equal(acceptStaged(read()).digest, first.digest);
  const repeated = copies;
  points[1] = 0;
  points[3] = count;
  const broken = read();
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.map((one) => [one.kind, one.segments.slice(-2)]),
    [["duplicate", ["points", 1]], ["range", ["points", 3]]]);
  const kept = broken.value?.rig.loose?.[0];
  assert.ok(kept?.type === "cord");
  assert.deepEqual(kept.fixed, [{
    link: "l0", points: points.filter((_, i) => i !== 1 && i !== 3),
    at: rest.filter((_, i) => Math.floor(i / 3) !== 1 && Math.floor(i / 3) !== 3),
  }]);
  const repairs = copies - repeated;
  points[1] = 1;
  points[3] = 3;
  const before = copies;
  assert.equal(acceptStaged(read()).digest, first.digest);
  assert.deepEqual([cold, repeated, copies - before], [0, 0, 0]);
  assert.ok(repairs <= count - 2);
});

test.each([8, 16])("work bounds S1 reads %i abscissas once across numerical fields", (count) => {
  const staging = acceptStaged(readStaged(stageSixLegged([
    momentAt("start", 0), momentAt("done", 2),
    { type: "manner", id: "speed", body: "walker", during: spanOf(atMoment("start")),
      values: [{ name: "haste", value: 0.5 }] },
  ])));
  const ask = (value: number | IAutoMovieNumberTable) => {
    const statement: IAutoMovieStagingStatement = {
      type: "addition", id: "follow", during: spanOf(atMoment("start"), atMoment("done")), ramp: value,
      on: [{ type: "coordinate", coordinate: { body: "walker", of: "upper-1", axis: "turn" }, factor: value, delay: value }],
      law: { type: "lag", of: { body: "walker", of: "upper-0", axis: "turn" }, delay: value },
    };
    return AutoMovieKinematicsStatementResolving.resolve({ staging, statement });
  };
  let reads = 0;
  let shift = 0;
  const table: IAutoMovieNumberTable = {
    type: "table", by: "haste",
    rows: Array.from({ length: count }, (_, i) => ({
      get at() { ++reads; return i / count + shift; }, value: i / count,
    })),
  };
  const costs: number[] = [];
  for (const change of [0, 0, 0.5 / count, 0]) {
    shift = change;
    reads = 0;
    const answer = acceptStaged(ask(table));
    assert.deepEqual(answer, acceptStaged(ask(0.5 - shift)));
    // Any omitted abscissa could invalidate the order, even beyond the chosen interval.
    costs.push(reads);
  }
  const fault = ask({ ...table, rows: [{ at: 0, value: 0 }, { at: 0, value: 1 }] });
  assert.ok(!fault.success);
  assert.deepEqual(fault.errors.map((one) => one.segments.slice(-4).join(".")),
    ["ramp.rows.1.at", "factor.rows.1.at", "delay.rows.1.at", "delay.rows.1.at"]);
  assert.deepEqual(costs, [count, count, count, count]);
});
