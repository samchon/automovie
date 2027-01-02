import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieStaging,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { AutoMoviePhysicsFluidWaves } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { prepareEnvironmentWaves } from "../session/prepareEnvironmentWaves";
import { resolveStagingWater } from "./resolveStagingWater";

const STILL = { x: 0, y: 0, z: 0 };
const QUARTER = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const FINISH = { color: "#225588", roughness: 0.5 };
const MEDIUM = { absorption: 1, scattering: 0.1, anisotropy: 0 };
const RIG = createBlockRig({
  id: "float", half: { x: 0.25, y: 0.25, z: 0.25 }, mass: 62.5, sites: [],
});
type Waves = IAutoMovieStagingInfluenceFluid["waves"];

function pool(turned: boolean, waves?: Waves, depth: number = 2): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment", id: "yard", entries: [{
      type: "place", id: "bank",
      ...(turned && { place: { offset: { x: 2, y: 0, z: 6 }, turn: QUARTER } }),
      content: {
        type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish: FINISH,
        relief: { type: "plane", height: 1 },
        water: [{
          id: "pool", height: 1, depth, grade: { cut: 1, fill: 1 }, finish: FINISH,
          outline: { type: "rectangle", x: 3, z: 1.5, width: 2, depth: 1 },
          medium: MEDIUM, ...(waves && { waves }),
        }],
      },
    }],
  };
}

function buoyTrial(
  position: IAutoMovieVector3,
  law: Pick<IAutoMovieStagingInfluenceFluid, "surface" | "water" | "waves"> | null,
): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: "trial", end: atMoment("finish"),
    bodies: [placeBody("buoy", RIG, { place: { position, rotation: TRIAL_ORIGIN.rotation } })],
    statements: [
      momentAt("start", 0), momentAt("finish", 0.25),
      ...(law ? [{
        type: "influence" as const, id: "float", when: spanOf(atMoment("start"), atMoment("finish")),
        law: {
          type: "fluid" as const, on: { bodies: ["buoy"] }, density: 1000,
          flow: STILL, viscosity: 0.001, bounded: true, ...law,
        },
      }] : []),
    ],
  };
}

function sample(
  compiler: AutoMovieCompiler,
  position: IAutoMovieVector3,
  law: Pick<IAutoMovieStagingInfluenceFluid, "surface" | "water" | "waves"> | null,
  second: number = 0.1,
) {
  const motion = compiler.staging.motion({ staging: buoyTrial(position, law) });
  assert.ok(motion.success, JSON.stringify(motion.success || motion.errors));
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
  assert.ok(player.success);
  const buoy = player.value.read({ second, side: "left", rates: true }).bodies[0]!;
  assert.equal(buoy.type, "present");
  return buoy.frames;
}

const SELECTED = {
  surface: { type: "world" }, water: { environment: "yard", path: ["bank", "water", "pool"] },
} as const;

test("a retained water motion follows its environment through a turn, a missing pool and undo", () => {
  const events: string[] = [];
  using session = new AutoMovieCompiler({
    observe({ name, type }) {
      if (type === "execute" || type === "service") events.push(name);
    },
  });
  const trial = buoyTrial({ x: 4, y: 0, z: 2.8 }, SELECTED);
  const key = { staging: trial.id };
  const spare = { ...pool(false), id: "elsewhere" };
  const observe = (compiler: AutoMovieCompiler) => {
    const yard = compiler.environment.compile("yard");
    assert.ok(yard.success);
    const motion = compiler.staging.motion(key);
    return { key: yard.value.key, warnings: yard.warnings, motion };
  };
  const heights: number[] = [];
  const retained: (() => void)[] = [];
  for (const state of ["dry", "wet", "absent", "dry"] as const) {
    const yard = state === "absent" ? { ...pool(false), entries: [] } : pool(state === "wet");
    events.length = 0;
    assert.ok(session.replace([yard, spare, trial]).success);
    const current = observe(session);
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.replace(structuredClone([yard, spare, trial])).success);
    assert.deepEqual(current, observe(fresh));
    for (const name of ["environment.layout", "stagingCompilation.playedContent", "stagingCompilation.motion"])
      assert.ok(events.filter((event) => event === name).length <= 1, name);
    if (state === "absent") {
      assert.ok(!current.motion.success);
      assert.ok(current.motion.errors.some((error) => error.reason.includes("pool")));
    } else {
      assert.ok(current.motion.success);
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: current.motion.value });
      assert.ok(player.success);
      const read = () => {
        const body = player.value.read({ second: 0.1, side: "left", rates: true }).bodies[0]!;
        assert.equal(body.type, "present");
        return body.frames[1]!;
      };
      const y = read();
      heights.push(y);
      retained.push(() => assert.equal(read(), y));
    }
    assert.ok(session.update({ ...spare, entries: [] }).success);
    events.length = 0;
    assert.deepEqual(observe(session), current);
    assert.deepEqual(events, []);
  }
  const falling = -9.80665 * 0.1 ** 2 / 2;
  assert.ok(Math.abs(heights[0]! - falling) < 1e-12);
  assert.ok(heights[1]! > falling + 0.05);
  assert.equal(heights[2], heights[0]);
  for (const read of retained) read();
});

