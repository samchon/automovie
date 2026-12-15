import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmTube,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanArmTubePrepare } from "./humanArmTubePrepare";

/** Reads of the injected walk and section, counted where they happen. */
interface ICounts {
  shape: number;
  at: number;
  heading: number;
}

/**
 * A straight walk up +Y with a unit circle for every section. The tube's
 * frame is then forward `+X` and lateral `h x f = -Z`, so the skin point at
 * radius `r` is `[r cos theta, s, -r sin theta]`.
 */
function fixture(): {
  counts: ICounts;
  axis: IAutoMovieHumanArmAxis.IAxis;
  shape: IAutoMovieHumanArmTube.BuildShape;
} {
  const counts: ICounts = { shape: 0, at: 0, heading: 0 };
  const axis: IAutoMovieHumanArmAxis.IAxis = {
    at: (s: number): AutoMovieVector3Tuple => {
      ++counts.at;
      return [0, s, 0];
    },
    heading: (): AutoMovieVector3Tuple => {
      ++counts.heading;
      return [0, 1, 0];
    },
    elbow: 5,
    fore: (d: number): number => 5 + d,
    upper: (d: number): number => d,
    soft: 1,
  };
  const shape: IAutoMovieHumanArmTube.BuildShape = (): IAutoMovieHumanArmTube.IShape => {
    ++counts.shape;
    return {
      guides: [
        { angle: 0, value: 1, slope: 0, curvature: 0 },
        { angle: Math.PI, value: 1, slope: 0, curvature: 0 },
      ],
      fullness: [0, 0],
    };
  };
  return { counts, axis, shape };
}

/** Perimeter of the 256-gon inscribed in the unit circle: the unit hull. */
const UNIT_HULL: number = 2 * 256 * Math.sin(Math.PI / 256);

/** Walk lengths the scale is solved at: from 0 to 10 every 2 mm. */
const NODES: number = 6;

/** The tube with its station and phase binders. */
type ITube = ReturnType<ReturnType<typeof humanArmTubePrepare>>;

describe("humanArmTubePrepare", (): void => {
  test("prepares unit hulls once and binds each section before phase reads", (): void => {
    const { counts, axis, shape } = fixture();
    const prepare: ReturnType<typeof humanArmTubePrepare> = humanArmTubePrepare(
      axis,
      shape,
      [],
      0,
      10,
    );
    // One normalised section per grid node, no walk reads.
    assert.deepEqual(counts, { shape: NODES, at: 0, heading: 0 });

    // Two successive girth laws share the unit hulls. A natural spline
    // through linear data is that line, so the girth is honoured everywhere.
    const girthA: (s: number) => number = (s: number): number => 100 + 4 * s;
    const girthB: (s: number) => number = (s: number): number => 160 - 2 * s;
    let targetReads: number = 0;
    const tubeA: ITube = prepare((s: number): number => {
      ++targetReads;
      return girthA(s);
    });
    const tubeB: ITube = prepare((s: number): number => {
      ++targetReads;
      return girthB(s);
    });
    assert.equal(targetReads, 2 * NODES);
    assert.deepEqual(counts, { shape: NODES, at: 0, heading: 0 });

    // A bound station reads its section, point and heading once.
    const stations: readonly number[] = [3.3, 7.1];
    const readers: ((theta: number) => AutoMovieVector3Tuple)[] = stations.map(
      (s: number): ((theta: number) => AutoMovieVector3Tuple) =>
        tubeA.prepareStation(s),
    );
    assert.deepEqual(counts, { shape: NODES + 2, at: 2, heading: 2 });
    const phases: number[] = Array.from(
      { length: 32 },
      (_: unknown, i: number): number => (2 * Math.PI * i) / 32 - 1,
    );
    // Forward, reversed and interleaved phase reads add no section work.
    for (const order of [phases, [...phases].reverse()])
      for (const theta of order)
        stations.forEach((s: number, k: number): void => {
          const r: number = girthA(s) / UNIT_HULL;
          const p: AutoMovieVector3Tuple = readers[k]!(theta);
          assert.ok(nclose(p[0], r * Math.cos(theta), 1e-9), `x at ${s}, ${theta}`);
          assert.ok(nclose(p[1], s, 1e-12));
          assert.ok(nclose(p[2], -r * Math.sin(theta), 1e-9), `z at ${s}, ${theta}`);
        });
    assert.deepEqual(counts, { shape: NODES + 2, at: 2, heading: 2 });

    // A bound phase reads one section per station, nothing for the binding.
    const phase: (s: number) => AutoMovieVector3Tuple = tubeB.preparePhase(0.4);
    assert.deepEqual(counts, { shape: NODES + 2, at: 2, heading: 2 });
    for (const s of [9, 1, 5.5]) {
      const r: number = girthB(s) / UNIT_HULL;
      const p: AutoMovieVector3Tuple = phase(s);
      assert.ok(nclose(p[0], r * Math.cos(0.4), 1e-9));
      assert.ok(nclose(p[2], -r * Math.sin(0.4), 1e-9));
    }
    assert.deepEqual(counts, { shape: NODES + 5, at: 5, heading: 5 });

    // The scale reads no section, and the girth one section per read.
    for (const s of [-3, 0, 4.2, 10, 14]) {
      const held: number = Math.min(10, Math.max(0, s));
      assert.ok(nclose(tubeA.scale(s), girthA(held) / UNIT_HULL, 1e-9));
      assert.ok(nclose(tubeB.scale(s), girthB(held) / UNIT_HULL, 1e-9));
    }
    assert.deepEqual(counts, { shape: NODES + 5, at: 5, heading: 5 });
    for (const s of [2.5, 8.75]) {
      assert.ok(nclose(tubeA.girth(s), girthA(s), 1e-9), `girth A at ${s}`);
      assert.ok(nclose(tubeB.girth(s), girthB(s), 1e-9), `girth B at ${s}`);
    }
    assert.deepEqual(counts, { shape: NODES + 9, at: 5, heading: 5 });

    // Each tube keeps its own law after the other was prepared and read.
    assert.ok(!nclose(tubeA.scale(6), tubeB.scale(6), 1e-3));
    assert.equal(targetReads, 2 * NODES);
  });
});
