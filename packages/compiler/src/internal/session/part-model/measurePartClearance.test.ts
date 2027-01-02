import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel, AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPlacement,
  IAutoMoviePartPlay,
  IAutoMoviePartPort,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMovieRigSolid,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SLIDING_COMPILATION } from "../../test/SLIDING_COMPILATION";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { createBlockRig } from "../../test/trial/createBlockRig";
import { measurePartClearance } from "./measurePartClearance";

const FIRST: readonly [string, ...string[]] = ["r0", ...SALOON];
const SECOND: readonly [string, ...string[]] = ["r1", ...SALOON];

/** Turn one leaf of the staged door from 0 in the first half second. */
function swing(control: string, degrees: number): IAutoMovieStagingGroup {
  return {
    type: "group",
    id: `swing-${control}`,
    statements: [
      { type: "instant", id: "begin", at: { type: "second", second: 0 } },
      { type: "instant", id: "end", at: { type: "second", second: 0.5 } },
      { type: "instant", id: "last", at: { type: "second", second: 2 } },
      {
        type: "keys",
        id: "turn",
        body: "door",
        pace: { type: "keyed" },
        keys: [["begin", 0], ["end", degrees], ["last", degrees]].map(([id, value]) => ({
          at: { type: "instant", id: id as string },
          values: [{ of: control, value: value as number }],
        })),
      },
    ],
  };
}

/** Carry a cube along `+X` with 2 m/s through the wall that stands at `wall`, which it reaches after 1 s. */
function cross(
  body: string,
  wall: number,
  through: IAutoMovieVector3 = { x: 0, y: 1, z: 2.2 },
): IAutoMovieStagingGroup {
  return {
    type: "group",
    id: `cross-${body}`,
    statements: [
      { type: "instant", id: "begin", at: { type: "second", second: 0 } },
      { type: "instant", id: "finish", at: { type: "second", second: 2 } },
      {
        type: "path",
        id: "way",
        during: {
          type: "interval",
          from: { type: "instant", id: "begin" },
          to: { type: "instant", id: "finish" },
        },
        pace: { type: "keyed" },
        course: {
          type: "points",
          in: { type: "world" },
          frame: { type: "body", body },
          attitude: {
            type: "keyed",
            keys: ["begin", "finish"].map((id) => ({
              at: { type: "instant", id },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            })),
          },
          points: [["begin", wall - 2], ["finish", wall + 2]].map(([id, x]) => ({
            at: { type: "instant", id: id as string },
            place: { ...through, x: x as number },
            velocity: { x: 2, y: 0, z: 0 },
          })),
        },
      },
    ],
  };
}

