import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionMovementClothClosureZipper,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareGarmentClosures } from "./prepareGarmentClosures";
import type * as Closures from "./contracts";
import { replayClosures } from "./replayClosures";

// Two facings, each a ladder of two columns 2 cm apart and four rows 10 cm
// apart. Particle c * 4 + r of the left facing and 8 + c * 4 + r of the
// right one sit at column c and row r.
const ROWS: number = 4;
const MASS: number = 0.01;

function topology(): IAutoMovieGarmentTopology {
  const flat: IAutoMovieVector2[] = [];
  const panels: string[] = [];
  const particles: number[] = [];
  const indices: number[] = [];
  for (const [side, panel] of ["left.placket", "right.placket"].entries()) {
    for (let c: number = 0; c < 2; ++c)
      for (let r: number = 0; r < ROWS; ++r) {
        flat.push({ x: c * 0.02, y: r * 0.1 });
        panels.push(panel);
        particles.push(side * 2 * ROWS + c * ROWS + r);
      }
    const base: number = side * 2 * ROWS;
    for (let r: number = 0; r + 1 < ROWS; ++r) {
      const [a, b, c, d] = [base + r, base + ROWS + r, base + ROWS + r + 1, base + r + 1];
      indices.push(a, b, c, a, c, d);
    }
  }
  const up: number[] = [0, 1, 2, 3, 7, 6, 5, 4];
  return {
    flat,
    panels,
    particles,
    indices,
    masses: particles.map(() => MASS),
    seams: [],
    rims: [
      { particles: up, names: up.map(() => "left.placket") },
      { particles: [11, 10, 9, 8, 12, 13, 14, 15], names: up.map(() => "right.placket") },
    ],
  } as IAutoMovieGarmentTopology;
}

function sites(rows: readonly number[]): IAutoMovieGarmentClosure[] {
  return rows.map((r) => ({
    id: `placket.${r}`,
    left: { panel: "left.placket", point: { x: 0, y: r * 0.1 } },
    right: { panel: "right.placket", point: { x: 0, y: r * 0.1 } },
  }));
}

/** Translate the facings in x and set them on parallel planes 4 mm apart. */
function pose(x: number): Float64Array {
  const positions: Float64Array = new Float64Array(3 * 4 * ROWS);
  for (let p: number = 0; p < 4 * ROWS; ++p) {
    const local: number = p % (2 * ROWS);
    positions.set(
      [Math.floor(local / ROWS) * 0.02 + x, (local % ROWS) * 0.1, p < 2 * ROWS ? -0.004 : 0],
      3 * p,
    );
  }
  return positions;
}

function step(state: Closures.IState, positions: Float64Array, command: Closures.ICommand): Closures.IFrame {
  const frame = state.step(positions, 0.02, command);
  if (!frame.success) assert.fail(JSON.stringify(frame.errors));
  return frame.value;
}

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

// Roundoff in weighted metre positions and impulse sums.
const roundoff: number = 1e-12;

