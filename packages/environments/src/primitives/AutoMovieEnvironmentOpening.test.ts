import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlace,
  IAutoMovieEnvironmentRoom,
  IAutoMovieSpaceLayer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { afterAll, describe, test } from "vitest";

import { AutoMovieEnvironmentOpening } from "./AutoMovieEnvironmentOpening";

type Opening = AutoMovieEnvironmentOpening.IBetweenRooms;

const open = (): AutoMovieCompiler =>
  new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
const compiler: AutoMovieCompiler = open();
afterAll(() => compiler.close());

/** Rooms in a row, each sharing one wall with the next, and one that touches none. */
const ROW: readonly IAutoMovieEnvironmentRoom[] = [
  { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
  { id: "study", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
  { id: "annex", outline: { type: "rectangle", x: 8, z: 0, width: 4, depth: 4 } },
  { id: "shed", outline: { type: "rectangle", x: 20, z: 0, width: 4, depth: 4 } },
];

/** An L-shaped room whose notch a smaller one fills, so they share two walls. */
const NOTCH: readonly IAutoMovieEnvironmentRoom[] = [
  {
    id: "loft",
    outline: {
      type: "polygon",
      vertices: [
        { x: 0, z: 0 },
        { x: 6, z: 0 },
        { x: 6, z: 2 },
        { x: 4, z: 2 },
        { x: 4, z: 5 },
        { x: 0, z: 5 },
      ],
    },
  },
  { id: "store", outline: { type: "rectangle", x: 4, z: 2, width: 2, depth: 3 } },
];

/** 1 m by 2 m in the middle of a wall 4 m long. */
const DOOR: Opening = {
  id: "door",
  kind: "passage",
  from: "hall",
  to: "study",
  width: 1,
  height: 2,
};

function compile(
  openings: readonly Opening[],
  options: {
    rooms?: readonly IAutoMovieEnvironmentRoom[];
    level?: string;
    place?: IAutoMovieEnvironmentPlace;
    session?: AutoMovieCompiler;
  } = {},
) {
  const level: IAutoMovieEnvironmentLevel = {
    id: options.level ?? "ground",
    height: 2.75,
    rooms: options.rooms ?? ROW,
    openings: openings.map(AutoMovieEnvironmentOpening.betweenRooms),
  };
  return (options.session ?? compiler).environment.compile({
    type: "environment",
    id: "town",
    entries: [
      {
        id: "house",
        type: "place",
        ...(options.place && { place: options.place }),
        content: {
          type: "building",
          levels: [level],
          wallThickness: 0.25,
          slabThickness: 0.25,
          finish: { color: "#c1b7a5", metallic: 0, roughness: 0.5 },
        },
      },
    ],
  });
}

function stand(...props: Parameters<typeof compile>): IAutoMovieCompiledEnvironment {
  const result = compile(...props);
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  return result.value;
}

function layer(
  environment: IAutoMovieCompiledEnvironment,
  session: AutoMovieCompiler = compiler,
): IAutoMovieSpaceLayer {
  const layers = session.environment.spaceLayers(environment);
  assert.ok(layers.value?.[0]);
  return layers.value[0];
}

/** Left, right, bottom and top of a cut in the frame of its wall. */
function cut(space: IAutoMovieSpaceLayer, id: string): number[] {
  const { outline } = space.openings.find((row) => row.id === id)!.profile!;
  const xs: number[] = outline.map(({ x }) => x);
  const ys: number[] = outline.map(({ y }) => y);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}

/** Position of an opening's foot and the direction from `from` to `to`. */
function frame(environment: IAutoMovieCompiledEnvironment): number[] {
  const anchor = compiler.environment.anchor({
    environment,
    path: ["house", "ground", "door"],
  });
  assert.ok(anchor.success);
  const { position: p, rotation: q } = anchor.value.frame;
  return [
    p.x,
    p.y,
    p.z,
    2 * (q.x * q.z + q.w * q.y),
    2 * (q.y * q.z - q.w * q.x),
    1 - 2 * (q.x * q.x + q.y * q.y),
  ];
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries())
    assert.ok(nclose(actual[i]!, value, 1e-9), `${actual} is not ${expected}`);
}

describe("AutoMovieEnvironmentOpening.betweenRooms", (): void => {
  test("joins two rooms of a row and two rooms that meet round a corner", (): void => {
    const row: IAutoMovieSpaceLayer = layer(stand([DOOR]));
    near(cut(row, "ground/door"), [1.5, 2.5, 0, 2]);
    assert.deepEqual(
      row.connectors.map(({ id, spaces }) => [id, spaces]),
      [["ground/door", ["ground/hall", "ground/study"]]],
    );
    assert.equal(row.openings[0]!.fill, null);

    const hatch: Opening = {
      id: "hatch",
      kind: "hatch",
      from: "loft",
      to: "store",
      width: 1.5,
      height: 1,
    };
    const through = (edge: Opening["edge"]): IAutoMovieSpaceLayer =>
      layer(stand([{ ...hatch, edge }], { rooms: NOTCH, level: "upper" }));
    // The shared walls are 2 m and 3 m long, and the opening stands in the middle.
    const short = through({ from: { x: 4, z: 2 }, to: { x: 6, z: 2 } });
    const long = through({ from: { x: 4, z: 2 }, to: { x: 4, z: 5 } });
    near(cut(short, "upper/hatch"), [0.25, 1.75, 0, 1]);
    near(cut(long, "upper/hatch"), [0.75, 2.25, 0, 1]);
    assert.deepEqual(short.connectors[0]!.spaces, ["upper/loft", "upper/store"]);

    const vague = compile([hatch], { rooms: NOTCH, level: "upper" });
    assert.deepEqual(
      vague.success ? [] : vague.errors.map(({ path }) => path),
      ["$.entries.house.content.levels.upper.openings.hatch.wall"],
    );
  });

  test("gives each input its own effect", (): void => {
    const read = (change: Partial<Opening>): IAutoMovieSpaceLayer =>
      layer(stand([{ ...DOOR, ...change }]));
    near(cut(read({ width: 2 }), "ground/door"), [1, 3, 0, 2]);
    near(cut(read({ height: 1 }), "ground/door"), [1.5, 2.5, 0, 1]);
    near(cut(read({ along: { offset: 0.5 } }), "ground/door"), [2, 3, 0, 2]);
    // The other room sees the same wall from behind, so the shift mirrors.
    const behind = read({ from: "study", to: "hall", along: { offset: 0.5 } });
    near(cut(behind, "ground/door"), [1, 2, 0, 2]);
    assert.deepEqual(behind.connectors[0]!.spaces, ["ground/study", "ground/hall"]);

    const raised = read({ sill: 0.5, height: 1 });
    near(cut(raised, "ground/door"), [1.5, 2.5, 0.5, 1.5]);
    assert.deepEqual(raised.connectors, []);

    const gable = read({
      outline: [
        { x: -0.5, y: 0 },
        { x: 0.5, y: 0 },
        { x: 0, y: 1.5 },
      ],
    });
    near(cut(gable, "ground/door"), [1.5, 2.5, 0, 1.5]);
    assert.equal(gable.openings[0]!.profile!.outline.length, 3);

    const named = read({ id: "arch", kind: "arch" });
    assert.deepEqual(
      named.openings.map(({ id, kind }) => [id, kind]),
      [["ground/arch", "arch"]],
    );
  });

  test("keeps its names and its place in the wall when the building moves and turns", (): void => {
    const rest: IAutoMovieCompiledEnvironment = stand([DOOR]);
    const moved: IAutoMovieCompiledEnvironment = stand([DOOR], {
      place: {
        offset: { x: 10, y: 1, z: -3 },
        turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      },
    });
    assert.deepEqual(layer(moved).openings, layer(rest).openings);
    assert.deepEqual(layer(moved).connectors, layer(rest).connectors);
    near(frame(rest), [4, 0, 2, 1, 0, 0]);
    // A quarter turn about +Y sends (x, z) to (z, -x).
    near(frame(moved), [12, 1, -7, 0, 0, -1]);
  });

  test("reports an opening without a wall and one wider than its wall beside a sound one", (): void => {
    const faulty: readonly Opening[] = [
      DOOR,
      { ...DOOR, id: "gap", to: "shed" },
      { ...DOOR, id: "wide", from: "study", to: "annex", width: 5 },
    ];
    const sound: IAutoMovieSpaceLayer = layer(stand([DOOR]));
    const read = (session: AutoMovieCompiler) => {
      const result = compile(faulty, { session });
      assert.ok(!result.success && result.value !== null);
      return {
        errors: result.errors.map(({ path, reason }) => [path, reason]),
        space: layer(result.value, session),
      };
    };

    const kept = read(compiler);
    const at: string = "$.entries.house.content.levels.ground.openings";
    assert.deepEqual(kept.errors, [
      [
        `${at}.gap.wall`,
        "Name exactly one straight wall, or the ends of one chain of them",
      ],
      [`${at}.wide`, "Opening exceeds wall by 0.5 m"],
    ]);
    assert.deepEqual(
      kept.space.openings.map(({ id }) => id),
      ["ground/door", "ground/wide"],
    );
    near(cut(kept.space, "ground/door"), cut(sound, "ground/door"));
    near(cut(kept.space, "ground/wide"), [0, 4, 0, 2]);

    const session: AutoMovieCompiler = open();
    try {
      const fresh = read(session);
      assert.deepEqual(fresh.errors, kept.errors);
      assert.deepEqual(fresh.space.openings, kept.space.openings);
    } finally {
      session.close();
    }
  });
});
