import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration, IAutoMovieModelReader, IAutoMovieModelSweepRequest,
  IAutoMoviePhysicalShape, IAutoMoviePhysicalShapeBox,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";

function reader(input: Pick<IAutoMovieModelDeclaration, "parts" | "connections" | "joints" | "rig">): IAutoMovieModelReader {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const prepared = compiler.model.prepare({
      type: "model", id: "test", name: "case", draw: { family: "case", units: {} },
      physics: { mass: 2, material: "wood" }, ...input,
    }, { tables: ["sweep"], sites: [] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    return prepared.value;
  } finally {
    compiler.close();
  }
}

function block(x: number, y: number, z: number, height: number = 1): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "load", material: "paper", halfExtents: { x: 0.5, y: height / 2, z: 0.5 },
    transform: { position: { x, y, z }, rotation: AutoMovieGeometryTransform.identity().rotation } };
}

function run(start: number, end: number, ...obstacles: IAutoMoviePhysicalShape[]): IAutoMovieModelSweepRequest {
  return { type: "sweep", start: { drive: [start] }, end: { drive: [end] }, obstacles };
}

function lid(): IAutoMovieModelReader {
  const shape = { type: "box", width: 2, depth: 2, height: 0.125 } as const;
  return reader({
    parts: [{ id: "floor", shape }, { id: "lid", shape }],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "max", z: "min" } } },
      { parent: { part: null, offset: { y: 1 } }, child: { part: "lid", align: { y: "min", z: "min" } } },
    ],
    joints: [{ id: "drive", kind: "hinge", travel: 95, carries: ["lid"],
      at: { part: null, offset: { y: 1 }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } } }],
  });
}

test("the stationary floor supports both loads while the closing lid meets only the tall one", (): void => {
  const low = block(0, 0.25, 1, 0.5);
  const tall = block(0, 0.75, 1, 1.5);
  const [clear, hit, held, open, end] = lid().batch([
    run(95, 0, low), run(95, 0, tall), run(0, 0, tall), run(0, 95, tall), run(95, 0, block(0, 0.5, 1)),
  ]);
  assert.ok(clear.success && held.success && hit.success && open.success && end.success);
  assert.equal(clear.value.phase, null);
  assert.equal(held.value.part, null);
  // The near top edge sits 0.5 m forward and 0.5 m above the hinge.
  // The lower face first reaches that edge at 45 degrees.
  assert.equal(hit.value.part, "lid");
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 50 / 95, Number.EPSILON));
  assert.equal(open.value.phase, 0);
  assert.equal(end.value.phase, 1);
});

test("a suspended obstacle intersects only the interior of the turn", (): void => {
  const obstacle = block(0, 1.375, 1, 0.25);
  const [before, through, after] = lid().batch([run(95, 60, obstacle), run(95, 0, obstacle), run(1, 0, obstacle)]);
  assert.ok(before.success && through.success && after.success);
  assert.equal(before.value.phase, null);
  assert.equal(after.value.phase, null);
  assert.ok(through.value.phase !== null && nclose(through.value.phase, 50 / 95, Number.EPSILON));
});

test("a short turn retains its contact phase when both angles nearly equal the contact angle", (): void => {
  const step: number = 2 ** -47; // One binary64 step at 45 degrees.
  const hit = lid().read(run(45 + step, 45 - step, block(0, 0.75, 1, 1.5)));
  assert.ok(hit.success);
  assert.equal(hit.value.phase, 0.5);
});

test("both hinge stops and independent obstacle faults are reported in request order", (): void => {
  const invalid = block(0, 1, 1, 0);
  const [bad, empty, good] = lid().batch([run(96, -1, invalid, invalid), run(96, 0), run(95, 0)]);
  assert.ok(!bad.success && !empty.success && good.success);
  assert.deepEqual(bad.errors.map((e) => e.segments),
    [["start", "drive", 0], ["end", "drive", 0], ["obstacles", 0], ["obstacles", 1]]);
  assert.deepEqual(empty.errors.map((e) => e.segments), [["start", "drive", 0]]);
  // Without a readable obstacle nothing is met on the way as asked.
  for (const { value } of [bad, empty]) assert.deepEqual(value, { type: "sweep", phase: null, part: null });
  assert.equal(good.value.phase, null);
});