test("keeps buoyancy inside the selected pool and above its fixed bed", () => {
  using compiler = new AutoMovieCompiler();
  const wet: boolean[][] = [];
  const rises: number[][] = [];
  for (const [turned, depth] of [[false, 2], [true, 2], [true, 4], [false, 2]] as const) {
    assert.ok(compiler.replace([pool(turned, undefined, depth)]).success);
    const positions = [{ x: 4, y: 0, z: 2 }, { x: 4, y: -2, z: 2 }, { x: 4, y: 0, z: 2.8 }];
    const delta = positions.map((point) => {
      const dry = sample(compiler, point, {
        surface: { type: "offset", from: { type: "world" },
          by: { position: { x: 0, y: -10, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      });
      const uninfluenced = sample(compiler, point, null);
      // Without an explicit fluid influence, pure animation keeps the body stationary at its start height.
      assert.ok(Math.abs(uninfluenced[1]! - point.y) <= 1e-12);
      // With an explicit fluid influence above the surface, the physics influence path falls ballistically.
      assert.ok(Math.abs(dry[1]! - (point.y - 9.80665 * 0.1 * 0.1 / 2)) < 1e-12);
      const buoy = sample(compiler, point, SELECTED);
      assert.ok(dry[1]! < point.y);
      return buoy[1]! - dry[1]!;
    });
    rises.push(delta);
    wet.push(delta.map((lift) => lift > 0.05));
  }
  assert.deepEqual(wet, [
    [true, false, false], [true, false, true], [true, true, true], [true, false, false],
  ], JSON.stringify(rises));
  for (const row of rises)
    for (const lift of row) assert.ok(lift === 0 || lift > 0.05, JSON.stringify(rises));
  assert.deepEqual(rises[3], rises[0]);
});

// A public route may return an enclosure for an unresolved displaced maximum.
// Compare both bounds, never treat a point sample as a proof of the maximum.
function depthBounds(
  query: ReturnType<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>,
  points: IAutoMovieEnvironmentRouteGraph.ISection["points"],
  second: number,
) {
  const section: IAutoMovieEnvironmentRouteGraph.ISection = {
    kind: "level", width: 1, height: null, surfaceId: null, spaceId: "bay",
    availableStart: null, points,
  };
  try {
    const depth = query.fluidDepth(section, {
      from: "a", to: "b", connectorId: "ford", fixtureId: null, length: 0.002, sections: [section],
    }, second);
    assert.ok(depth !== null);
    return { lower: depth, upper: depth };
  } catch (error) {
    if (!(error instanceof Error && "lower" in error && typeof error.lower === "number" &&
        "upper" in error && typeof error.upper === "number")) throw error;
    return { lower: error.lower, upper: error.upper };
  }
}

for (const waves of [
  { type: "gerstner", level: 0.375, waves: [{
    amplitude: 0.125, length: 2, direction: { x: 1, y: 0, z: 0 }, steepness: 0.5, phase: 90,
  }] },
  { type: "sea", seed: "bay", wind: { x: 4, y: 0, z: 0 }, shortest: 2, count: 16,
    choppiness: 0.5, level: 0.375 },
] as const) {
  test("matches displaced " + waves.type + " buoyancy, camera and crossing depths", () => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.replace([pool(true, waves)]).success);
    const point = { x: 4, y: 1.375, z: 2 };
    const frame = { position: { x: 2, y: 0, z: 6 }, rotation: QUARTER };
    const manual = sample(compiler, point, {
      surface: { type: "offset", from: { type: "world" },
        by: { ...frame, position: { ...frame.position, y: 1.375 } } },
      waves: { ...waves, level: 0 },
    });
    assert.deepEqual(sample(compiler, point, SELECTED), manual);
    assert.notDeepEqual(manual, sample(compiler, point, null));
    const prepared = AutoMoviePhysicsFluidWaves.prepare(waves, 9.80665);
    assert.ok(prepared.success);
    const query = AutoMovieGeometryEnvironment.prepareWaterQuery({
      waters: [turnedPool(waves)], prepareWaves: prepareEnvironmentWaves,
    });
    for (const second of [0, 0.1, 0.625, 0]) {
      const particle: IAutoMovieVector3 = prepared.value.particle(4, 2, second);
      const x: number = 2 + particle.z;
      const z: number = 6 - particle.x;
      const read = prepared.value.frame(second);
      const surface = query.surfaceAt(x, z, second);
      assert.ok(surface);
      assert.ok(Math.abs(surface.level - (1 + particle.y)) < 0.0001);
      assert.ok(Math.abs(surface.level - (1 + read(6 - z, x - 2).height)) < 0.0001,
        JSON.stringify({ x, z, second, particle, surface }));
      assert.deepEqual(query.mediumAt({ x, y: 0, z }, second), MEDIUM);
      assert.equal(query.mediumAt({ x, y: -2, z }, second), null);
      assert.equal(query.mediumAt({ x: x + 3, y: 0, z }, second), null);
      const a: IAutoMovieVector3 = { x, y: 0, z: z - 0.001 };
      const b: IAutoMovieVector3 = { x, y: 0, z: z + 0.001 };
      const sampled: number = Math.max(...Array.from({ length: 33 }, (_, i) =>
        1 + read(6 - (a.z + i * (b.z - a.z) / 32), x - 2).height));
      for (const points of [[a, b], [b, a]] as const) {
        const { lower, upper } = depthBounds(query, points, second);
        assert.ok(lower <= upper && upper - lower < 0.005 &&
          lower <= sampled + 0.0001 && sampled <= upper + 0.0001,
        JSON.stringify({ lower, upper, sampled, second }));
      }
    }
    assert.equal(query.wavesPreparedCount, 1);
    assert.deepEqual(query.faults, []);
  });
}

test("tells a sea that would fold once, and moves the body as the sea of the told choppiness does", () => {
  const rough = {
    type: "sea", seed: "bay", wind: { x: 4, y: 0, z: 0 }, shortest: 0.1, count: 32, choppiness: 1, level: 0.375,
  } as const;
  const limit = AutoMoviePhysicsFluidWaves.prepare(rough, 9.80665).warnings?.[0]?.feasible?.maximum;
  assert.ok(typeof limit === "number" && limit > 0 && limit < 1, String(limit));
  using compiler = new AutoMovieCompiler();
  const point = { x: 4, y: 1.375, z: 2 };
  const float = (waves: Waves) => {
    assert.ok(compiler.replace([pool(false, waves)]).success);
    const { warnings = [] } = compiler.staging.motion({ staging: buoyTrial(point, SELECTED) });
    return {
      told: warnings.filter(({ reason }) => reason.includes("fold over")).length,
      frames: sample(compiler, point, SELECTED),
    };
  };
  const limited = float(rough);
  const stated = float({ ...rough, choppiness: limit });
  assert.deepEqual([limited.told, stated.told], [1, 0]);
  assert.deepEqual(limited.frames, stated.frames);
});

test.each([2, 4])("admits the waves of one water once for %i statements, and refuses them once without gravity", (count) => {
  let admitted: number = 0;
  let environments: number = 0;
  const waves = {
    type: "gerstner" as const, level: 0.375, waves: [{
      length: 2, direction: { x: 1, y: 0, z: 0 }, steepness: 0.5,
      get amplitude(): number {
        ++admitted;
        return 0.125;
      },
    }],
  };
  const trial = buoyTrial(STILL, SELECTED);
  const float = trial.statements.at(-1);
  assert.ok(float?.type === "influence");
  const statements = Array.from({ length: count }, (_, i) => ({ ...float, id: `float-${i}` }));
  const resolve = (staging: IAutoMovieStaging) => resolveStagingWater(staging, () => {
    ++environments;
    return { success: true, value: [turnedPool(waves)] };
  });
  /** The world height of each surface, and whether it moves. */
  const surfaces = (staging: IAutoMovieStaging | null) => staging?.statements.map((statement) => {
    assert.ok(statement.type === "influence" && statement.law.type === "fluid");
    const { surface, waves: moving } = statement.law;
    assert.ok(surface.type === "offset");
    return [surface.by.position.y, moving !== undefined];
  });

  const together = resolve({ ...trial, statements });
  assert.ok(together.success);
  assert.deepEqual([admitted, environments], [1, 1]);
  assert.deepEqual(surfaces(together.value), statements.map(() => [1.375, true]));
  // A staging for each statement admits the same waves as often as there are statements.
  for (const statement of statements) assert.ok(resolve({ ...trial, statements: [statement] }).success);
  assert.deepEqual([admitted, environments], [1 + count, 1 + count]);

  const weightless = resolve({ ...trial, gravity: STILL, statements });
  assert.ok(!weightless.success);
  assert.deepEqual(weightless.errors.map(({ segments, value }) => [segments, value]), [[["gravity"], 0]]);
  // Waves that nobody can run leave the water at its rest level.
  assert.deepEqual(surfaces(weightless.value), statements.map(() => [1, false]));
});

/** The pool of a turned bank as the environment compiles it. */
function turnedPool(
  waves: NonNullable<Waves>,
): Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]["waters"][number] {
  return {
    id: "yard/bank/water/pool", path: SELECTED.water.path, restLevel: 1,
    frame: { position: { x: 2, y: 0, z: 6 }, rotation: QUARTER },
    levelAnchor: { x: 2, y: 1, z: 6 }, regionSpaceId: null, unbounded: false,
    bedDepth: 2, waves, medium: MEDIUM,
    outline: [{ x: 3, y: 1.5 }, { x: 5, y: 1.5 }, { x: 5, y: 2.5 }, { x: 3, y: 2.5 }],
    bounds: { min: { x: 3.5, y: -1, z: 1 }, max: { x: 4.5, y: 1, z: 3 } },
  };
}
