import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import {
  AutoMovieKinematicsStagingPlaying,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { registerPasses } from "./registerPasses";

const END = 0.125;
const CLOCK = {
  ...TRIAL_SETTING,
  end: atMoment("end"),
  statements: [momentAt("begin", 0), momentAt("end", END)],
};
const block = createBlockRig({
  id: "post", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [],
});
const hanger: IAutoMovieRig = {
  ...block,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01,
    density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.of(0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0),
    fixed: [{ link: "postBody", points: Uint32Array.of(0) }],
  }],
};

function position(x: number, y: number) {
  return { place: { ...TRIAL_ORIGIN, position: { x, y, z: 0 } } };
}

/** Record actual engine executions separately from the calls made by the planner. */
function session<Value>(
  run: (passes: AutoMovieKinematicsStepPlaying.IPasses, executions: string[]) => Value,
): Value {
  const executions: string[] = [];
  const db = createDatabase({
    observe({ type, name }) {
      if (type === "execute") executions.push(name);
    },
  });
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    return read(db, (context) => run(register(context), executions));
  } finally {
    db.close();
  }
}

function play(
  passes: AutoMovieKinematicsStepPlaying.IPasses,
  staging: IAutoMovieStaging,
  before: AutoMovieKinematicsStagingPlaying.IPlayed | null = null,
) {
  const result = AutoMovieKinematicsStagingPlaying.play({
    passes, staging, before, continues: null,
    rig: () => assert.fail("All rigs are inline."),
  });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { report, findings } = AutoMovieKinematicsStagingPlaying.report(passes, result.value);
  return {
    played: result.value,
    answer: { motion: result.value.motion, report, findings, warnings: result.warnings },
  };
}

test("only the selected cord reaches simulation among independent followers", () => {
  for (const count of [2, 4]) {
    const given = Array.from({ length: count }, (_, i) =>
      placeBody(`post${i}`, hanger, position(8 * i, 0), true));
    const stage = (chosen: number): IAutoMovieStaging => ({
      ...CLOCK, id: "hanging",
      bodies: given.map((post, i) => i === chosen ? { ...post, simulates: ["line"] } : post),
    });
    session((passes, executions) => {
      let before: AutoMovieKinematicsStagingPlaying.IPlayed | null = null;
      for (const chosen of [-1, count - 1, 0, -1]) {
        const simulated: number[] = [];
        const followed: number[] = [];
        executions.length = 0;
        const current = play({
          ...passes,
          simulateLoose(unit, props) {
            for (const one of props.bodies)
              for (const part of one.loose) {
                assert.equal(part, 0);
                simulated.push(one.body);
              }
            return passes.simulateLoose(unit, props);
          },
          followLoose(unit, props) {
            for (const one of props.bodies)
              for (const part of one.loose) {
                assert.equal(part, 0);
                followed.push(one.body);
              }
            return passes.followLoose(unit, props);
          },
        }, stage(chosen), before);
        const selected = chosen === -1 ? [] : [chosen];
        assert.deepEqual(simulated, selected);
        assert.equal(executions.filter((name) => name === "stagingCompilation.loose").length, selected.length);
        assert.ok(!followed.includes(chosen));
        const lag = executions.filter((name) => name === "stagingCompilation.lag").length;
        if (before === null) {
          assert.deepEqual(followed.sort((a, b) => a - b), [...given.keys()]);
          assert.equal(lag, count);
        } else {
          // Each lag input occurred in the first revision. Reverting a
          // simulation choice can ask for that record without running it.
          assert.equal(new Set(followed).size, followed.length);
          assert.equal(lag, 0);
        }
        const { motion, report } = current.answer;
        assert.deepEqual(report.simulated ?? [], selected.map((i) => ({
          body: given[i]!.id, part: "line", interval: { start: 0, end: END },
        })));
        assert.equal(motion.bodies.length, count);
        for (const body of motion.bodies) {
          const last = body.loose.at(-1)!;
          assert.equal(last.interval.end, END);
          assert.equal(last.points, 3);
          assert.ok(Math.abs(last.places.at(-2)! + 1.1) <= TRIAL_SETTING.tolerance.distance);
        }
        if (before !== null)
          assert.deepEqual(current.answer, session((fresh) => play(fresh, stage(chosen)).answer));
        before = current.played;
      }
    });
  }
});