function cube(id: string, model: string, x: number): IAutoMovieStagingBody {
  return {
    id,
    rig: { type: "reference", target: "part-model", id: model },
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: { x, y: 1, z: 2.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  };
}

/** The left leaf of the second door opens and a crate goes through each of the two doors. */
function scene(change: Partial<IAutoMoviePartScene> = {}): IAutoMoviePartScene {
  return {
    space: saloonRooms(),
    bodies: [
      {
        id: "door",
        rig: { type: "reference", target: "part-model", id: "saloon" },
        fixed: true,
        replaces: { path: SECOND, iterations: [] },
      },
      cube("stray", "crate", 2),
      cube("crate", "crate", 14),
    ],
    bindings: [],
    attachments: [],
    statements: [swing("left", 90), cross("stray", 4), cross("crate", 16)],
    seconds: 2,
    body: "door",
    request: { ports: ["leftTip", "rightTip"], controls: ["left", "right"] },
    ...change,
  };
}

function play(compiler: AutoMovieCompiler, input: IAutoMoviePartScene): IAutoMoviePartPlay {
  const played = compiler.parts.scene(input);
  assert.ok(played.success, JSON.stringify(played.success ? null : played.errors));
  return played.value;
}

function session(
  options?: ConstructorParameters<typeof AutoMovieCompiler>[0],
  more: readonly IAutoMoviePartModel[] = [],
): AutoMovieCompiler {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler(options);
  const models = [saloonModel(), cubeModel("crate", 0.2), cubeModel("cup", 0.05), ...more];
  assert.ok(compiler.parts.replace(models).success);
  return compiler;
}

const ALL = { path: SECOND, bodies: ["crate"], from: 0, to: 2 } as const;

/** Observe the actual proof and optionally give it only one pose. */
function watchProofs() {
  const prepare = AutoMoviePhysicsClearanceProof.prepare;
  const slacks: number[] = [];
  const poses: number[] = [];
  let limited = false;
  const spy = vi.spyOn(AutoMoviePhysicsClearanceProof, "prepare").mockImplementation(() => {
    const bind = prepare();
    return (bodies) => {
      const prove = bind(bodies);
      return (input) => {
        slacks.push(input.slack);
        const index = poses.push(0) - 1;
        return prove({
          ...input,
          most: limited ? 1 : input.most,
          place(at, out) {
            poses[index] = poses[index]! + 1;
            input.place(at, out);
          },
        });
      };
    };
  });
  return {
    slacks, poses,
    limit(value: boolean) {
      limited = value;
      slacks.length = 0;
      poses.length = 0;
    },
    [Symbol.dispose]() { spy.mockRestore(); },
  };
}

describe("parts.scene AC26 openings and clearance", () => {
  test("route conflicts follow a moved source under the space member without resolving the route again", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    for (const line of [7, 11, 7]) {
      const location = { file: "ride.ts", line, column: 4 };
      const space: IAutoMoviePartSpace = {
        type: "space", id: "track",
        ways: [{ id: "line", way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }] } }],
        places: [{
          name: "car", along: { way: "line", rest: 2 }, use: cubeModel("car", 0.2).root,
          frame: { xyz: [1, 0, 2], xyzw: [0, 0, 0, 1] }, location,
        } as unknown as IAutoMoviePartPlacement],
      };
      assert.ok(compiler.replace([{ type: "environment", id: "park", space, entries: [] }]).success);
      const answer = compiler.environment.compile("park");
      assert.ok(!answer.success);
      const conflicts = answer.errors.flatMap(({ causes }) => causes ?? []).filter(({ kind }) => kind === "conflict");
      assert.deepEqual(conflicts.map(({ segments, sources }) => ({ segments, sources })), [
        { segments: ["space", "places", 0, "along", "rest"], sources: [location] },
      ]);
    }
    assert.equal(runs.filter((name) => name === "partModel.space").length, 1);
  });

  test.each([4, 8])("a fixed rail follows its rotated frame in passage and %i clearance reads", (count) => {
    using bounds = vi.spyOn(AutoMovieGeometryPhysics, "preparePhysicalShapeBounds");
    using blockers = vi.spyOn(AutoMovieGeometryModel, "prepareOpeningBlockers");
    using compiler = session();
    const street = saloonRooms();
    const rail: IAutoMoviePartSpace = {
      type: "space", id: "track", places: [],
      ways: [{
        id: "route",
        way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0.2 }] },
        sections: [{
          id: "bar", segments: 1, finish: { color: "#808080" },
          outlines: [[{ x: -0.05, y: 0 }, { x: 0.05, y: 0 }, { x: 0.05, y: -0.1 }, { x: -0.05, y: -0.1 }]],
        }],
      }],
    };
    const answers = [];
    // Only the queried room contributes its ten wall hulls; the unrelated room is never prepared.
    const hulls = () => bounds.mock.calls.filter(([shape]) => shape.kind === "hull").length;
    const baseline = play(compiler, scene({ space: street }));
    const initial = hulls();
    try {
      const free = baseline.clearance({ ...ALL, gap: 0.05 });
      assert.ok(free.success && free.value.type === "clear");
      assert.equal(hulls() - initial, 10);
      // Querying the other room (`r0`) lazily prepares its 10 wall hulls (+10 = 20 total).
      const other = baseline.clearance({ ...ALL, path: FIRST, gap: 0.05 });
      assert.ok(other.success);
      assert.equal(hulls() - initial, 20);
      // Repeating `r1` reuses its cached opening with zero additional hull bounds.
      assert.deepEqual(baseline.clearance({ ...ALL, gap: 0.05 }), free);
      assert.equal(hulls() - initial, 20);
    } finally {
      baseline.close();
    }
    const walls = 10;
    for (const x of [16, 22, 16]) {
      const space: IAutoMoviePartSpace = {
        ...street,
        children: [...street.children!, {
          name: "ride/1", space: rail, frame: { xyz: [x, 1.05, 2.3], xyzw: [0, 1, 0, 0] },
        }],
      };
      const moved = play(compiler, scene({ space }));
      try {
        const before = hulls();
        const first = moved.clearance({ ...ALL, gap: 0.05 });
        assert.ok(first.success);
        for (let i = 1; i < count; ++i) assert.deepEqual(moved.clearance({ ...ALL, gap: 0.05 }), first);
        const prepared = hulls() - before - walls;
        const passage = compiler.parts.passage(space, SECOND, { left: 90, right: -90 });
        assert.ok(passage.success);
        const area = passage.value.reduce((sum, ring) => ring.reduce((a, [u, v], i) => {
          const [s, t] = ring[(i + 1) % ring.length]!;
          return a + (u * t - v * s) / 2;
        }, sum), 0);
        answers.push({
          prepared, pair: first.value.type === "blocked" ? first.value.pair : first.value.type,
          area: nclose(area, 0.86 * 1.2 - (x === 16 ? 0.02 : 0), 1e-9),
        });
      } finally {
        moved.close();
      }
    }
    const blocked = { prepared: 1, pair: ["crate", "ride/1/route/bar"], area: true };
    assert.deepEqual(answers, [blocked, { prepared: 1, pair: "clear", area: true }, blocked]);
    assert.deepEqual(blockers.mock.calls.map(([solids]) => solids.length), [1, 1]);
  });

  test.each([4, 8])("a rigid port carries an offset mass through %i world reads without solving again", (count) => {
    const runs: string[] = [];
    using live = session({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    using cold = session({ capacity: 0 });
    const input = scene({
      space: { type: "space", id: "bay", places: [] },
      bodies: [
        cube("crate", "crate", 14),
        { id: "cup", rig: { type: "reference", target: "part-model", id: "cup" }, fixed: false },
      ],
      statements: [cross("crate", 16)],
      body: "cup",
      request: { ports: ["back"], controls: [] },
      attachments: [{
        during: {
          type: "interval",
          from: { type: "instant", id: "cross-crate/begin" },
          to: { type: "instant", id: "cross-crate/finish" },
        },
        support: { body: "crate", port: "side" },
        base: { body: "cup", port: "back" },
      }],
    });
    const current = play(live, input);
    try {
      const baseline = play(cold, input);
      try {
        assert.ok(runs.length > 0);
        runs.length = 0;
        for (let i = 0; i < count; ++i) {
          const second = 2 * i / (count - 1);
          const world = current.world("cup", second);
          assert.deepEqual(world, baseline.world("cup", second));
          assert.ok(world.success);
          assert.equal(world.value.support, "crate");
          const [x, y, z] = world.value.frame.xyz;
          // The crate's side is at 2.1 m. The cup's centre is another half width away.
          assert.ok(nclose(x, 14 + 2 * second, 1e-6));
          assert.ok(nclose(y, 1, 1e-6));
          assert.ok(nclose(z, 2.075, 1e-6));
          assert.ok(nclose(world.value.metresPerSecond[0], 2, 1e-6));
        }
        assert.deepEqual(runs, []);
      } finally {
        baseline.close();
      }
    } finally {
      current.close();
    }
  });

  test.each([2, 4])("keeps the door assembly through %i changes of the replaced opening", (count) => {
    const runs: string[] = [];
    using live = session({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    using fresh = session({ capacity: 0 });
    for (let i = 0; i < count; ++i) {
      const path = i % 2 === 0 ? FIRST : SECOND;
      const input = scene({
        space: saloonRooms({ use: saloonModel().root }),
        bodies: [{ ...scene().bodies[0]!, replaces: { path, iterations: [] } }],
        statements: [swing("left", 90)],
      });
      const current = play(live, input);
      const cold = play(fresh, input);
      try {
        const world = current.world("door", 1);
        assert.deepEqual(world, cold.world("door", 1));
        assert.ok(world.success);
        assert.equal(world.value.frame.xyz[0], path === FIRST ? 4 : 16);
        assert.deepEqual(current.sample(0.5), cold.sample(0.5));
      } finally {
        current.close();
        cold.close();
      }
    }
    assert.equal(runs.filter((name) => name === "partModel.assembleUse").length, 1);
    assert.equal(runs.filter((name) => name === "partModel.space").length, 2);
    assert.equal(runs.filter((name) => name === "environment.layout").length, 2);
  });

  test("prefers the strict opening witness at a shared rounded bound and keeps the first equal proof", () => {
    const source = SLIDING_COMPILATION.motion;
    const body = source.bodies[0]!;
    const link = body.rig.rig.links[0]!;
    const sphere = (x: number, radius: number): IAutoMovieRigSolid => ({
      kind: "sphere", id: "ball", material: "steel", radius,
      transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const rig = { ...body.rig.rig, links: [{ ...link, solids: [sphere(0, 0.875)] }] };
    const motion = {
      ...source,
      curves: source.curves.map((curve) => curve.kind === "place"
        ? { ...curve, coefficients: new Float64Array(curve.coefficients.length) } : curve),
      bodies: [{ ...body, rig: { ...body.rig, rig } }],
    };
    // The exact gaps are 1 m and (1 - 2^-55) m. Both have the upper bound 1 m.
    const exact = { id: "exact", solids: [sphere(2, 0.125)] };
    const strict = { id: "strict", solids: [sphere(-2, 0.125 + 2 ** -55)] };
    const other = { id: "other", solids: [sphere(2, 0.125 + 2 ** -55)] };
    const ask = (rests: readonly (typeof exact)[], gap: number) => measurePartClearance(motion,
      new Map([[JSON.stringify(SECOND), { path: SECOND, body: null, rests }]]),
    )({ ...ALL, bodies: [body.id], gap });
    for (const [rests, expected] of [
      [[exact, strict], strict], [[strict, exact], strict],
      [[strict, other], strict], [[other, strict], other],
      [[exact, { ...exact, id: "same" }], exact],
    ] as const) {
      const result = ask(rests, 1.125);
      assert.ok(result.success && result.value.type === "blocked", JSON.stringify(result));
      assert.deepEqual(result.value.pair, [body.id, expected.id]);
      assert.equal(result.value.gapUpperBound, 1);
      assert.equal(result.value.gapUpperBoundExclusive, expected === exact ? undefined : true);
      assert.equal(result.value.witness[0].xyz[0], expected === strict ? -0.875 : 0.875);
    }
    const boundary = ask([exact, strict], 1);
    assert.ok(boundary.success && boundary.value.type === "blocked", JSON.stringify(boundary));
    assert.deepEqual(boundary.value.pair, [body.id, strict.id]);
    assert.equal(boundary.value.gapUpperBound, 1);
    assert.equal(boundary.value.gapUpperBoundExclusive, true);
    for (const order of [[strict, exact], [exact, strict]]) {
      const stationary = ask(order, 1);
      assert.ok(stationary.success && stationary.value.type === "blocked");
      assert.deepEqual(stationary.value.bracket, [0, 2]);
      assert.deepEqual(stationary.value.pair, [body.id, "strict"]);
      assert.equal(stationary.value.gapUpperBoundExclusive, true);
    }
    const equal = ask([exact], 1);
    assert.ok(equal.success && equal.value.type === "clear");
  });

  test.each([0, 1 / 3])("moving strict opening with transverse offset %s", (offset) => {
    const source = SLIDING_COMPILATION.motion;
    const body = source.bodies[0]!;
    const sphere = (x: number, radius: number): IAutoMovieRigSolid => ({
      kind: "sphere", id: "ball", material: "steel", radius,
      transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const rig = { ...body.rig.rig, links: [{ ...body.rig.rig.links[0]!, solids: [sphere(0, 0.875)] }] };
    const strict = { id: "strict", solids: [sphere(-2, 0.125 + 2 ** -55)] };
    const curves = offset === 0 ? source.curves.map((curve) => curve.kind === "place"
      ? { ...curve, coefficients: curve.coefficients.map((value, i) => i === 8 ? 0 : value) } : curve) : source.curves;
    const moving = measurePartClearance({ ...source, curves, bodies: [{ ...body, rig: { ...body.rig, rig } }] },
      new Map([[JSON.stringify(SECOND), { path: SECOND, body: null, rests: [strict] }]]),
    );
    const start = moving({ ...ALL, bodies: [body.id], gap: 1 });
    // At z = 1/3 the nearest centre distance is sqrt(37)/3, strictly over 2 + 2^-55.
    if (offset !== 0) {
      assert.ok(start.success && start.value.type === "clear");
      return;
    }
    assert.ok(start.success && start.value.type === "blocked");
    assert.deepEqual(start.value.bracket, [0, 0]);
    assert.equal(start.value.gapUpperBoundExclusive, true);
    const later = moving({ ...ALL, from: 1, bodies: [body.id], gap: 1 });
    assert.ok(later.success && later.value.type === "clear");
  });

  test.each([4, 8])("a play prepares each resting solid once across %i clearance questions", (count) => {
    const rig = createBlockRig({
      id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
    });
    const source = SLIDING_COMPILATION.motion;
    const body = source.bodies[0]!;
    const block = { ...rig, links: [{ ...rig.links[0]!, id: body.rig.links[0]!.id }] };
    const motion = { ...source, bodies: [{ ...body, rig: { ...body.rig, rig: block } }] };
    const solid = rig.links[0]!.solids[0]!;
    assert.equal(solid.kind, "box");
    const transform = { ...solid.transform, position: { x: 4, y: 0, z: 0 } };
    let reads = 0;
    const wall = { ...solid, get transform() { ++reads; return transform; } };
    const rests = [{ id: "wall", solids: [wall] }];
    const openings = new Map([FIRST, SECOND].map((path) =>
      [JSON.stringify(path), { body: null, path, rests }] as const));
    using bounds = vi.spyOn(AutoMovieGeometryPhysics, "preparePhysicalShapeBounds");
    const ask = measurePartClearance(motion, openings);
    const request = { ...ALL, bodies: ["block"], gap: 0.1 };
    const first = ask(request);
    assert.ok(first.success && first.value.type === "clear", JSON.stringify(first));
    assert.ok(reads > 0);
    const initial = reads;
    for (let i = 0; i < count; ++i)
      assert.deepEqual(ask({ ...request, path: i % 2 ? FIRST : SECOND }), first);
    const narrower = ask({ ...request, to: 0.5, gap: 0.00001 });
    assert.ok(narrower.success && narrower.value.type === "clear");
    assert.deepEqual(narrower.value.interval, [request.from, 0.5]);
    assert.ok(narrower.value.minimumLowerBound >= 0.00001);
    assert.deepEqual([solid, wall].map((item) =>
      bounds.mock.calls.filter(([shape]) => shape === item).length,
    ), [1, 1]);
    assert.equal(reads - initial, 0);
  });

  test("a body that stands for an opening begins in it, and its other leaf rests", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const played = play(compiler, scene());
      const door = played.world("door", 0);
      assert.ok(door.success);
      for (const [i, one] of [16, 0, 2].entries())
        assert.ok(nclose(door.value.frame.xyz[i]!, one, 1e-6), JSON.stringify(door.value));
      const read = played.sample(1);
      assert.ok(read.success);
      const { values, ports } = read.value;
      assert.ok(nclose(values.left!, 90, 1e-3) && nclose(values.right!, 0, 1e-3));
      // The hinge is at x = -0.45, and 90 degrees about +Y take +X to -Z.
      for (const [name, place] of [["leftTip", [-0.45, 1, -0.45]], ["rightTip", [0, 1, 0]]] as const)
        for (const [i, one] of place.entries())
          assert.ok(nclose(ports[name]!.xyz[i]!, one, 1e-5), `${name} ${ports[name]!.xyz.join()}`);
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("proves the gap at the open door and finds the leaf that rests in the other", () => {
    using proofs = watchProofs();
    const executed: string[] = [];
    const compiler: AutoMovieCompiler = session({
      observe: (event) => {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const played = play(compiler, scene());
      executed.length = 0;
      // The crate fills z from 2.1 to 2.3 m, and the closed right leaf ends at 2 m: they keep 0.1 m.
      const clear = played.clearance({ ...ALL, gap: 0.09 });
      assert.ok(clear.success && clear.value.type === "clear", JSON.stringify(clear));
      assert.ok(clear.value.minimumLowerBound >= 0.09 && clear.value.minimumLowerBound <= 0.1 + 1e-6);
      assert.deepEqual([clear.value.interval, clear.value.shape], [[0, 2], "proxy"]);

      const near = played.clearance({ ...ALL, gap: 0.11 });
      assert.ok(near.success && near.value.type === "blocked", JSON.stringify(near));
      assert.deepEqual(near.value.pair, ["crate", "door"]);
      assert.ok(nclose(near.value.gapUpperBound, 0.1, 1e-3));
      const [a, b] = near.value.witness;
      assert.ok(nclose(a.xyz[2], 2.1, 1e-3) && nclose(b.xyz[2], 2, 1e-3), JSON.stringify([a, b]));
      const [begin, end] = near.value.bracket;
      assert.ok(begin < 1 && end > 1 && begin > 0.8 && end < 1.2, `${begin} to ${end}`);

      // The first door is no body and its leaves rest, so the other crate goes into them.
      const hit = played.clearance({ ...ALL, path: FIRST, bodies: ["stray"], gap: 0 });
      assert.ok(hit.success && hit.value.type === "blocked", JSON.stringify(hit));
      assert.deepEqual(hit.value.pair, ["stray", FIRST.join("/")]);
      assert.ok(hit.value.gapUpperBound < 0);
      // It has not come there in the first half second.
      const before = played.clearance({ ...ALL, path: FIRST, bodies: ["stray"], to: 0.5, gap: 0.5 });
      assert.ok(before.success && before.value.type === "clear", JSON.stringify(before));

      // A miss of the padded request still proves the physical gap.
      proofs.limit(false);
      const gap = 0.1 - 1e-6;
      const even = played.clearance({ ...ALL, gap });
      assert.ok(even.success && even.value.type === "clear", JSON.stringify(even));
      assert.ok(even.value.minimumLowerBound >= gap && even.value.minimumLowerBound <= (2.2 - 2) - 0.1);
      assert.deepEqual(even.value.interval, [0, 2]);
      assert.deepEqual(proofs.slacks, [1e-3]);
      assert.deepEqual(executed, []);

      // The playback goes on without its session.
      assert.ok(compiler.parts.replace([]).success);
      compiler.close();
      assert.deepEqual(played.clearance({ ...ALL, gap: 0.09 }), clear);
      played.close();
      const closed = played.clearance({ ...ALL, gap: 0.09 });
      assert.ok(!closed.success && closed.errors[0]!.kind === "stale");
    } finally {
      compiler.close();
    }
  });

  test("measures a carried thing beside its carrier, and the wall beside the leaves", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const { bodies, statements } = scene();
      const played = play(
        compiler,
        scene({
          bodies: [
            ...bodies,
            { id: "cup", rig: { type: "reference", target: "part-model", id: "cup" }, fixed: false },
          ],
          attachments: [
            {
              during: {
                type: "interval",
                from: { type: "instant", id: "cross-crate/begin" },
                to: { type: "instant", id: "cross-crate/finish" },
              },
              support: { body: "crate", port: "side" },
              base: { body: "cup", port: "back" },
            },
          ],
          statements,
        }),
      );
      // The cup hangs at the side of the crate and reaches to z = 2.05 m, 50 mm from the closed leaf.
      const cup = played.clearance({ ...ALL, bodies: ["crate", "cup"], gap: 0.09 });
      assert.ok(cup.success && cup.value.type === "blocked", JSON.stringify(cup));
      assert.deepEqual(cup.value.pair, ["cup", "door"]);
      assert.ok(nclose(cup.value.gapUpperBound, 0.05, 1e-3));
      const alone = played.clearance({ ...ALL, bodies: ["crate"], gap: 0.09 });
      assert.ok(alone.success && alone.value.type === "clear", JSON.stringify(alone));
      played.close();

      // At z = 3 m stands the wall and no leaf.
      const beside = play(
        compiler,
        scene({ statements: [swing("left", 90), cross("crate", 16, { x: 0, y: 1, z: 3 })] }),
      );
      const wall = beside.clearance({ ...ALL, gap: 0 });
      assert.ok(wall.success && wall.value.type === "blocked", JSON.stringify(wall));
      assert.deepEqual(wall.value.pair, ["crate", SECOND.join("/")]);
      beside.close();

      // Close over the floor of the rooms, which is no part of the opening, and far below the leaves.
      const low = play(
        compiler,
        scene({ statements: [cross("crate", 16, { x: 0, y: 0.11, z: 2 })] }),
      );
      const floor = low.clearance({ ...ALL, gap: 0.05 });
      assert.ok(floor.success && floor.value.type === "clear", JSON.stringify(floor));
      low.close();
    } finally {
      compiler.close();
    }
  });

  test("replaces only the keyed obstacle in the opening and restores it after reordering", () => {
    using compiler = session();
    using fresh = session({ capacity: 0 });
    const copies = ["near/one", "far"].map((key, i) => ({
      key, frame: { xyz: [0, 0, i * 2], xyzw: [0, 0, 0, 1] } as const,
    }));
    const check = (source: AutoMovieCompiler, key: string | undefined, reversed: boolean) => {
      const space = saloonRooms({ places: [{
        name: "boxes", frame: { xyz: [4, 1, 2.2], xyzw: [0, 0, 0, 1] },
        use: {
          part: { type: "reference", target: "part-model", id: "cup" },
          copies: reversed ? [...copies].reverse() : copies,
        },
      }] });
      const { bodies, statements } = scene();
      const moved = play(source, scene({
        space,
        ...(key && {
          bodies: [...bodies, {
            id: "box", fixed: true, rig: { type: "reference", target: "part-model", id: "cup" },
            replaces: { path: ["r1", "boxes", key], iterations: [] },
          }],
          statements: [...statements, cross("box", 30)],
        }),
      }));
      try {
        return moved.clearance({ ...ALL, gap: 0.05 });
      } finally {
        moved.close();
      }
    };
    for (const [key, reversed] of [[undefined, false], ["far", true], ["near/one", true], [undefined, false]] as const) {
      const answer = check(compiler, key, reversed);
      assert.deepEqual(answer, check(fresh, key, reversed));
      assert.ok(answer.success);
      if (key === "near/one") assert.equal(answer.value.type, "clear");
      else {
        assert.equal(answer.value.type, "blocked");
        assert.deepEqual(answer.value.pair, ["crate", "r1/boxes/near/one"]);
      }
    }
  });

  test("what rests in the opening is in the way until a body stands for it", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const path: readonly [string, ...string[]] = ["r1", "box"];
      const space = saloonRooms({
        places: [
          {
            name: "box",
            frame: { xyz: [4, 1, 2.2], xyzw: [0, 0, 0, 1] },
            use: { part: { type: "reference", target: "part-model", id: "cup" } },
          },
        ],
      });
      const { bodies, statements } = scene();
      const resting = play(compiler, scene({ space }));
      const met = resting.clearance({ ...ALL, gap: 0.05 });
      assert.ok(met.success && met.value.type === "blocked", JSON.stringify(met));
      assert.deepEqual(met.value.pair, ["crate", path.join("/")]);
      resting.close();

      const away = play(
        compiler,
        scene({
          space,
          bodies: [
            ...bodies,
            {
              id: "box",
              rig: { type: "reference", target: "part-model", id: "cup" },
              fixed: true,
              replaces: { path, iterations: [] },
            },
          ],
          statements: [...statements, cross("box", 30)],
        }),
      );
      const free = away.clearance({ ...ALL, gap: 0.05 });
      assert.ok(free.success && free.value.type === "clear", JSON.stringify(free));
      away.close();
    } finally {
      compiler.close();
    }
  });

  test("a coupling of the space turns the second leaf with the first", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const joint = (name: string) => ({ thing: SECOND, joint: name });
      const played = play(
        compiler,
        scene({
          bindings: [
            {
              during: {
                type: "interval",
                from: { type: "instant", id: "swing-left/begin" },
                to: { type: "instant", id: "swing-left/last" },
              },
              prefix: "pair",
              couplings: [
                {
                  type: "table",
                  leader: joint("leftSwing"),
                  follower: joint("rightSwing"),
                  rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: -45 }],
                },
              ],
              members: [
                { joint: joint("leftSwing"), as: { type: "coordinate", coordinate: { body: "door", of: "left" } } },
                { joint: joint("rightSwing"), as: { type: "coordinate", coordinate: { body: "door", of: "right" } } },
              ],
            },
          ],
        }),
      );
      const read = played.sample(1);
      assert.ok(read.success);
      assert.ok(nclose(read.value.values.right!, -45, 1e-2), JSON.stringify(read.value.values));
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("tells of replacements and questions that name nothing", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const { bodies } = scene();
      const [door] = bodies;
      const refuse = (changed: Partial<IAutoMovieStagingBody>, more: readonly IAutoMovieStagingBody[] = []) => {
        const played = compiler.parts.scene(
          scene({ bodies: [{ ...door!, ...changed }, ...bodies.slice(1), ...more] }),
        );
        assert.ok(!played.success);
        assert.equal(played.value, null);
        return played.errors.map(({ kind }) => kind);
      };
      assert.deepEqual(refuse({ replaces: { path: ["r2", ...SALOON], iterations: [] } }), ["reference"]);
      assert.deepEqual(refuse({}, [{ ...door!, id: "double" }]), ["conflict"]);

      const played = play(compiler, scene());
      const kinds = (change: Partial<IAutoMoviePartPlay.IClearanceInput>) => {
        const asked = played.clearance({ ...ALL, gap: 0, ...change });
        assert.ok(!asked.success);
        assert.equal(asked.value, null);
        return asked.errors.map(({ kind }) => kind);
      };
      assert.deepEqual(kinds({ path: ["nowhere"] }), ["reference"]);
      assert.deepEqual(kinds({ bodies: ["ghost"] }), ["reference"]);
      assert.deepEqual(kinds({ bodies: ["door"] }), ["conflict"]);
      assert.deepEqual(kinds({ bodies: [] }), ["missing"]);
      assert.deepEqual(kinds({ from: 1, to: 1 }), ["range"]);
      assert.deepEqual(kinds({ to: 3 }), ["range"]);
      assert.deepEqual(kinds({ gap: -1 }), ["range"]);
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("a leaf that is let go returns by its spring, and the other one rests", () => {
    // 0.45 by 1.2 by 0.04 m of 600 kg/m^3 is 12.96 kg, which turns about its edge.
    const inertia: number = 12.96 * ((0.45 * 0.45 + 0.04 * 0.04) / 12 + 0.225 * 0.225);
    // At 4 rad/s and critically damped it is 60 degrees * (1 + 4 t) * exp(-4 t) after t seconds.
    const [stiffness, damping] = [16 * inertia, 8 * inertia];
    const { id, type, root } = saloonModel();
    const part = root.part as IAutoMoviePartAssembly;
    const compiler: AutoMovieCompiler = session();
    try {
      const sprung = { coordinate: { of: "leftSwing" }, stiffness, damping, friction: 0 };
      assert.ok(
        compiler.parts.update({ id, type, root: { ...root, part: { ...part, rig: { coordinates: [sprung] } } } }).success,
      );
      const at = (moment: string) => ({ type: "instant", id: moment }) as const;
      const leave: IAutoMovieStagingGroup = {
        type: "group",
        id: "leave",
        statements: [
          ...[["begin", 0], ["open", 0.5], ["last", 2]].map(([moment, second]) => ({
            type: "instant" as const,
            id: moment as string,
            at: { type: "second" as const, second: second as number },
          })),
          {
            type: "keys",
            id: "turn",
            body: "door",
            pace: { type: "keyed" },
            keys: [["begin", 0], ["open", 60]].map(([moment, value]) => ({
              at: at(moment as string),
              values: [{ of: "left", value: value as number, rate: 0 }],
            })),
          },
          {
            type: "release",
            id: "free",
            body: "door",
            joints: ["left"],
            during: { type: "interval", from: at("open"), to: at("last") },
          },
        ],
      };
      // Nothing goes through the door, because what is let go also gives way to a push.
      const played = play(compiler, scene({ statements: [leave] }));
      for (const [second, degrees] of [[0.5, 60], [0.75, 60 * 2 * 0.36787944], [1, 60 * 3 * 0.13533528], [1.5, 60 * 5 * 0.01831564]] as const) {
        const read = played.sample(second);
        assert.ok(read.success);
        const { left, right } = read.value.values;
        assert.ok(nclose(left!, degrees, 0.3), `${left} against ${degrees} at ${second} s`);
        assert.ok(nclose(right!, 0, 1e-3), `${right} at ${second} s`);
      }
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("a wheel that comes off spinning flies on by itself and is no longer part of its carrier", () => {
    const wheel: IAutoMoviePartModel = {
      type: "part-model",
      id: "wheel",
      root: {
        part: {
          type: "leaf",
          element: { shape: { type: "box", width: 0.2, height: 0.05, depth: 0.2 }, weight: { type: "measured", kg: 1 } },
          ports: { hub: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
        },
      },
    };
    // The axle turns about its +Y, which points along the +Z of the cart.
    const half: number = Math.sqrt(0.5);
    const axle: IAutoMoviePartPort = { frame: { xyz: [0, 0, 0.2], xyzw: [half, 0, 0, half] }, accepts: "both" };
    const hub: IAutoMoviePartPort = { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" };
    const cube = cubeModel("body", 0.2).root;
    const cart: IAutoMoviePartModel = {
      type: "part-model",
      id: "cart",
      root: {
        part: {
          type: "assembly",
          base: "body",
          uses: {
            body: { part: { ...(cube.part as IAutoMoviePartLeaf), ports: { axle } } },
            axle: { part: { type: "frame", ports: { bearing: hub, seat: hub } } },
          },
          joins: { spin: { type: "hinge", from: { use: "body", name: "axle" }, to: { use: "axle", name: "bearing" }, range: "endless" } },
          ports: { seat: { use: "axle", name: "seat" } },
          controls: { spin: { joint: "spin" } },
        },
      },
    };
    const compiler: AutoMovieCompiler = session(undefined, [wheel, cart]);
    try {
      const at = (moment: string) => ({ type: "instant", id: moment }) as const;
      const { bodies } = scene();
      const played = play(
        compiler,
        scene({
          bodies: [
            bodies[0]!,
            { ...bodies[2]!, id: "cart", rig: { type: "reference", target: "part-model", id: "cart" } },
            { id: "wheel", rig: { type: "reference", target: "part-model", id: "wheel" }, fixed: false },
          ],
          attachments: [
            {
              during: { type: "interval", from: at("drive/begin"), to: at("drive/loose") },
              support: { body: "cart", port: "seat" },
              base: { body: "wheel", port: "hub" },
            },
          ],
          statements: [
            {
              type: "group",
              id: "drive",
              statements: [
                ...[["begin", 0], ["loose", 0.5], ["finish", 1]].map(([moment, second]) => ({
                  type: "instant" as const,
                  id: moment as string,
                  at: { type: "second" as const, second: second as number },
                })),
                {
                  type: "path",
                  id: "way",
                  during: { type: "interval", from: at("begin"), to: at("finish") },
                  pace: { type: "keyed" },
                  course: {
                    type: "points",
                    in: { type: "world" },
                    frame: { type: "body", body: "cart" },
                    attitude: { type: "keyed", keys: ["begin", "finish"].map((moment) => ({ at: at(moment), rotation: { x: 0, y: 0, z: 0, w: 1 } })) },
                    // 2 m/s up to the release, and then it stops 0.8 m before the wall.
                    points: [["begin", 14, 2], ["loose", 15, 2], ["finish", 15, 0]].map(([moment, x, speed]) => ({
                      at: at(moment as string),
                      place: { x: x as number, y: 1.5, z: 3 },
                      velocity: { x: speed as number, y: 0, z: 0 },
                    })),
                  },
                },
                {
                  type: "keys",
                  id: "turn",
                  body: "cart",
                  pace: { type: "keyed" },
                  // Half a turn each second is pi rad/s.
                  keys: [["begin", 0], ["loose", 90], ["finish", 180]].map(([moment, value]) => ({
                    at: at(moment as string),
                    values: [{ of: "spin", value: value as number, rate: 180 }],
                  })),
                },
              ],
            },
          ],
          seconds: 1,
        }),
      );
      const near = (actual: readonly number[], expected: readonly number[], tolerance: number): void => {
        for (const [i, one] of expected.entries())
          assert.ok(nclose(actual[i]!, one, tolerance), JSON.stringify({ actual, expected }));
      };
      // The momentum of the release: 2 m/s ahead, pi rad/s about +Z, and then a fall of g t^2 / 2.
      for (const [second, side, support, drop] of [
        [0.5, "left", "cart", 0],
        [0.5, "right", undefined, 0],
        [0.9, "right", undefined, 0.4],
        [0.5, "left", "cart", 0],
        [0.5, "right", undefined, 0],
        [0.75, "left", undefined, 0.25],
      ] as const) {
        const read = played.world("wheel", second, side);
        assert.ok(read.success);
        assert.equal(read.value.support, support);
        near(read.value.frame.xyz, [14 + 2 * second, 1.5 - (9.81 * drop * drop) / 2, 3.2], 2e-3);
        near(read.value.metresPerSecond, [2, -9.81 * drop, 0], 1e-2);
        near(read.value.radiansPerSecond, [0, 0, Math.PI], 1e-2);
      }

      // The wheel goes on into the wall and the cart does not.
      const input = { path: SECOND, from: 0, to: 1, gap: 0.3 } as const;
      const alone = played.clearance({ ...input, bodies: ["cart"] });
      assert.ok(alone.success && alone.value.type === "clear", JSON.stringify(alone));
      for (const bodies of [["wheel"], ["cart", "wheel"], ["wheel", "cart"]]) {
        const both = played.clearance({ ...input, bodies });
        assert.ok(both.success && both.value.type === "blocked", JSON.stringify(both));
        assert.deepEqual(both.value.pair, ["wheel", SECOND.join("/")]);
      }
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("says why a gap stays undecided: the poses, how a solid is read, or a pair without a distance", () => {
    using proofs = watchProofs();
    // A ball of 0.1 m, 0.1 m beside an axis along +X, goes round in front of the wall. It keeps the
    // distance to the wall exactly, and a proof of so short a rest needs ever shorter spans.
    const half: number = Math.sqrt(0.5);
    const axis = (y: number) => ({ frame: { xyz: [0, y, 0], xyzw: [0, 0, -half, half] }, accepts: "both" }) as const;
    const ball: IAutoMoviePartLeaf = {
      type: "leaf",
      element: { shape: { type: "sphere", radius: 0.1 }, weight: { type: "measured", kg: 1 } },
      ports: { pivot: axis(-0.1) },
    };
    const round: IAutoMoviePartModel = {
      type: "part-model",
      id: "round",
      root: {
        part: {
          type: "assembly",
          base: "post",
          uses: { post: { part: { type: "frame", ports: { pivot: axis(0) } } }, ball: { part: ball } },
          joins: { turn: { type: "hinge", from: { use: "post", name: "pivot" }, to: { use: "ball", name: "pivot" }, range: "endless" } },
          controls: { turn: { joint: "turn" } },
        },
      },
    };
    const compiler: AutoMovieCompiler = session(undefined, [round]);
    try {
      const at = (moment: string) => ({ type: "instant", id: moment }) as const;
      // Two flat grounds far below the rooms, one of which stands for the second door.
      const ground = (
        id: string,
        change: Partial<IAutoMovieEnvironmentGroundGeometry> = {},
      ): IAutoMovieStagingBody => ({
        id,
        fixed: true,
        rig: {
          ...createBlockRig({ id, half: { x: 1, y: 1, z: 1 }, mass: null, sites: [] }),
          links: [
            {
              id: `${id}Body`,
              mass: null,
              solids: [
                {
                  kind: "terrain",
                  id: `${id}Face`,
                  material: "surface",
                  ground: {
                    kind: "ground",
                    spaceId: id,
                    surfaceId: id,
                    key: id,
                    rule: { kind: "constant", value: -9 },
                    boundary: [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }],
                    holes: [],
                    ...change,
                  },
                },
              ],
            },
          ],
        },
      });
      const played = play(
        compiler,
        scene({
          body: "round",
          request: { ports: [], controls: ["turn"] },
          bodies: [
            {
              id: "round",
              rig: { type: "reference", target: "part-model", id: "round" },
              fixed: true,
              start: { in: { type: "world" }, place: { position: { x: 3.5, y: 1, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            },
            {
              ...ground("yard"),
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            },
            { ...ground("lawn"), replaces: { path: SECOND, iterations: [] } },
            {
              ...ground("saddle", {
                // One cell of 100 m, whose rim lies 12 m deep under the wall. Inside, the triangles
                // leave the rule by up to a quarter of 28 - 20 m.
                rule: {
                  kind: "heightfield", originX: -46, originZ: -1, spacingX: 100, spacingZ: 100,
                  columns: 2, rows: 2, samples: [-14, -10, -10, -14],
                },
                boundary: [{ x: -45, z: -0.5 }, { x: 53, z: -0.5 }, { x: 53, z: 98 }, { x: -45, z: 98 }],
              }),
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            },
          ],
          statements: [
            {
              type: "group",
              id: "go",
              statements: [
                { type: "instant", id: "begin", at: { type: "second", second: 0 } },
                { type: "instant", id: "last", at: { type: "second", second: 2 } },
                {
                  type: "keys",
                  id: "turn",
                  body: "round",
                  pace: { type: "keyed" },
                  keys: [["begin", 0], ["last", 3600]].map(([moment, value]) => ({
                    at: at(moment as string),
                    values: [{ of: "turn", value: value as number, rate: 1800 }],
                  })),
                },
              ],
            },
          ],
        }),
      );
      // The wall begins at 3.9 m and the ball ends at 3.6 m throughout its rotation.
      const input = { path: FIRST, from: 0, to: 0.2 } as const;
      const close = { ...input, bodies: ["round"], gap: 0.3 - 1e-5 - 1e-9 } as const;
      proofs.limit(false);
      const certified = played.clearance(close);
      assert.ok(certified.success && certified.value.type === "clear", JSON.stringify(certified));
      assert.ok(certified.value.minimumLowerBound >= close.gap && certified.value.minimumLowerBound <= 0.3);
      assert.deepEqual(certified.value.interval, [0, 0.2]);
      assert.deepEqual(proofs.slacks, [1e-3]);
      proofs.limit(true);
      const spent = played.clearance(close);
      assert.ok(!spent.success && spent.value !== null, JSON.stringify(spent));
      assert.deepEqual([spent.value.type, spent.value.reason], ["undecided", "budget"]);
      assert.deepEqual(proofs.poses, [1]);
      proofs.limit(false);
      assert.deepEqual(played.clearance(close), certified);
      const wide = played.clearance({ ...input, bodies: ["round"], gap: 0.29 });
      assert.ok(wide.success && wide.value.type === "clear", JSON.stringify(wide));

      // The saddle lies still 12 m under the wall, and its triangles are known to 2 m. So no number of
      // poses decides a gap within that.
      const vague = played.clearance({ ...input, bodies: ["saddle"], gap: 12 });
      assert.ok(!vague.success && vague.value !== null, JSON.stringify(vague));
      assert.deepEqual([vague.value.type, vague.value.reason], ["undecided", "unresolved"]);
      const middle = played.clearance({ ...input, from: 0.9, to: 1.1, bodies: ["saddle"], gap: 12 });
      assert.ok(!middle.success && middle.value !== null, JSON.stringify(middle));
      const { type, reason, bracket } = middle.value;
      assert.deepEqual([type, reason], ["undecided", "unresolved"]);
      assert.ok(bracket[0] < 1 && bracket[1] > 1, bracket.join());
      const below = played.clearance({ ...input, bodies: ["saddle"], gap: 9 });
      assert.ok(below.success && below.value.type === "clear", JSON.stringify(below));

      const lost = played.clearance({ ...input, path: SECOND, bodies: ["yard"], gap: 0 });
      assert.ok(!lost.success && lost.value !== null, JSON.stringify(lost));
      assert.deepEqual([lost.value.type, lost.value.reason, lost.value.bracket], ["undecided", "unsupported", [0, 0.2]]);
      assert.deepEqual(lost.errors.map(({ kind }) => kind), ["unsupported"]);
      played.close();
    } finally {
      compiler.close();
    }
  });

  test("the detail of the picture changes no movement and no gap", () => {
    const compiler: AutoMovieCompiler = session();
    try {
      const [low, high] = (["low", "high"] as const).map((detail) => {
        const played = play(compiler, scene({ space: saloonRooms({ use: { detail } }) }));
        const answers = [
          played.sample(0.3),
          played.clearance({ ...ALL, gap: 0.11 }),
          played.clearance({ ...ALL, path: FIRST, bodies: ["stray"], gap: 0 }),
        ];
        played.close();
        return answers;
      });
      assert.deepEqual(low, high);
    } finally {
      compiler.close();
    }
  });
});