function slide(ids: string[], travel: number = 4): IAutoMovieModelReader {
  return reader({
    parts: ids.map((id: string) => ({ id, shape: { type: "box" as const, width: 1, height: 1, depth: 1 } })),
    connections: ids.map((id: string) => ({
      parent: { part: null, offset: { y: id === "upper" ? 1 : -1 } }, child: { part: id },
    })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel, carries: ["upper", "lower"] }],
  });
}

test("simultaneous hits follow drawing order independently of obstacle and joint lists", (): void => {
  const a = block(2, 1, 0);
  const b = block(2, -1, 0);
  for (const ids of [["lower", "upper"], ["upper", "lower"]]) {
    const [forward, reversed, returning] = slide(ids).batch([
      run(0, 4, a, b), run(0, 4, b, a), run(4, 0, b, block(3, 1, 0)),
    ]);
    assert.ok(forward.success && reversed.success && returning.success);
    assert.equal(forward.value.part, ids[0]);
    assert.equal(reversed.value.part, ids[0]);
    assert.equal(forward.value.phase, 0.25);
    assert.equal(returning.value.phase, 0);
    assert.equal(returning.value.part, "upper");
  }
});

test("a grazing slide distinguishes the next representable positive gap", (): void => {
  const r = slide(["upper", "lower"]);
  const [touch, gap, inside] = r.batch([run(0, 4, block(2, 1, 1)),
    run(0, 4, block(2, 1, 1 + Number.EPSILON)), run(0, 4, block(2, 1, 1 - Number.EPSILON / 2))]);
  assert.ok(touch.success && gap.success && inside.success);
  assert.equal(touch.value.phase, 0.25);
  assert.equal(gap.value.phase, null);
  assert.equal(inside.value.phase, 0.25);
});

test("only the nearest obstacle in travel order limits a slide in either direction", (): void => {
  const r = slide(["upper", "lower"]);
  const obstacles = Array.from({ length: 32 }, (_, i) => block(2, 8 + i, 0));
  const near = block(1.5, 1, 0);
  const far = block(2.75, -1, 0);
  const [free, forward, reverse] = r.batch([
    run(0, 4, ...obstacles), run(0, 4, far, ...obstacles, near), run(4, 0, near, ...obstacles, far),
  ]);
  assert.ok(free.success && forward.success && reverse.success);
  assert.equal(free.value.phase, null);
  assert.equal(forward.value.part, "upper");
  assert.equal(forward.value.phase, 0.125);
  assert.equal(reverse.value.part, "lower");
  assert.equal(reverse.value.phase, 0.0625);
});

test("a skew cube meets the slider on an edge cross axis", (): void => {
  // The two unit cubes meet when their centres differ by (1, 0, 1). The slider
  // first covers 1/8 m of its 4 m stroke.
  const cube = block(1.125, 1, 1);
  const s: number = Math.sin(Math.PI / 8);
  const c: number = Math.cos(Math.PI / 8);
  cube.transform.rotation = { x: -s * s, y: -s * c, z: c * s, w: c * c };
  const hit = slide(["upper", "lower"]).read(run(0, 4, cube));
  assert.ok(hit.success && hit.value.phase !== null);
  assert.ok(nclose(hit.value.phase, 1 / 32, Number.EPSILON));
});

test("a ball meets a sliding part before a box that is met later, and gives way to an exact tie", (): void => {
  const r = slide(["lower", "upper"]);
  const shape: IAutoMoviePhysicalShape = { kind: "sphere", id: "ball", material: "wood", radius: 0.5,
    transform: block(3, 1, 0).transform };
  const [early, late, clear, tie] = r.batch([run(0, 4, block(4, -1, 0), shape), run(0, 4, shape, block(2, -1, 0)),
    run(0, 4, { ...shape, transform: block(3, 1, 2).transform }), run(0, 4, shape, block(3, -1, 0))]);
  assert.ok(early.success && late.success && clear.success && tie.success);
  // The ball's near side lies at 2.5 m, which the face half a metre ahead reaches after 2 of 4 m.
  assert.equal(early.value.part, "upper");
  assert.ok(early.value.phase !== null && nclose(early.value.phase, 0.5, 1e-6));
  assert.equal(late.value.phase, 0.25);
  assert.equal(clear.value.phase, null);
  assert.equal(tie.value.part, "lower");
});