test("only overlapping bounds send compiled pairs to a continuous proof", () => {
  // A diagonal neighbour overlaps both coordinate intervals. Its true
  // distance is sqrt(85)/32 - 1/4, safely above the required 2 cm.
  const rig: IAutoMovieRig = {
    ...block,
    links: [{
      ...block.links[0]!,
      solids: [{ id: "ball", kind: "sphere", material: "surface", radius: 0.125, transform: TRIAL_ORIGIN }],
    }],
  };
  for (const count of [4, 8]) {
    const stage = (near: number): IAutoMovieStaging => ({
      ...CLOCK, id: "bounds", clearance: { margin: 0.02 },
      bodies: Array.from({ length: count + 1 }, (_, i) =>
        placeBody(`ball${i}`, rig, i === near ? position(6 / 32, 7 / 32) : position(4 * i, 0), true)),
    });
    session((passes) => {
      let before: AutoMovieKinematicsStagingPlaying.IPlayed | null = null;
      for (const near of [-1, count, 1, -1]) {
        const sent: number[][] = [];
        const shapes: number[] = [];
        const looks: unknown[] = [];
        const identities = new Map<object, number>();
        const numberOf = (value: object | undefined): number => {
          if (!value) return -1;
          if (!identities.has(value)) identities.set(value, identities.size);
          return identities.get(value)!;
        };
        const current = play({
          ...passes,
          measureClearances(unit, props) {
            const { ground } = props;
            assert.ok(ground);
            looks.push({
              unit, step: props.moving.map(({ body }) => body), later: props.later.map(({ body }) => body),
              staging: numberOf(props.staging), schedule: numberOf(props.schedule),
              rules: numberOf(props.prepared.rules), pieces: numberOf(props.pieces),
              last: numberOf(props.last?.pieces), search: numberOf(props.lastSearch?.pieces),
              sent: sent.length, shapes: shapes.length,
            });
            return passes.measureClearances(unit, {
              ...props,
              ground: {
                staging: ground.staging, schedule: ground.schedule, open: ground.open,
                get pairs() {
                  const pairs = ground.pairs;
                  const owners: number[] = [];
                  return {
                    ...pairs,
                    shapes: {
                      shapeOf(one: Parameters<typeof pairs.shapes.shapeOf>[0]) {
                        shapes.push(one.body);
                        owners.push(one.body);
                        return pairs.shapes.shapeOf(one);
                      },
                      proveOver: (bodies: Parameters<typeof pairs.shapes.proveOver>[0]) => {
                        const prove = pairs.shapes.proveOver(bodies);
                        const offset = bodies.links.length - owners.length;
                        return (asked: Parameters<typeof prove>[0]) => {
                          for (const { a, b } of asked.pairs)
                            sent.push([owners[a - offset]!, owners[b - offset]!]);
                          return prove(asked);
                        };
                      },
                    },
                  };
                },
              },
            });
          },
        }, stage(near), before);
        const basis = current.played.reportBasis;
        assert.ok(basis.type === "played");
        assert.equal(basis.measured.length, count * (count + 1) / 2);
        assert.ok(basis.measured.every(({ clearance }) =>
          clearance.answer === "clear" && clearance.least !== null && clearance.least >= 0.02));
        const detail = JSON.stringify({ near, sent, shapes, looks });
        assert.deepEqual(sent, near < 0 ? [] : [[0, near]], detail);
        assert.deepEqual(shapes, near < 0 ? [] : [0, near], detail);
        assert.deepEqual(current.answer, session((fresh) => play(fresh, stage(near)).answer));
        before = current.played;
      }
    });
  }
});
