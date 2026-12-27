import { nclose } from "@automovie/config";
import type {
  IAutoMoviePartPlay,
  IAutoMoviePartScene,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";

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

function session(options?: ConstructorParameters<typeof AutoMovieCompiler>[0]): AutoMovieCompiler {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler(options);
  assert.ok(
    compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2), cubeModel("cup", 0.05)]).success,
  );
  return compiler;
}

const ALL = { path: SECOND, bodies: ["crate"], from: 0, to: 2 } as const;

describe("parts.scene AC26 openings and clearance", () => {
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

      // A micrometre below the distance that is kept, the proof can neither show nor refute the gap.
      const even = played.clearance({ ...ALL, gap: 0.1 - 1e-6 });
      assert.ok(!even.success && even.value !== null, JSON.stringify(even));
      const { type, reason, bracket } = even.value;
      assert.deepEqual([type, reason], ["undecided", "unresolved"]);
      assert.ok(bracket[0] < 1 && bracket[1] > 1, bracket.join());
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
