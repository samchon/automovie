import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { createNaturalSpline } from "../../curve-interpolation/createNaturalSpline";
import { create } from "../../curve/engineViewOutline/create";
import { at } from "../../curve/engineViewOutlineRead/at";
import { jets } from "./jets";
import { sampleLoftViewSource } from "./sampleLoftViewSource";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

const E: number = Math.SQRT2 - 1;

/** A two-knot natural cubic: the line from a at station 0 to b at 10. */
const line = (a: number, b: number = a): IAutoMovieViewOutline.IOutline => {
  const out: IAutoMovieViewOutline.IResult = create({
    knots: [
      { site: "low", station: 0, value: a },
      { site: "high", station: 10, value: b },
    ],
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  return out.value;
};
const source = (
  fullness: IAutoMovieLoftViewSource.ISource["fullness"],
  caps: IAutoMovieLoftViewSource.ISource["caps"] = [],
): IAutoMovieLoftViewSource.ISource => ({
  kind: "view",
  extents: [line(2, 4), line(3), line(-1, -3), line(-5)],
  fullness,
  domain: [0, 10],
  caps,
});
const close = (actual: IAutoMovieViewSectionField.IStationJet[], expected: number[][]): void =>
  expected.forEach((want: number[], q: number): void =>
    want.forEach((v: number, k: number): void =>
      assert.ok(Math.abs(actual[q]![k]! - v) < 1e-12, `${q} ${k}: ${actual[q]![k]} vs ${v}`),
    ),
  );

describe("jets", () => {
  test("reuses a matching span and relocates it on a different knot grid", () => {
    let probes: number = 0;
    const xs: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 10];
    Object.defineProperty(xs, 4, { get(): number { ++probes; return 4; } });
    const rising: IAutoMovieViewOutline.IOutline = {
      ...line(0, 10),
      spline: { xs, ys: [0, 1, 2, 3, 4, 5, 6, 7, 10], curvatures: Array(9).fill(0) },
    };
    const shifted: IAutoMovieViewOutline.IOutline = {
      ...line(0, 10),
      spline: createNaturalSpline([0, 0.5, 1.25, 10], [0, 4, 3, 20]),
    };
    const sampled = jets({
      ...source({ kind: "shoulder", owner: line(0.4), departures: null }),
      extents: [rising, rising, rising, shifted],
    }, 1.5);
    assert.ok(sampled.success);
    const independent = at(shifted, 1.5);
    assert.ok(independent.success);
    const { value, stationJet } = independent.value;
    assert.ok(stationJet);
    close(sampled.value.extents, [
      [1.5, 1, 0], [1.5, 1, 0], [-1.5, -1, 0],
      [-value, -stationJet[0], -stationJet[1]],
    ]);
    assert.equal(probes, 1);
  });

  test("copies only repeated shoulder samples when the cap is inactive", () => {
    type Jet = IAutoMovieViewSectionField.IStationJet;
    let copies: number = 0;
    const out: ReturnType<typeof sampleLoftViewSource<Jet>> = sampleLoftViewSource<Jet>(
      source({ kind: "shoulder", owner: line(0.4), departures: null }),
      5,
      (): IAutoMovieResult<Jet, IAutoMovieGeometryError, null> => ({ success: true, value: [1, 0, 0] }),
      (sample: Jet, sign: number): Jet => {
        if (sign === 1) ++copies;
        return [sample[0] * sign, sample[1] * sign, sample[2] * sign];
      },
      (): never => assert.fail("no departure"),
      (): never => assert.fail("no cap"),
    );
    assert.ok(out.success);
    assert.equal(new Set(out.value.shoulders).size, 4);
    assert.equal(copies, 3);
  });

  test("shares a root map at one station and switches maps for a different pole", () => {
    let reads: number = 0;
    const right: IAutoMovieViewOutline.IOutline = {
      ...line(0, 10),
      parameter: { type: "root", end: "bottom", get pole(): number { ++reads; return 0; } },
    };
    const left: IAutoMovieViewOutline.IOutline = {
      ...right,
      parameter: { type: "root", end: "bottom", pole: 3 },
    };
    assert.ok(at(right, 4).success);
    const one: number = reads;
    reads = 0;
    const input: IAutoMovieLoftViewSource.ISource = {
      ...source({ kind: "shoulder", owner: line(0.4), departures: null }),
      extents: [right, { ...right }, left, { ...left }],
    };
    const first: ReturnType<typeof jets> = jets(input, 4);
    assert.ok(first.success);
    close(first.value.extents, [[2, 0.25, -1 / 32], [2, 0.25, -1 / 32], [-1, -0.5, 0.25], [-1, -0.5, 0.25]]);
    assert.ok(reads <= one + 1, `shared map used ${reads} pole reads versus ${one} for one outline`);
    const second: ReturnType<typeof jets> = jets(input, 9);
    assert.ok(second.success);
    close([second.value.extents[0]!], [[3, 1 / 6, -1 / 108]]);
  });

  test("alternating root and linear outlines share one root conversion per station", () => {
    let reads: number = 0;
    const root: IAutoMovieViewOutline.IOutline = {
      ...line(0, 10),
      parameter: { type: "root", end: "bottom", get pole(): number { ++reads; return 0; } },
    };
    const direct = line(0, 10);
    assert.ok(at(root, 4).success);
    const one: number = reads;
    reads = 0;
    const input: IAutoMovieLoftViewSource.ISource = {
      ...source({ kind: "shoulder", owner: line(0.4), departures: null }),
      extents: [root, direct, root, direct],
    };
    const first = jets(input, 4);
    assert.ok(first.success);
    close(first.value.extents, [[2, 0.25, -1 / 32], [4, 1, 0], [-2, -0.25, 1 / 32], [-4, -1, 0]]);
    assert.equal(reads, one);
    const second = jets(input, 9);
    assert.ok(second.success);
    close([second.value.extents[2]!], [[-3, -1 / 6, 1 / 108]]);
    assert.equal(reads, 2 * one);
  });

  test("reads extent jets as positive distances and repeats the owner shoulder", () => {
    const out: IAutoMovieResult<IAutoMovieLoftViewRead.IJets, IAutoMovieGeometryError, null> = jets(
      source({ kind: "shoulder", owner: line(0.4), departures: null }),
      5,
    );
    assert.ok(out.success);
    if (!out.success) return;
    // The negative quarters' outlines run -1 to -3 and -5: distances 2 and 5.
    close(out.value.extents, [[3, 0.2, 0], [3, 0, 0], [2, 0.2, 0], [5, 0, 0]]);
    close(out.value.shoulders, Array(4).fill([0.4, 0, 0]));
    assert.notEqual(out.value.shoulders[0], out.value.shoulders[1]);
  });

  test("adds each quarter's departure jet to the owner jet", () => {
    const out = jets(
      source({ kind: "shoulder", owner: line(0.4), departures: [line(0), line(0.1), line(-0.1), line(0, 0.2)] }),
      5,
    );
    assert.ok(out.success);
    if (out.success) close(out.value.shoulders, [[0.4, 0, 0], [0.5, 0, 0], [0.3, 0, 0], [0.5, 0.02, 0]]);
  });

  test("blends shoulders toward the ellipse by the cap weight jet", () => {
    // At x = 1/2 of a bottom cap of 4 mm: w = 1/2, w' = -0.46875, w'' = 0, so a
    // constant r reads (E + (r - E) / 2, w' (E - r), 0).
    const out = jets(
      source({ kind: "shoulder", owner: line(0.4), departures: null }, [{ pole: 0, near: 4, span: 4 }]),
      2,
    );
    assert.ok(out.success);
    if (out.success)
      close(out.value.shoulders, Array(4).fill([E + 0.5 * (0.4 - E), -0.46875 * (E - 0.4), 0]));
  });

  test("reads a chain's touch and split jets and leaves its shoulders unblended", () => {
    const four = [line(0.3), line(0.4), line(0.5), line(0.6)] as const;
    const split = [line(1), line(1, 2), line(0.5), line(0.4)] as const;
    const out = jets(
      source(
        {
          kind: "top",
          shoulders: four,
          touch: [line(1), line(-1), line(0.5), line(0)],
          splits: [split, split, split, split],
          pieces: null,
        },
        [{ pole: 0, near: 4, span: 4 }],
      ),
      2,
    );
    assert.ok(out.success);
    if (!out.success) return;
    close(out.value.shoulders, [[0.3, 0, 0], [0.4, 0, 0], [0.5, 0, 0], [0.6, 0, 0]]);
    close(out.value.touch!, [[1, 0, 0], [-1, 0, 0], [0.5, 0, 0], [0, 0, 0]]);
    close(out.value.splits![3]!, [[1, 0, 0], [1.2, 0.1, 0], [0.5, 0, 0], [0.4, 0, 0]]);
    assert.equal(out.value.pieces, undefined);
  });

  test("refuses a broken source with its fault", () => {
    const out = jets({ ...source({ kind: "shoulder", owner: line(0.4), departures: null }), domain: [5, 5] }, 5);
    assert.equal(out.success, false);
    if (!out.success) assert.match(readGeometryFailureReason(out), /^View source at station 5 mm: The present view source is malformed/);
  });
});
