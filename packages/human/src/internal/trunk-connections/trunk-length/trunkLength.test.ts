import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftRelief,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import type { IHumanTrunkAxis } from "./IHumanTrunkAxis";
import type { IHumanTrunkLengthDeltas } from "./IHumanTrunkLengthDeltas";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";
import { buildHumanNeckLengthReliefs } from "./buildHumanNeckLengthReliefs";
import { buildHumanTrunkLengthMap } from "./buildHumanTrunkLengthMap";
import { computeHumanTrunkLag } from "./computeHumanTrunkLag";
import { evaluateHumanHeadMove } from "./evaluateHumanHeadMove";
import { evaluateHumanNeckMove } from "./evaluateHumanNeckMove";
import { evaluateHumanNeckTopStation } from "./evaluateHumanNeckTopStation";
import { evaluateHumanTrunkMove } from "./evaluateHumanTrunkMove";
import { invertHumanTrunkLengthMap } from "./invertHumanTrunkLengthMap";
import { measureHumanTrunkAxis } from "./measureHumanTrunkAxis";
import { measureHumanTrunkLengthDeltas } from "./measureHumanTrunkLengthDeltas";
import { solveHumanTrunkSegmentOffset } from "./solveHumanTrunkSegmentOffset";

const SYNTHETIC_PARAMS: IHumanTrunkLengthParams = {
  hipStationMm: 100,
  suprasternaleStationMm: 600,
  bitragionStationMm: 780,
  endStationMm: 950,
  vaultStationMm: 850,
  windowMm: 20,
  anchors: [
    { name: "lower", share: 0.3, slope: 0.4 },
    { name: "upper", share: 0.7, slope: 0.8 },
  ],
  neckTop: {
    front: 690,
    side: 740,
    back: 780,
    flat: [Math.PI / 3, (2 * Math.PI) / 3],
  },
  reliefStationSpacingMm: 5,
  reliefPhaseSpacingRad: Math.PI / 18,
};