const CUBE = { type: "box", width: 1, height: 1, depth: 1 } as const;

test("a part on two slides goes as far as both together", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower"] },
      { id: "more", kind: "slider", at: { part: null }, travel: 2, carries: ["upper"], rides: "drive" }],
  });
  const request = (x: number, y: number): IAutoMovieModelSweepRequest => ({ type: "sweep",
    start: {}, end: { drive: [4], more: [2] }, obstacles: [block(x, y, 0)] });
  const [hit, beyond, below] = r.batch([request(4, 1), request(7.5, 1), request(3, -1)]);
  assert.ok(hit.success && beyond.success && below.success);
  // The face starts at 0.5 m and has 3 of its 6 m to go.
  assert.equal(hit.value.part, "upper");
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 0.5, 1e-6));
  assert.equal(beyond.value.phase, null);
  assert.equal(below.value.part, "lower");
  assert.ok(below.value.phase !== null && nclose(below.value.phase, 0.5, 1e-6));
});

test("a lid on two hinges of one axis closes by the sum of their turns", (): void => {
  const shape = { type: "box", width: 2, depth: 2, height: 0.125 } as const;
  const at = { part: null, offset: { y: 1 }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } };
  const r = reader({
    parts: [{ id: "pin", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }, { id: "lid", shape }],
    connections: [
      { parent: { part: null, offset: { x: 10, y: 1 } }, child: { part: "pin" } },
      { parent: { part: null, offset: { y: 1 } }, child: { part: "lid", align: { y: "min", z: "min" } } },
    ],
    joints: [{ id: "drive", kind: "hinge", travel: 50, carries: ["pin"], at },
      { id: "more", kind: "hinge", travel: 45, carries: ["lid"], rides: "drive", at }],
  });
  const hit = r.read({ type: "sweep", start: { drive: [50], more: [45] }, end: {}, obstacles: [block(0, 0.75, 1, 1.5)] });
  assert.ok(hit.success);
  assert.equal(hit.value.part, "lid");
  // The same corner as for the single hinge, met at 45 of 95 degrees. A micrometre of gap at
  // 0.7 m from the axis is below 1e-4 degrees.
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 50 / 95, 1e-5));
});

test("a follower that waits for its leader is met where its table has begun to move it", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower"] },
      { id: "late", kind: "slider", at: { part: null }, travel: 2, carries: ["upper"] }],
    rig: { couplings: [{ type: "pickup", id: "wait", leader: { of: "drive" }, follower: { of: "late" },
      point: { part: "lower" }, against: { part: "upper", offset: { x: 2 } } }] },
  });
  const hit = r.read(run(0, 4, block(2.5, 1, 0)));
  assert.ok(hit.success);
  assert.equal(hit.value.part, "upper");
  // It waits for 2 m and then needs 1.5 m, so the leader stands at 3.5 of 4 m.
  assert.ok(hit.value.phase !== null && nclose(hit.value.phase, 0.875, 1e-6));
});

test("a three-metre stroke survives a common translation with four-metre spacing", () => {
  for (const x of [0, 2 ** 54, -(2 ** 54)]) {
    const at = { part: null, offset: { x } };
    const r = reader({
      parts: [{ id: "slide", shape: CUBE }],
      connections: [{ parent: at, child: { part: "slide" } }],
      joints: [{ id: "drive", kind: "slider", at, travel: 8, carries: ["slide"] }],
    });
    // Both radii on the line of travel are 1/2 m. The contact centre
    // x + 3 cannot be represented at the positive translated origin.
    const [hit, miss, back] = r.batch([
      run(0, 8, ball(x + 4, 0, 0, 0.5)),
      run(0, 8, ball(x + 4, 2, 0, 0.5)),
      run(8, 0, ball(x + 4, 0, 0, 0.5)),
    ]);
    assert.ok(hit.success && miss.success && back.success);
    assert.equal(miss.value.phase, null);
    for (const value of [hit.value, back.value]) {
      assert.equal(value.part, "slide");
      assert.ok(value.phase !== null && value.phase <= 3 / 8 && value.phase >= (3 - 1e-6) / 8);
    }
  }
});