describe("garmentClosures", () => {
  it("tracks the centre of a button wider than the grip tolerance on either face", () => {
    const bound = prepareGarmentClosures(topology(), sites([1]), { type: "buttons", radius: 0.008 });
    assert.ok(bound.success);
    const close: Closures.IButton = {
      type: "button", id: "placket.1", close: true, aperture: 0.009,
      grip: point(0.3, 0.1, -0.012), brace: point(0.3, 0.1, 0), end: point(0.3, 0.1, 0.01),
    };
    const closed = step(bound.value, pose(0.3), close);
    const z: number = closed.positions[3 * 9 + 2]!;
    const opened = step(closed.next, closed.positions, {
      ...close, close: false, grip: point(0.3, 0.1, z + 0.009),
      brace: point(0.3, 0.1, z), end: point(0.3, 0.1, z - 0.01),
    });
    assert.equal(opened.next.engaged.length, 0);
  });

  it("passes one button, balances the impulse and preserves the other openings through release", () => {
    const bound = prepareGarmentClosures(topology(), sites([1]), { type: "buttons", radius: 0.003 });
    assert.ok(bound.success);
    const positions: Float64Array = pose(0.3);
    const button: Closures.IButton = {
      type: "button", id: "placket.1", close: true, aperture: 0.004,
      grip: point(0.3, 0.1, -0.007), brace: point(0.3, 0.1, 0), end: point(0.3, 0.1, 0.005),
    };
    const before: Float64Array = positions.slice();
    for (const attempt of [
      { ...button, aperture: 0.002 },
      { ...button, end: point(0.32, 0.1, 0.005) },
      { ...button, end: point(0.3, 0.1, -0.01) },
      { ...button, grip: point(0, 0.1, 0) },
      { ...button, brace: point(0.3, 0.08, 0) },
    ]) assert.ok(!bound.value.step(positions, 0.02, attempt).success);
    const closed = step(bound.value, positions, button);
    assert.deepEqual(positions, before);
    assert.deepEqual(bound.value.engaged, []);
    assert.deepEqual(closed.next.engaged, ["placket.1"]);
    const [a, b] = [1, 9];
    const z: number = closed.positions[3 * a + 2]!;
    assert.ok(nclose(z, closed.positions[3 * b + 2]!, roundoff));
    const impulse: number = closed.reactions[0]!.impulse.z;
    assert.ok(impulse > 0);
    assert.ok(nclose(impulse * 0.02, (z + 0.004) * MASS, roundoff));
    assert.ok(nclose(-impulse * 0.02, z * MASS, roundoff));
    for (let i: number = 0; i < positions.length; ++i)
      if (i !== 3 * a + 2 && i !== 3 * b + 2) assert.ok(nclose(positions[i]!, closed.positions[i]!, roundoff));
    const pause = step(closed.next, pose(0.4), { type: "release" });
    assert.ok(nclose(pause.positions[3 * a]!, 0.4, roundoff));
    const opened = step(pause.next, pause.positions, {
      ...button, close: false, grip: point(0.4, 0.1, z + 0.004),
      brace: point(0.4, 0.1, z), end: point(0.4, 0.1, z - 0.004),
    });
    assert.deepEqual(opened.next.engaged, []);
    assert.deepEqual(opened.positions, pause.positions);
    assert.deepEqual(step(opened.next, positions, { type: "release" }).positions, positions);
  });

  it("zips, pauses on moving cloth, reverses, and refuses detachment atomically", () => {
    const zipper: IAutoMovieMotionMovementClothClosureZipper = { type: "zipper", width: 0.006 };
    const bound = prepareGarmentClosures(topology(), sites([0, 1, 2]), zipper);
    assert.ok(bound.success);
    assert.ok(nclose(bound.value.stop, 0.2, roundoff));
    const positions: Float64Array = pose(0.2);
    const command: Closures.IZip = {
      type: "zip", travel: bound.value.stop,
      grip: point(0.2, 0, -0.002), brace: point(0.2, 0, 0),
    };
    const detached: Float64Array = positions.slice();
    detached[9 * 3] = 0.21;
    assert.ok(!bound.value.step(detached, 0.02, command).success);
    for (const travel of [-0.01, 0.21, NaN])
      assert.ok(!bound.value.step(positions, 0.02, { ...command, travel }).success);
    assert.ok(!bound.value.step(positions, 0.02, { ...command, grip: point(0, 0, 0) }).success);
    const closed = step(bound.value, positions, command);
    assert.deepEqual(closed.next.engaged, ["placket.0", "placket.1", "placket.2"]);
    assert.ok(nclose(closed.slider!.y, 0.2, roundoff));
    const pause = step(closed.next, pose(0.25), { type: "release" });
    assert.ok(nclose(pause.slider!.x, 0.25, roundoff));
    const reverse = step(pause.next, pause.positions, {
      ...command, grip: pause.slider!, brace: point(0.25, 0, 0), travel: 0.1,
    });
    assert.ok(nclose(reverse.slider!.y, 0.1, roundoff));
    assert.deepEqual(reverse.next.engaged, ["placket.0", "placket.1"]);
    const opened = step(reverse.next, reverse.positions, {
      ...command, grip: reverse.slider!, brace: point(0.25, 0, 0), travel: 0,
    });
    assert.deepEqual(opened.next.engaged, []);
    assert.deepEqual(opened.positions, reverse.positions);
    assert.deepEqual(step(bound.value, positions, command).positions, closed.positions);
    const [first, middle, last] = sites([0, 1, 2]);
    assert.ok(!prepareGarmentClosures(topology(), [first!, last!, middle!], zipper).success);
    assert.ok(!prepareGarmentClosures(topology(), [first!, first!], zipper).success);
  });

  it("finds a closure by the vertices that the cut names, a rounding away from its declared place", () => {
    const zipper: IAutoMovieMotionMovementClothClosureZipper = { type: "zipper", width: 0.006 };
    const declared: IAutoMovieGarmentClosure[] = sites([0, 1, 2]).map((site) => ({
      ...site, left: { ...site.left, point: { x: 0, y: site.left.point.y + 1e-13 } },
    }));
    const mesh: IAutoMovieGarmentTopology = topology();
    assert.ok(!prepareGarmentClosures(mesh, declared, zipper).success);
    const named = declared.map(({ id }, r) => ({ id, left: r, right: 2 * ROWS + r }));
    const bound = prepareGarmentClosures({ ...mesh, closures: named }, declared, zipper, ["placket.0"]);
    assert.ok(bound.success);
    assert.deepEqual(bound.value.engaged, ["placket.0"]);
  });

  it("starts with the closures that the dressing shut", () => {
    const buttons = prepareGarmentClosures(topology(), sites([1, 2]), { type: "buttons", radius: 0.003 }, ["placket.2", "cuff"]);
    assert.ok(buttons.success);
    assert.deepEqual([buttons.value.engaged, buttons.value.travel], [["placket.2"], 0]);
    const zipper: IAutoMovieMotionMovementClothClosureZipper = { type: "zipper", width: 0.006 };
    const zip = prepareGarmentClosures(topology(), sites([0, 1, 2]), zipper, ["placket.0", "placket.1"]);
    assert.ok(zip.success);
    assert.deepEqual(zip.value.engaged, ["placket.0", "placket.1"]);
    assert.ok(nclose(zip.value.travel, 0.1, roundoff));
    assert.ok(!prepareGarmentClosures(topology(), sites([0, 1, 2]), zipper, ["placket.0", "placket.2"]).success);
  });

  it("opens a fastened button of a worn garment, whose shut pair rests one thickness apart", () => {
    const cut: IAutoMovieGarmentTopology = { ...topology(), closures: [{ id: "placket.1", left: 1, right: 9 }] };
    const rest: number[] = Array.from(pose(0));
    const thickness: number = 0.001;
    const interval: number = 1 / 50;
    const apart = (step: number): number => 0.004 + 0.002 * step;
    const boundaries: IAutoMovieSoftBodyBoundarySample[] = Array.from({ length: 7 }, (_, step) => ({
      step, capsules: [], anchors: cut.masses.flatMap((_mass, particle) => particle === 1 || particle === 9 ? [] : [{ particle, position: point(
        rest[3 * particle]!, rest[3 * particle + 1]!, particle < 2 * ROWS ? -0.004 : apart(step) - 0.004) }]),
    }));
    const bound = prepareGarmentClosures(cut, sites([1]), { type: "buttons", radius: 0.003 }, ["placket.1"]);
    assert.ok(bound.success);
    const keys = boundaries.map(({ step }) => ({ step, time: step * interval, positions: rest }));
    const replayed = replayClosures({ below: [], input: {
      boundaries,
      domain: {
        type: "indexed-cloth", version: 1, id: "coat", units: "meter", rest, mass: [...cut.masses], states: [],
        indices: [...cut.indices], anchors: [], colliders: [], wind: null, selfCollision: true,
        solver: { fixedStepDuration: interval, gravity: point(0, 0, 0), drag: 0, iterations: 1, referenceSpeed: 1,
          maxSteps: 6, stretchCompliance: 0 },
      },
      worn: {
        wearer: "actor", topology: cut, stretch: 0.1, clearance: 0.002, solids: [], approach: [[]],
        frames: boundaries.map(() => []), fastened: ["placket.1"],
        pattern: { panels: ["left.placket", "right.placket"].map((id) => ({ id, grain: { x: 0, y: 1 }, edges: [] })) },
        fabric: { id: "sheet", density: 0.2, thickness, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0 },
      },
    } }, bound.value, { mechanism: { type: "buttons", radius: 0.003 }, strokes: [
      { type: "button", id: "placket.1", start: interval, end: 3 * interval, grip: "left", brace: "right", close: false, aperture: 0.004 },
    ] }, keys);
    assert.ok(replayed.success, JSON.stringify(replayed));
    const { keys: solved } = replayed.value;
    assert.deepEqual(replayed.value.solved?.input.worn?.fastened, []);
    const gaps: number[] = solved.map(({ positions }) =>
      Math.hypot(...[0, 1, 2].map((axis) => positions[3 + axis]! - positions[27 + axis]!)));
    const shut = (gap: number): boolean => gap > thickness && gap < thickness + 0.002;
    assert.ok(gaps.slice(0, 3).every(shut), JSON.stringify(gaps));
    // The cloth around the button draws it away once the stroke has opened it.
    assert.ok(gaps.slice(3).every((gap, i) => gap > gaps[2 + i]!), JSON.stringify(gaps));
    assert.ok(!shut(gaps.at(-1)!), JSON.stringify(gaps));
  });
});