describe("trunk-length material map, C2 jets, and inversion", () => {
  test("a tilted axis separates transverse offsets, pelvis shift and neck extension", (): void => {
    // Orthogonal directions (3,4,0)/5 and (-4,3,0)/5. Origin (7,-9,4).
    // Stations 110, 610, 805, 975 with transverse offsets +5, -10, +15.
    const axis: IHumanTrunkAxis = measureHumanTrunkAxis(
      [7, -9, 4],
      [592, 771, 4],
      [69, 82, 20],
      [381, 473, -3],
      [478, 644, 0],
    );
    const changes: IHumanTrunkLengthDeltas = measureHumanTrunkLengthDeltas(
      axis,
      SYNTHETIC_PARAMS,
    );
    assert.ok(nclose(changes.shift, 10, 1e-12));
    assert.ok(nclose(changes.trunk, 0, 1e-12));
    assert.ok(nclose(changes.neck, 15, 1e-12));
    assert.ok(nclose(changes.head, 0, 1e-12));
    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      changes,
      SYNTHETIC_PARAMS,
    );
    assert.ok(nclose(map(600), 610, 1e-12));
    assert.ok(nclose(map(950), 975, 1e-12));
    const unchanged: IHumanTrunkLengthDeltas =
      measureHumanTrunkLengthDeltas(axis, axis);
    assert.equal(buildHumanTrunkLengthMap(unchanged, SYNTHETIC_PARAMS), humanPathRunsIdentity);
    assert.throws((): void => {
      measureHumanTrunkAxis(
        [0, 0, 0], [0, 100, 0], [0, 10, 0], [0, 60, 0], [30, 60, 0],
      );
    }, /order/);
  });

  test("a prepared edit retains its anchor slopes, neck plateau and crown displacement", (): void => {
    const anchor = { name: "middle", share: 0.5, slope: 0.7 };
    const neckTop = { ...SYNTHETIC_PARAMS.neckTop };
    const edit = { shift: 0, trunk: 50, neck: 10, head: 20 };
    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(edit, {
      ...SYNTHETIC_PARAMS,
      anchors: [anchor],
      neckTop,
    });
    anchor.slope = 0.1;
    neckTop.side = 820;
    edit.head = 0;
    // 225 mm is halfway up the first linear run from 100 to 350.
    assert.ok(nclose(map(225), 242.5, 1e-12));
    assert.ok(nclose(map.jet(225)[1], 1.14, 1e-12));
    assert.ok(nclose(map(750), 810, 1e-12));
    assert.ok(nclose(map(950), 1030, 1e-12));
  });

  test("returns shared identity at zero deltas and preserves rigid pelvis & rigid face plateaus", () => {
    const id: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: 0, trunk: 0, neck: 0, head: 0 },
      SYNTHETIC_PARAMS,
    );
    assert.strictEqual(id, humanPathRunsIdentity);

    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: 12, trunk: 40, neck: 15, head: 10 },
      SYNTHETIC_PARAMS,
    );
    // Rigid pelvis below hip - window (80 mm): moves only by shift = 12, M' = 1, M'' = 0.
    const pelvisJet: [number, number, number] = map.jet(50);
    assert.ok(nclose(pelvisJet[0], 62, 1e-12));
    assert.ok(nclose(pelvisJet[1], 1, 1e-12));
    assert.ok(nclose(pelvisJet[2], 0, 1e-12));

    // Rigid face between neckTop.side (740) and vault - window (830): moves by shift + trunk + neck = 67.
    const faceJet: [number, number, number] = map.jet(780);
    assert.ok(nclose(faceJet[0], 780 + 67, 1e-12));
    assert.ok(nclose(faceJet[1], 1, 1e-12));
    assert.ok(nclose(faceJet[2], 0, 1e-12));

    // Crown (950): moves by shift + trunk + neck + head = 77.
    assert.ok(nclose(map(950), 950 + 77, 1e-12));
  });

  test("analytical first and second derivatives match central finite differences across every rounded corner", () => {
    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: -5, trunk: 30, neck: -10, head: 15 },
      SYNTHETIC_PARAMS,
    );
    const h: number = 1e-4;
    for (let s: number = 50; s <= 940; s += 17) {
      const [val, d1, d2]: [number, number, number] = map.jet(s);
      const [vPlus, d1Plus]: [number, number, number] = map.jet(s + h);
      const [vMinus, d1Minus]: [number, number, number] = map.jet(s - h);
      assert.ok(nclose(val, map(s), 1e-12));
      assert.ok(nclose((vPlus - vMinus) / (2 * h), d1, 1e-6));
      assert.ok(nclose((d1Plus - d1Minus) / (2 * h), d2, 1e-5));
      assert.ok(d1 > 0);
    }
  });

  test("invertHumanTrunkLengthMap round-trips monotonically within tolerance", () => {
    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: 8, trunk: 35, neck: 12, head: -6 },
      SYNTHETIC_PARAMS,
    );
    for (const s of [0, 100, 250, 450, 600, 700, 800, 950]) {
      const mapped: number = map(s);
      const recovered: number = invertHumanTrunkLengthMap(
        map,
        mapped,
        SYNTHETIC_PARAMS.endStationMm,
      );
      assert.ok(nclose(recovered, s, 1e-8));
    }
  });

  test("refuses invalid geometric ordering in trunk, neck, or head move parameters", () => {
    // The 100 mm vault cannot lose 100 mm and remain invertible.
    for (const head of [-100, -110])
      assert.throws((): void => {
        buildHumanTrunkLengthMap({ shift: 0, trunk: 0, neck: 0, head }, SYNTHETIC_PARAMS);
      }, /non-rising/);
    const shifted: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: 4096, trunk: 0, neck: 0, head: 0 },
      SYNTHETIC_PARAMS,
    );
    assert.ok(nclose(invertHumanTrunkLengthMap(shifted, 0, 1), -4096, 1e-9));
    for (const value of [NaN, Infinity, -Infinity]) {
      assert.throws(() => invertHumanTrunkLengthMap(shifted, value, 1));
      assert.throws(() => invertHumanTrunkLengthMap(shifted, 0, value));
      assert.throws(() => invertHumanTrunkLengthMap(shifted, 0, 1, value));
    }
    assert.ok(
      throwsError(
        () =>
          evaluateHumanTrunkMove(200, {
            ...SYNTHETIC_PARAMS,
            suprasternaleStationMm: 100,
          }),
        "must exceed",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          evaluateHumanNeckMove(650, {
            ...SYNTHETIC_PARAMS,
            windowMm: 100,
          }),
        "2 * windowMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          evaluateHumanHeadMove(860, {
            ...SYNTHETIC_PARAMS,
            endStationMm: 800,
          }),
        "must exceed",
      ),
    );
  });
});