test("a product follower crosses a two-millimetre gap between equal chord endpoints", () => {
  const r = reader({
    parts: [{ id: "slide", shape: CUBE }],
    connections: [{ parent: { part: null }, child: { part: "slide" } }],
    joints: [
      { id: "out", kind: "slider", at: { part: null }, travel: 2, carries: ["slide"] },
      { id: "a", kind: "slider", at: { part: null }, travel: 2, carries: [] },
      { id: "b", kind: "slider", at: { part: null }, travel: 2, carries: [] },
    ],
    rig: { couplings: [{
      type: "sum", id: "product", range: { least: 0, most: 0 },
      terms: [
        { coordinate: { of: "out" }, factor: 1 },
        { coordinate: { of: "a" }, factor: -1, times: { of: "b" } },
      ],
    }] },
  });
  // The centre travels from 9/8 to a maximum of 9/8 + 1/256 at t = 1/16.
  // Both cubes have half-width 1/2. The first contact is on the rising branch.
  const near = block(1 + 9 / 8 + 0.002, 0, 0);
  const far = block(1 + 9 / 8 + 0.004, 0, 0);
  const earliest = 1 / 16 - Math.sqrt(1 / 256 - 0.002 + 1e-6);
  const contact = 1 / 16 - Math.sqrt(1 / 256 - 0.002);
  for (const span of [1, 1 / 8]) {
    const request = (obstacles: readonly IAutoMoviePhysicalShape[]): IAutoMovieModelSweepRequest => ({
      type: "sweep", start: { a: [1], b: [9 / 8] },
      end: { a: [1 + span], b: [9 / 8 - span] }, obstacles,
    });
    const [miss, hit, reversed] = r.batch([request([far]), request([far, near]), request([near, far])]);
    assert.ok(miss.success && hit.success && reversed.success);
    assert.equal(miss.value.phase, null);
    assert.equal(hit.value.part, "slide");
    assert.ok(hit.value.phase !== null);
    const time = span * hit.value.phase;
    assert.ok(time >= earliest && time <= contact, String(time));
    assert.deepEqual(reversed, hit);
  }
});

test("a moving part without a collider is told and the others are swept", (): void => {
  const r = reader({
    parts: [{ id: "lower", shape: CUBE }, { id: "upper", shape: CUBE, drawn: true }],
    connections: ["lower", "upper"].map((id, i) => ({ parent: { part: null, offset: { y: 2 * i - 1 } }, child: { part: id } })),
    joints: [{ id: "drive", kind: "slider", at: { part: null }, travel: 4, carries: ["lower", "upper"] }],
  });
  const hit = r.read(run(0, 4, block(2, -1, 0)));
  assert.ok(!hit.success);
  assert.deepEqual(hit.errors.map((error) => error.segments), [["parts", 1]]);
  assert.deepEqual(hit.value, { type: "sweep", phase: 0.25, part: "lower" });
});

const THICK: number = 0.02;

/** An axis along x through a height of one metre, which lifts what lies along +z where `out` is negative. */
function axis(out: number, z: number = 0) {
  return { part: null, offset: { y: 1, z }, facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } };
}

const ROD = { type: "box", width: THICK, depth: 1, height: THICK } as const;

/** A rod of a metre that stands on its hinge at a height of one metre and turns up to a right angle. */
function rod(): IAutoMovieModelReader {
  return reader({
    parts: [{ id: "rod", shape: ROD }],
    connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "rod", align: { y: "min", z: "min" } } }],
    joints: [{ id: "drive", kind: "hinge", travel: 90, carries: ["rod"], at: axis(-1) }],
  });
}

function ball(x: number, y: number, z: number, radius: number): IAutoMoviePhysicalShape {
  return { kind: "sphere", id: "ball", material: "wood", radius, transform: block(x, y, z).transform };
}

test("a turning rod meets a ball at the third of the way where it touches, and never later", (): void => {
  // The ball rests on the upper face at 0.9 m from the hinge while the rod stands at 30 degrees.
  const [c, s, up]: readonly number[] = [Math.cos(Math.PI / 6), 0.5, THICK + 0.1];
  const hit = rod().read(run(0, 90, ball(0, 1 + 0.9 * s! + up! * c!, 0.9 * c! - up! * s!, 0.1)));
  assert.ok(hit.success && hit.value.phase !== null);
  // The rod closes in by 0.9 m times a quarter turn for each unit of phase.
  const late: number = hit.value.phase - 1 / 3;
  assert.ok(late <= 1e-9 && late >= -1e-5, `${late}`);
});

