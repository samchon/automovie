import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingAdditionWave,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { readStaged } from "../test/readStaged";
import { addLaws } from "./addLaws";
import { tolerateFactors } from "./tolerateFactors";

const constantCurve = (
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
  end: number,
): IAutoMovieStagedCurve => ({
  kind,
  width: values.length as IAutoMovieStagedCurve["width"],
  times: Float64Array.of(0, end),
  coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
});

const sliderRig: IAutoMovieRig = {
  type: "rig",
  id: "slider",
  links: [
    { id: "base", mass: null, solids: [] },
    { id: "head", mass: null, solids: [] },
    { id: "tip", mass: null, solids: [] },
  ],
  joints: [
    {
      id: "j0",
      parent: "base",
      child: "head",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: {
        type: "axes",
        axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -10, most: 10 }, rest: 0 }],
      },
    },
    {
      id: "j1",
      parent: "head",
      child: "tip",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      motion: {
        type: "axes",
        axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -10, most: 10 }, rest: 0 }],
      },
    },
  ],
};

describe("tolerateFactors closed-form bound", (): void => {
  const start = { type: "instant", id: "start" } as const;
  const end = { type: "instant", id: "end" } as const;
  const target = { type: "coordinate", coordinate: { body: "bot", of: "j0", axis: "slide" }, factor: 1 } as const;
  const common = {
    type: "addition", id: "added", during: { type: "interval", from: start, to: end }, ramp: 0,
    follows: {
      measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
      factors: [{ at: 0, factor: 0 }, { at: 1, factor: 1 }],
    },
  } as const;
  const prepare = (laws: readonly IAutoMovieStagingAddition[]) => {
    const tolerance = { distance: 1e-3, angle: 0.1, time: 1e-3 };
    const staging = acceptStaged(readStaged({
      type: "staging", id: "bound", tolerance,
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end,
      bodies: ["bot", "other"].map((id) => ({
        id, rig: sliderRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      })),
      statements: [
        { ...start, at: { type: "second", second: 0 } },
        { type: "instant", id: "onset", at: { type: "second", second: 1 } },
        { ...end, at: { type: "second", second: 2 } }, ...laws,
      ],
    }));
    const seconds = Float64Array.from(staging.moments, (m, i) => i === 0 ? 0 : m.second ?? 2);
    const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const pieces: IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
      body, interval: { start: 0, end: 2 }, holder: -1,
      place: constantCurve("place", [0, 0, 0], 2),
      attitude: constantCurve("attitude", [0, 0, 0, 1], 2),
      coordinates: [constantCurve("scalar", [0], 2), null], still: Float64Array.of(0, 0),
    }));
    pieces[0]!.place!.coefficients[1] = 10;
    pieces[0]!.coordinates[0]!.coefficients[1] = 1;
    const additions = Int32Array.from(laws, ({ id }) => staging.statements.findIndex(({ statement }) => statement.id === id));
    return { staging, schedule, pieces, additions, tolerance };
  };

  test("budgets the sum of repeated uses on one coordinate", (): void => {
    const props = prepare([{ ...common, on: [target, target], law: { type: "keys", curve: { keys: [{ at: start, value: 1 }] } } }]);
    const [limit] = tolerateFactors(props);
    const laid = acceptStaged(addLaws({ ...props, follows: [{ addition: limit!.addition, values: constantCurve("scalar", [1], 2) }] }));
    const total = evaluateStagedCurve(laid.pieces[0]!.coordinates[0]!, 1, 0)[0]!;
    assert.equal(total, 3);
    assert.ok(limit!.factor > 0 && limit!.factor * (total - 1) <= props.tolerance.distance, String(limit!.factor));
  });

  test("accounts for relative speed before a moving frame starts to swing", (): void => {
    const props = prepare([{
      ...common, on: [{ type: "frame", frame: { type: "body", body: "bot" }, in: { type: "world" }, move: { x: 1, y: 0, z: 0 } }],
      law: { type: "decay", start: "motion", frequency: 1, damping: 0.01, from: { type: "instant", id: "onset" } },
    }]);
    const [limit] = tolerateFactors(props);
    const laid = acceptStaged(addLaws({ ...props, follows: [{ addition: limit!.addition, values: constantCurve("scalar", [1], 2) }] }));
    const displacement = 10 * evaluateStagedCurve(laid.frames[0]!.move, 1.25, 0)[0]!;
    assert.ok(displacement > 1.5);
    assert.ok(limit!.factor > 0 && limit!.factor * displacement <= props.tolerance.distance, String(limit!.factor));
  });

  test("leaves the factor free when a delay holds the initial zero throughout", (): void => {
    const on = [{ ...target, delay: 2 }];
    const props = prepare([
      { ...common, on, law: { type: "keys", curve: { keys: [{ at: start, value: 0 }, { at: end, value: 1 }] } } },
      { ...common, id: "wave", on, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] } },
    ]);
    assert.deepEqual(tolerateFactors(props).map(({ factor }) => factor), [Infinity, Infinity]);
  });

  test("budgets repeated lag targets even when the greatest factor cancels their leader", (): void => {
    const follower = { ...target, coordinate: { ...target.coordinate, of: "j1" } };
    const limits = [1, 2].map((count) => {
      const props = prepare([
        {
          ...common, id: "lead", on: [target],
          law: { type: "keys", curve: { keys: [{ at: start, value: 0, rate: -1 }, { at: end, value: -2, rate: -1 }] } },
        },
        {
          ...common, id: "trails", on: Array.from({ length: count }, () => follower),
          law: { type: "lag", of: target.coordinate, delay: 0.25 },
        },
      ]);
      const [, limit] = tolerateFactors(props);
      assert.ok(limit!.factor > 0 && limit!.factor < Infinity);
      return limit!.factor;
    });
    assert.equal(limits[1], limits[0]! / 2);
  });

  test("does not lay disconnected waves when another body trails a coordinate", (): void => {
    const counts: number[] = [];
    const comparisons: (readonly [unknown, unknown])[] = [];
    for (const count of [2, 4]) {
      let reads: number = 0;
      const waves: IAutoMovieStagingAddition[] = Array.from({ length: count }, (_, i) => ({
        ...common, id: "other" + i, on: [{ ...target, coordinate: { ...target.coordinate, body: "other" } }],
        law: { type: "wave", period: 0.05, sines: [{ amplitude: 1, get phase() { ++reads; return 0; } }] },
      }));
      for (const factor of [0, 1]) {
        const props = prepare([...waves, {
          ...common, id: "trails", on: [{ ...target, coordinate: { ...target.coordinate, of: "j1" } }],
          follows: { ...common.follows, factors: [{ at: 0, factor: 0 }, { at: 1, factor }] },
          law: { type: "lag", of: target.coordinate, delay: 0.25 },
        }]);
        const alone = tolerateFactors({ ...props, additions: props.additions.slice(0, count) });
        reads = 0;
        const together = tolerateFactors(props);
        counts.push(reads);
        comparisons.push([together.slice(0, count), alone], [together[count]!.factor > -Infinity && together[count]!.factor < Infinity, factor !== 0]);
      }
    }
    assert.deepEqual(counts, [0, 0, 0, 0]);
    for (const [actual, expected] of comparisons) assert.deepEqual(actual, expected);
  });

  test("bounds non-trailing wave and decay additions in closed form without laying curves", (): void => {
    let phaseReads: number = 0;
    const countedSine: IAutoMovieStagingAdditionWave.ISine = {
      amplitude: 1,
      get phase(): number {
        ++phaseReads;
        return 0;
      },
    };
    const declared: IAutoMovieStaging = {
      type: "staging",
      id: "tol-closed",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [{ id: "bot", rig: sliderRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        {
          type: "addition",
          id: "fast-wave",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          on: [{ type: "coordinate", coordinate: { body: "bot", of: "j0", axis: "slide" }, factor: 2 }],
          law: { type: "wave", period: 0.05, sines: [countedSine] },
          ramp: 0,
          follows: {
            measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
            factors: [{ at: 0, factor: 0 }, { at: 1, factor: 1 }],
          },
        },
        {
          type: "addition",
          id: "zero-follow",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          on: [{ type: "coordinate", coordinate: { body: "bot", of: "j0", axis: "slide" }, factor: 2 }],
          law: { type: "decay", from: { type: "instant", id: "start" }, frequency: 4, damping: 0.2, start: "displacement" },
          ramp: 0,
          follows: {
            measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
            factors: [{ at: 0, factor: 0 }],
          },
        },
        {
          type: "addition",
          id: "advanced",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          on: [{ type: "coordinate", coordinate: { body: "bot", of: "j1", axis: "slide" }, factor: 4, delay: -0.25 }],
          law: { type: "decay", from: { type: "instant", id: "end" }, frequency: 4, damping: 0.2, start: "displacement" },
          ramp: 0,
          follows: {
            measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
            factors: [{ at: 0, factor: 2 }, { at: 1, factor: 1 }],
          },
        },
      ],
    };
    const staging = acceptStaged(readStaged(declared));
    const seconds = Float64Array.from(staging.moments, (m, i) => (i === 0 ? 0 : m.second ?? 2));
    const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: constantCurve("place", [0, 0, 0], 2),
      attitude: constantCurve("attitude", [0, 0, 0, 1], 2),
      coordinates: [null, null],
      still: Float64Array.of(0, 0),
    }];
    const waveIdx = staging.statements.findIndex((s) => s.address.path[0] === "fast-wave");
    const zeroIdx = staging.statements.findIndex((s) => s.address.path[0] === "zero-follow");
    const advanced = staging.statements.findIndex((s) => s.address.path[0] === "advanced");

    phaseReads = 0;
    const result = tolerateFactors({
      staging,
      schedule,
      pieces,
      additions: Int32Array.of(waveIdx, zeroIdx, advanced),
      tolerance: declared.tolerance,
    });
    assert.equal(phaseReads, 0, `closed-form bound must not lay wave cubics; got ${phaseReads} phase reads`);
    assert.equal(result.length, 3);
    assert.equal(result[0]!.addition, waveIdx);
    assert.ok(Math.abs(result[0]!.factor - 5e-4) < 1e-12, `expected exact 5e-4 bound, got ${result[0]!.factor}`);
    assert.equal(result[1]!.addition, zeroIdx);
    assert.equal(result[1]!.factor, Infinity);
    assert.equal(result[2]!.addition, advanced);
    assert.ok(Math.abs(result[2]!.factor - 2.5e-4) < 1e-12);
  });

  test("keeps the laid pass for a trailing lag addition that follows a measure", (): void => {
    const declared: IAutoMovieStaging = {
      type: "staging",
      id: "tol-lag",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [{ id: "bot", rig: sliderRig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        {
          type: "addition",
          id: "trails",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
          on: [{ type: "coordinate", coordinate: { body: "bot", of: "j1", axis: "slide" }, factor: 1 }],
          law: { type: "lag", of: { body: "bot", of: "j0", axis: "slide" }, delay: 0.25 },
          ramp: 0,
          follows: {
            measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
            factors: [{ at: 0, factor: 0 }, { at: 1, factor: 1 }],
          },
        },
      ],
    };
    const staging = acceptStaged(readStaged(declared));
    const seconds = Float64Array.from(staging.moments, (m, i) => (i === 0 ? 0 : m.second ?? 2));
    const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const movingLead: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.of(0, 1, 0, 0),
    };
    const pieces: readonly IAutoMovieResolvedPieces[] = [{
      body: 0,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: constantCurve("place", [0, 0, 0], 2),
      attitude: constantCurve("attitude", [0, 0, 0, 1], 2),
      coordinates: [movingLead, null],
      still: Float64Array.of(0, 0),
    }];
    const lagIdx = staging.statements.findIndex((s) => s.address.path[0] === "trails");
    const result = tolerateFactors({
      staging,
      schedule,
      pieces,
      additions: Int32Array.of(lagIdx),
      tolerance: declared.tolerance,
    });
    assert.equal(result.length, 1);
    assert.equal(result[0]!.addition, lagIdx);
    assert.ok(result[0]!.factor > 0 && result[0]!.factor < Infinity, `expected finite lag tolerance, got ${result[0]!.factor}`);
  });
});