describe("oblique neck top, neck reliefs, offset solver, and thorax lag", () => {
  test("neck top station hits front/side/back exactly and is bilaterally symmetric in phase", () => {
    const { neckTop } = SYNTHETIC_PARAMS;
    assert.ok(nclose(evaluateHumanNeckTopStation(0, neckTop), neckTop.front, 1e-12));
    assert.ok(
      nclose(evaluateHumanNeckTopStation(Math.PI / 2, neckTop), neckTop.side, 1e-12),
    );
    assert.ok(
      nclose(evaluateHumanNeckTopStation(Math.PI, neckTop), neckTop.back, 1e-12),
    );
    for (const phase of [0.2, 0.8, 1.5, 2.4]) {
      assert.ok(
        nclose(
          evaluateHumanNeckTopStation(phase, neckTop),
          evaluateHumanNeckTopStation(-phase, neckTop),
          1e-12,
        ),
      );
    }
  });

  test("buildHumanNeckLengthReliefs vanishes at zero delta and scales linearly with neckDeltaMm", () => {
    assert.deepStrictEqual(
      buildHumanNeckLengthReliefs(0, [0, 1, 0], SYNTHETIC_PARAMS),
      [],
    );
    const once: IAutoMovieLoftRelief[] = buildHumanNeckLengthReliefs(
      10,
      [0, 1, 0],
      SYNTHETIC_PARAMS,
    );
    const twice: IAutoMovieLoftRelief[] = buildHumanNeckLengthReliefs(
      20,
      [0, 1, 0],
      SYNTHETIC_PARAMS,
    );
    assert.strictEqual(once.length, 2);
    assert.strictEqual(once[0]!.name, "trunk.neck.front");
    assert.strictEqual(once[1]!.name, "trunk.neck.back");
    once[0]!.heights.forEach((h: number, i: number): void => {
      assert.ok(nclose(twice[0]!.heights[i]!, 2 * h, 1e-12));
    });
  });

  test("solveHumanTrunkSegmentOffset preserves transverse component and matches target Euclidean norm", () => {
    const original: AutoMovieVector3Tuple = [30, 400, 0];
    const tangent: AutoMovieVector3Tuple = [0, 1, 0];
    const solved: AutoMovieVector3Tuple = solveHumanTrunkSegmentOffset(
      "thorax",
      original,
      tangent,
      500,
    );
    // Transverse X = 30 preserved, axial Y = sqrt(500^2 - 30^2).
    assert.ok(nclose(solved[0], 30, 1e-12));
    assert.ok(nclose(solved[2], 0, 1e-12));
    assert.ok(nclose(Math.hypot(solved[0], solved[1], solved[2]), 500, 1e-12));
    assert.ok(
      throwsError(
        () => solveHumanTrunkSegmentOffset("thorax", original, tangent, 25),
        "shorter than its offset square",
      ),
    );
  });

  test("computeHumanTrunkLag returns zero at suprasternale and exact deficit below it", () => {
    const map: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
      { shift: 5, trunk: 40, neck: 0, head: 0 },
      SYNTHETIC_PARAMS,
    );
    const thoraxFrame: IAutoMovieHumanSegmentFrame = {
      origin: [0, 645, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    };
    // Above suprasternale + window (620): map(s) - s === 45 === shift + trunk => lag is 0.
    const atTop: AutoMovieVector3Tuple = computeHumanTrunkLag(
      625,
      map,
      5,
      40,
      [0, 1, 0],
      thoraxFrame,
    );
    assert.ok(nclose(atTop[0], 0, 1e-12));
    assert.ok(nclose(atTop[1], 0, 1e-12));
    assert.ok(nclose(atTop[2], 0, 1e-12));

    // At hip - window (80): map(s) - s === 5 => lag is 5 - 45 = -40 along +Y.
    const atPelvis: AutoMovieVector3Tuple = computeHumanTrunkLag(
      70,
      map,
      5,
      40,
      [0, 1, 0],
      thoraxFrame,
    );
    assert.ok(nclose(atPelvis[0], 0, 1e-12));
    assert.ok(nclose(atPelvis[1], -40, 1e-12));
    assert.ok(nclose(atPelvis[2], 0, 1e-12));
  });
});