test("a folding door of two leaves is decided", (): void => {
  const door: IAutoMovieModelReader = reader({
    parts: [{ id: "near", shape: ROD }, { id: "far", shape: ROD }],
    connections: ["near", "far"].map((id, i) => ({
      parent: { part: null, offset: { y: 1, z: i } }, child: { part: id, align: { y: "min", z: "min" } },
    })),
    joints: [{ id: "drive", kind: "hinge", travel: 90, carries: ["near"], at: axis(-1) },
      { id: "more", kind: "hinge", travel: 180, carries: ["far"], rides: "drive", at: axis(1, 1) }],
  });
  // At a third of the way the near leaf rises by 30 degrees and the far one falls by as many.
  // The ball then rests on the far leaf, a quarter of a metre behind the fold.
  const [c, s, up]: readonly number[] = [Math.cos(Math.PI / 6), 0.5, THICK + 0.1];
  const request = (gap: number): IAutoMovieModelSweepRequest => ({
    type: "sweep", start: {}, end: { drive: [90], more: [180] },
    obstacles: [ball(0, 1 + s! - 0.25 * s! + up! * c! + gap, c! + 0.25 * c! + up! * s!, 0.1)],
  });
  const [hit, clear] = door.batch([request(0), request(1)]);
  assert.ok(hit.success && clear.success && hit.value.phase !== null);
  assert.equal(hit.value.part, "far");
  assert.ok(Math.abs(hit.value.phase - 1 / 3) <= 1e-4, `${hit.value.phase}`);
  assert.equal(clear.value.phase, null);
});

test("a hull far from its own origin is met by its shape, not by a box about that origin", (): void => {
  const post = (gap: number): IAutoMoviePhysicalShape => ({
    kind: "hull", id: "post", material: "wood", transform: block(2, 1, -3).transform,
    points: [-0.5, 0.5].flatMap((y) => [[-0.1, 3.5], [0.1, 3.5], [0, 3.7]].map(([x, z]) => ({ x: x!, y, z: z! + gap }))),
  });
  const [free, met] = slide(["upper", "lower"]).batch([run(0, 4, post(0.005)), run(0, 4, post(-0.005))]);
  assert.ok(free.success && met.success);
  assert.equal(free.value.phase, null);
  assert.equal(met.value.part, "upper");
  // Its corner stands at 1.9 m and the face starts at 0.5 m.
  assert.ok(met.value.phase !== null && nclose(met.value.phase, 0.35, 1e-3));
});

test("a thousand balls are met where a scan of ten thousand moments first finds them", (): void => {
  const count: number = 10_000;
  // Low-discrepancy numbers from the powers of the plastic constant of four dimensions.
  const share = (i: number, k: number): number => (0.5 + i / 1.1673039782614187 ** (k + 1)) % 1;
  const balls = Array.from({ length: 1_000 }, (_, i) => ({
    x: 0.4 * share(i, 0) - 0.2, y: 2.4 * share(i, 1) - 0.4, z: 2.4 * share(i, 2) - 0.6, r: 0.01 + 0.2 * share(i, 3),
  }));
  const results = rod().batch(balls.map(({ x, y, z, r }) => run(0, 90, ball(x, 1 + y, z, r))));
  let [hits, misses]: [number, number] = [0, 0];
  for (const [i, result] of results.entries()) {
    const { x, y, z, r } = balls[i]!;
    /** Distance of the ball to the rod at a phase, in the frame of the rod. */
    const gap = (phase: number): number => {
      const [c, s]: [number, number] = [Math.cos(phase * Math.PI / 2), Math.sin(phase * Math.PI / 2)];
      const along: number = z * c + y * s;
      const over: number = y * c - z * s;
      return Math.hypot(Math.max(0, Math.abs(x) - THICK / 2), Math.max(0, -over, over - THICK), Math.max(0, -along, along - 1)) - r;
    };
    let scan: number | null = null;
    for (let k: number = 0; k <= count && scan === null; ++k) if (gap(k / count) <= 0) scan = k / count;
    assert.ok(result.success);
    const { phase } = result.value;
    if (phase === null) {
      ++misses;
      assert.equal(scan, null, `ball ${i} is met at ${scan}`);
    } else {
      ++hits;
      assert.ok(gap(phase) <= 1e-5, `ball ${i} is ${gap(phase)} m away at ${phase}`);
      assert.ok(scan === null || phase <= scan + 1e-9, `ball ${i} is met at ${scan}, not at ${phase}`);
    }
  }
  assert.ok(hits > 100 && misses > 100, `${hits} met, ${misses} missed`);
});

test("exact box sweep yields earlier 0.05 hit over 0.1 hit, breaks equal-time ties by drawing order, and advances 20 rotating pairs accurately (NM36/NM54)", (): void => {
  // NM54: earlier hit at phase 0.05 must override a later hit at phase 0.1 regardless of obstacle order,
  // and equal-time hits follow drawing order across N vs 2N obstacles.
  const r = slide(["upper", "lower"], 10);
  // upper/lower have halfExtents 0.5 on X; travelling 0 -> 10 puts 0.05 at x = 0.5 (obstacle center at 1.5),
  // and 0.1 at x = 1.0 (obstacle center at 2.0).
  const hit01 = block(2.0, 1, 0);
  const hit005 = block(1.5, -1, 0);
  const lateFar = block(4.5, 1, 0);
  const [earlierSecond, earlierFirst, equalTie] = r.batch([
    run(0, 10, hit01, lateFar, hit005),
    run(0, 10, hit005, hit01, lateFar),
    run(0, 10, block(1.5, 1, 0), block(1.5, -1, 0)),
  ]);
  assert.ok(earlierSecond.success && earlierFirst.success && equalTie.success);
  assert.equal(earlierSecond.value.part, "lower");
  assert.ok(earlierSecond.value.phase !== null && nclose(earlierSecond.value.phase, 0.05, Number.EPSILON));
  assert.equal(earlierFirst.value.part, "lower");
  assert.ok(earlierFirst.value.phase !== null && nclose(earlierFirst.value.phase, 0.05, Number.EPSILON));
  assert.equal(equalTie.value.part, "upper");
  assert.ok(equalTie.value.phase !== null && nclose(equalTie.value.phase, 0.05, Number.EPSILON));

  // Multi-quadrant hinge sweep: earliest hit in first quadrant yields over later-quadrant obstacles.
  const sweepLid = lid();
  const nearObs = block(0, 1.375, 1, 0.25);
  const farObs = block(0, 0.5, 1, 1);
  const multi = sweepLid.read(run(95, 0, farObs, nearObs));
  assert.ok(multi.success);
  assert.equal(multi.value.part, "lid");
  assert.ok(multi.value.phase !== null && nclose(multi.value.phase, 50 / 95, Number.EPSILON));

  // NM36: 20 rotating non-box pairs through advanceSweep heap + cached per-piece rates & leaf pivot reach.
  const twentyBalls: IAutoMoviePhysicalShape[] = Array.from({ length: 20 }, (_, i) => ({
    kind: "sphere",
    id: `b_${i}`,
    material: "paper",
    radius: 0.05,
    transform: {
      position: { x: 0, y: 1.5 + i * 0.04, z: 0.85 - i * 0.02 },
      rotation: AutoMovieGeometryTransform.identity().rotation,
    },
  }));
  const swept = rod().read(run(0, 90, ...twentyBalls));
  assert.ok(swept.success);
  assert.equal(swept.value.part, "rod");
  assert.ok(swept.value.phase !== null && swept.value.phase > 0 && swept.value.phase < 1);
  // Individual earliest across the 20 balls must match the joint 20-pair sweep within SWEEP_GAP.
  let minSingle: number = Infinity;
  for (const b of twentyBalls) {
    const single = rod().read(run(0, 90, b));
    assert.ok(single.success);
    if (single.value.phase !== null && single.value.phase < minSingle)
      minSingle = single.value.phase;
  }
  assert.ok(Math.abs(swept.value.phase - minSingle) <= 1e-4);
});
