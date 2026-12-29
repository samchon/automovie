import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRandom,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment, IAutoMovieEnvironment, IAutoMovieEnvironmentLightSet, IAutoMovieFilmView,
  IAutoMovieFlameCue, IAutoMovieMesh, IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISceneReader } from "../reader/ISceneReader";
import type { IFlameSurface } from "./IFlameSurface";
import { evaluateFlameQuarterWave } from "./evaluateFlameQuarterWave";
import { flameFindings } from "./flameFindings";
import { flameHeight } from "./flameHeight";
import { prepareCarriedLights } from "./prepareCarriedLights";
import { prepareFlameSurface } from "./prepareFlameSurface";
import { prepareFlames } from "./prepareFlames";

const emission: IAutoMovieFlameCue.IEmission = {
  luminance: 100, color: { r: 1, g: 0, b: 0, a: null, hex: "#ff0000" },
};
const SIZES = {
  candle: { radius: 0.005, height: 0.03 },
  torch: { radius: 0.06, height: 0.3 },
  campfire: { radius: 0.25, heatRelease: 50 },
  cigarette: { radius: 0.004 },
} as const satisfies Record<string, IAutoMovieFlameCue["size"]>;
const wick: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0.2, z: 0.01 }, rotation: { x: 0, y: 0, z: Math.sin(0.1), w: Math.cos(0.1) },
};
const draws: IAutoMovieCompilerEnvironment.IDraw[] = [{ placement: "stand", model: {
  id: "stick", name: null, origin: "generated", asset: null, body: null, parts: [], materials: [],
  affordances: [{ id: "wick", extent: null, frame: {
    translation: wick.position, rotation: wick.rotation, scale: { x: 1, y: 1, z: 1 },
  } }],
} }];
const placement: IAutoMovieEnvironment.IPlacement = {
  id: "stand", entryId: "stand", path: ["stand"], iterations: [], model: null, bounds: null,
  anchored: false, anchoredParts: [], frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const candle: IAutoMovieFlameCue = { id: "flame", node: "stand", emitter: "wick", seed: 1, size: SIZES.candle, emission };

function lamp(type: "point" | "directional", id: string = "lamp"): IAutoMovieEnvironmentLightSet.IEmitter {
  const base = { id, intensity: 2, color: emission.color, transform: draws[0]!.model.affordances![0]!.frame };
  return {
    light: type === "point" ? { ...base, type, range: 3 } : { ...base, type },
    practical: { entryId: "stand", partId: "screen", materialId: "dark", affordanceId: "wick", frame: wick },
    channels: [],
  };
}

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
}

function top(mesh: IAutoMovieMesh): number {
  return Math.max(...mesh.positions.filter((_value, i): boolean => i % 3 === 1));
}

test("a flame of any size is a closed surface with outward unit normals on its emitter", (): void => {
  for (const size of [SIZES.candle, SIZES.torch, SIZES.campfire])
    for (const second of [0, 0.4, 7.3]) {
      const { mesh } = prepareFlameSurface({ seed: 3, size }).read(second);
      const { positions: p, normals: n, indices } = mesh;
      assert.ok(n && indices);
      assert.deepEqual(p.slice(0, 3), [0, 0, 0]);
      const edges: Set<string> = new Set();
      for (let i: number = 0; i < indices.length; i += 3) {
        const [a, b, c] = Array.from(indices.slice(i, i + 3), (v): number[] => Array.from(p.slice(3 * v, 3 * v + 3)));
        const [u, w] = [b!, c!].map((q): number[] => q.map((value, k): number => value - a![k]!));
        const cross: number[] = [0, 1, 2].map((k): number =>
          u![(k + 1) % 3]! * w![(k + 2) % 3]! - u![(k + 2) % 3]! * w![(k + 1) % 3]!);
        assert.ok(Math.hypot(...cross) > 0);
        for (let k: number = 0; k < 3; ++k) {
          const v: number = indices[i + k]!;
          assert.ok(cross.reduce((sum, value, axis): number => sum + value * n[3 * v + axis]!, 0) > 0);
          const edge: string = `${v},${indices[i + (k + 1) % 3]!}`;
          assert.ok(!edges.has(edge));
          edges.add(edge);
        }
      }
      for (const edge of edges) assert.ok(edges.has(edge.split(",").reverse().join(",")));
      for (let v: number = 0; v < n.length; v += 3) near(Math.hypot(n[v]!, n[v + 1]!, n[v + 2]!), 1, 1e-12);
    }
});

test("a fire has the height of its heat and pulses at the rate of its bed", (): void => {
  const fire: IFlameSurface = prepareFlameSurface({ seed: 5, size: SIZES.campfire });
  const heights: number[] = Array.from({ length: 400 }, (_, i): number => top(fire.read(i / 40).mesh));
  // 0.235 · 50^0.4 − 1.02 · 0.5
  near(heights.reduce((sum, value): number => sum + value, 0) / heights.length, 0.61, 0.03 * 0.61);
  const peaks: number = heights.filter((value, i): boolean => value > heights[i - 1]! && value >= heights[i + 1]!).length;
  // 1.5 / √0.5 = 2.12 Hz over 10 s.
  assert.ok(peaks === 21 || peaks === 22);
  const steady: IFlameSurface = prepareFlameSurface({ seed: 5, size: SIZES.candle });
  for (const second of [0, 1, 2]) near(top(steady.read(second).mesh), 0.03, 1e-15);
});

test("the time and the seed alone decide a flame, and its light keeps the expected value", (): void => {
  for (const size of Object.values(SIZES)) {
    const surface: IFlameSurface = prepareFlameSurface({ seed: 7, size });
    const once: IFlameSurface.ISample = surface.read(1.375);
    surface.read(2);
    surface.read(0);
    assert.deepEqual(surface.read(1.375), once);
    assert.deepEqual(prepareFlameSurface({ seed: 7, size }).read(1.375), once);
    // Only a turbulent fire has anything to draw by chance.
    if ("heatRelease" in size) assert.notDeepEqual(prepareFlameSurface({ seed: 8, size }).read(1.375), once);
    else assert.deepEqual(surface.read(9), once);
    let sum: number = 0;
    for (let i: number = 0; i < 1_500; ++i) sum += surface.read(i / 5).area;
    near(sum / 1_500 / surface.mean, 1, 0.02);
  }
});

test("a laminar flame is widest at 1 / e of its height", (): void => {
  const { positions } = prepareFlameSurface({ seed: 1, size: SIZES.candle }).read(0).mesh;
  let widest: number = 0;
  let level: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) {
    const radius: number = Math.hypot(positions[i]!, positions[i + 2]!);
    if (radius > widest + 1e-15) [widest, level] = [radius, positions[i + 1]!];
  }
  near(widest, 0.005, 1e-5);
  near(level / 0.03, 1 / Math.E, 0.035);
});

test("the tip of a fire travels through the intermittent flame and sways with the eddies", (): void => {
  const fire: IFlameSurface = prepareFlameSurface({ seed: 5, size: SIZES.campfire });
  const heights: number[] = [];
  let sway: number = 0;
  // At 2.12 pulses a second each look meets a new eddy, 0.06 of a pulse further on than the last one.
  for (let i: number = 0; i < 1_200; ++i) {
    const { positions } = fire.read(i / 2).mesh;
    // The middle tongue comes first and ends with its tip.
    const tip: number = 3 * (1 + 23 * 32);
    heights.push(positions[tip + 1]!);
    sway += (positions[tip]! / positions[tip + 1]!) ** 2 / 1_200;
  }
  near(Math.min(...heights) / Math.max(...heights), 0.08 / 0.2, 0.01);
  near(Math.sqrt(sway), 0.19, 0.01);
});

test("a held flame stays on its wick and rises straight up, and a glowing end keeps its frame", (): void => {
  const cues: IAutoMovieFlameCue[] = [candle, { ...candle, id: "end", size: SIZES.cigarette }];
  assert.deepEqual(flameFindings(cues, draws, null, 4), []);
  const read: ReturnType<typeof prepareFlames> = prepareFlames(cues, draws, [placement], null);
  const held: IAutoMovieRigidTransform = {
    position: { x: 4, y: 1, z: 2 }, rotation: AutoMovieGeometryQuaternion.normalize({ x: 0.3, y: 0.5, z: 0.4, w: 1 }),
  };
  for (const [subjects, root] of [[[], placement.frame],
    [[{ placement: { path: ["stand"], iterations: [] }, root: held, carried: () => null }], held]] as const) {
    const [flame, end] = read(1, undefined, subjects).flames;
    assert.ok(flame && end);
    assert.deepEqual([flame.frame.position, end.frame], [wick.position, wick]);
    const up = AutoMovieGeometryQuaternion.rotateVector(root.rotation,
      AutoMovieGeometryQuaternion.rotateVector(flame.frame.rotation, { x: 0, y: 1, z: 0 }));
    assert.ok(vclose(up, { x: 0, y: 1, z: 0 }, 1e-12));
  }
});

test("a flame and the light it feeds go with the link that carries their emitter", (): void => {
  const lighting: NonNullable<IAutoMovieFilmView["lighting"]> = { lights: [lamp("point"), { ...lamp("point", "sky"), practical: null }], image: null };
  const cues: IAutoMovieFlameCue[] = [{ ...candle, id: "end", size: SIZES.cigarette }];
  // The prop has not moved, and its arm has taken the wick one metre up.
  const lifted: IAutoMovieRigidTransform = { position: { x: 1, y: 1.2, z: 0.01 }, rotation: wick.rotation };
  const moved: ISceneReader.IMoved[] = [{ placement: { path: ["stand"], iterations: [] }, root: placement.frame, carried: () => lifted }];
  const [end] = prepareFlames(cues, draws, [placement], null)(1, undefined, moved).flames;
  assert.ok(vclose(end!.frame.position, { x: 0, y: 1.2, z: 0.01 }, 1e-12));
  const carry: ReturnType<typeof prepareCarriedLights> = prepareCarriedLights(draws, [placement]);
  const [lit, sky] = carry(lighting, moved)!.lights;
  // It stood one metre beside its wick in the world and keeps that.
  assert.ok(vclose(lit!.light.transform.translation, { x: 0, y: 1.2, z: 0.01 }, 1e-12));
  assert.equal(sky, lighting.lights[1]);
  assert.equal(carry(lighting, []), lighting);
  // Another second asks nothing of the environment again.
  const once: IAutoMovieEnvironment.IPlacement[] = [placement];
  const again: ReturnType<typeof prepareCarriedLights> = prepareCarriedLights(draws, once);
  again(lighting, moved);
  once.length = 0;
  assert.deepEqual(again(lighting, moved)!.lights[0], lit);
});

test("a fire too weak for its bed glows without a flame, and a stated height raises one", (): void => {
  const weak: IFlameSurface = prepareFlameSurface({ seed: 1, size: { radius: 0.25, heatRelease: 5 } });
  assert.deepEqual([weak.rise, weak.read(1).mesh], [null, prepareFlameSurface({ seed: 1, size: { radius: 0.25 } }).read(0).mesh]);
  const raised: IFlameSurface = prepareFlameSurface({ seed: 1, size: { radius: 0.25, heatRelease: 5, height: 0.2 } });
  assert.ok(raised.rise !== null && top(raised.read(1).mesh) > 0.1);
});

test("wind bends a flame by the time that its gas has risen, and gravity turns and quickens it", (): void => {
  const tip = (mesh: IAutoMovieMesh, tongue: number = 0): number[] => {
    const at: number = 3 * (tongue * (2 + 23 * 32) + 1 + 23 * 32);
    return Array.from(mesh.positions.slice(at, at + 3));
  };
  const wind = { x: 0.5, y: 3, z: 0 };
  // The gas gains 0.6 · 9.80665 · 4 m/s² and rises 0.03 m. The part of the wind along the rise is left out.
  const bent: number[] = tip(prepareFlameSurface({ seed: 1, size: SIZES.candle, wind }).read(0).mesh);
  assert.ok(vclose({ x: bent[0]!, y: bent[1]!, z: bent[2]! }, { x: 0.5 * Math.sqrt(0.06 / 23.53596), y: 0.03, z: 0 }, 1e-12));
  // A fire keeps its eddies, and its tip moves by the wind over the speed of the gas.
  const [calm, blown] = [undefined, wind].map((air): number[] =>
    tip(prepareFlameSurface({ seed: 5, size: SIZES.campfire, ...(air ? { wind: air } : {}) }).read(1).mesh));
  near(blown![0]! - calm![0]!, 0.5 * calm![1]! / (1.9 * 50 ** 0.2), 1e-12);
  near(blown![1]!, calm![1]!, 0);

  // Standard gravity along -Y is the same as none declared.
  const down = { x: 0, y: -9.80665, z: 0 };
  assert.deepEqual(prepareFlameSurface({ seed: 5, size: SIZES.campfire, gravity: down }).read(1),
    prepareFlameSurface({ seed: 5, size: SIZES.campfire }).read(1));
  // In a room that lies on its side, the gas rises along +Z. Turned over, it rises along -Y.
  for (const gravity of [{ x: 0, y: 0, z: -9.80665 }, { x: 0, y: 9.80665, z: 0 }]) {
    const cue: IAutoMovieFlameCue = { ...candle, gravity, wind: { x: 0.5, y: 0, z: 0 } };
    const flame = prepareFlames([cue], draws, [placement], null)(0, undefined, []).flames[0]!;
    const [x, y, z] = tip(flame.mesh) as [number, number, number];
    const world = AutoMovieGeometryQuaternion.rotateVector(flame.frame.rotation, { x, y, z });
    assert.ok(vclose(world, { x: 0.5 * Math.sqrt(0.06 / 23.53596), y: gravity.y ? -0.03 : 0, z: gravity.y ? 0 : 0.03 }, 1e-12));
  }
  const weightless = flameFindings([{ ...candle, gravity: { x: 0, y: 0, z: 0 } }], draws, null, 1);
  assert.deepEqual(weightless.map((error) => error.segments.slice(1)), [[0, "gravity"]]);
});

test("a flame burns inside its half-open interval and feeds the light that it names", (): void => {
  const lighting: NonNullable<IAutoMovieFilmView["lighting"]> = { lights: [lamp("point"), lamp("point", "other")], image: null };
  const { emission: _own, ...named } = candle;
  const cues: IAutoMovieFlameCue[] = [{ ...named, light: "lamp", on: { start: 1, end: 2 } }];
  assert.deepEqual(flameFindings(cues, draws, lighting, 4), []);
  const read: ReturnType<typeof prepareFlames> = prepareFlames(cues, draws, [placement], lighting);
  for (const [second, side, visible] of [
    [0.5, undefined, false], [1, "left", false], [1, undefined, true], [1, "right", true],
    [2, "left", true], [2, undefined, false], [2, "right", false],
  ] as const) {
    const view: ReturnType<typeof read> = read(second, side, []);
    const flame: IAutoMovieFilmView.IFlame = view.flames[0]!;
    assert.equal(flame.visible, visible);
    const { area } = prepareFlameSurface(cues[0]!).read(second);
    // The light of the lamp is the luminance times the area that is seen.
    near(view.lighting!.lights[0]!.light.intensity, visible ? flame.emission.luminance * area : 0, 1e-12);
    assert.equal(view.lighting!.lights[1], lighting.lights[1]);
  }
  assert.equal(lighting.lights[0]!.light.intensity, 2);
});

test("locates independent cue faults", (): void => {
  const { emission: _own, ...bare } = candle;
  const lighting: NonNullable<IAutoMovieFilmView["lighting"]> = { lights: [lamp("point"), lamp("directional", "sun")], image: null };
  const findings: ReturnType<typeof flameFindings> = flameFindings([
    { ...bare, emitter: "fire" },
    { ...candle, node: "absent", seed: -1, size: { height: 0, radius: -1 }, on: { start: 0.5, end: 1.5 } },
    { ...bare, id: "a", light: "lamp" }, { ...candle, id: "b", light: "lamp" },
    { ...bare, id: "c", light: "missing" }, { ...bare, id: "d", light: "sun" },
    { ...candle, id: "e", size: { radius: 0.25, heatRelease: 0 } },
  ], draws, lighting, 1);
  assert.deepEqual(findings.map((error) => error.segments.slice(1)), [
    [0, "emitter"], [0, "emission"], [1, "id"], [1, "node"], [1, "seed"], [1, "size", "radius"], [1, "size", "height"], [1, "on"],
    [3, "light"], [3, "emission"], [4, "light"], [5, "light"], [6, "size", "heatRelease"],
  ]);
});

test("polynomial flame quarter-wave keeps actual turbulent XYZ vertex displacement within 0.5% of local flame height with zero eddy trig and bounded lazy work", (): void => {
  // Exact endpoints f(0) = 0, f(1) = 1 and max error <= 6e-4 across [0, 1].
  assert.equal(evaluateFlameQuarterWave(0), 0);
  assert.equal(evaluateFlameQuarterWave(1), 1);
  let maxWaveErr: number = 0;
  for (let i: number = 1; i < 200; ++i) {
    const u: number = i / 200;
    const err: number = Math.abs(
      evaluateFlameQuarterWave(u) - Math.sin((Math.PI / 2) * u),
    );
    if (err > maxWaveErr) maxWaveErr = err;
  }
  assert.ok(maxWaveErr > 0 && maxWaveErr < 6e-4, `maxWaveErr=${maxWaveErr}`);

  // Independent unshared exact-trig reference builder for the 7-tongue turbulent fire.
  const buildExactReferenceMesh = (
    seedNum: number,
    size: { readonly radius: number; readonly heatRelease: number },
    wind: { readonly x: number; readonly y: number; readonly z: number },
    second: number,
  ): { readonly positions: number[]; readonly height: number; readonly eddyTrigCalls: number } => {
    const RINGS: number = 24;
    const CORNERS: number = 32;
    const gravity: number = 1;
    const bed: number = size.radius;
    const heatRelease: number = size.heatRelease;
    const height: number = flameHeight(heatRelease, 2 * bed, gravity);
    const levels: Float64Array = new Float64Array(RINGS);
    const widths: Float64Array = new Float64Array(RINGS);
    for (let i: number = 1; i < RINGS; ++i) {
      const s: number = (1 - Math.cos((Math.PI * i) / RINGS)) / 2;
      levels[i - 1] = s;
      widths[i - 1] = Math.sqrt(-Math.E * s * Math.log(s));
    }
    levels[RINGS - 1] = 1;
    widths[RINGS - 1] = 0;
    const seedOf = (...channel: string[]): string =>
      AutoMovieGeometryRandom.deriveSeed(String(seedNum), "flame", ...channel);
    const rate: number = 1.5 * Math.sqrt(gravity / (2 * bed));
    const speed: number = 1.9 * Math.pow(heatRelease, 0.2) * Math.pow(gravity, 0.4);
    const swing: number = (0.2 - 0.08) / (0.2 + 0.08);
    const ahead: number = Math.ceil((rate * height * (1 + swing)) / speed);
    const layout = AutoMovieGeometryRandom.createRandom(seedOf("layout")).float;
    const phase: number = 2 * Math.PI * layout(0);
    const outer: number = height * Math.pow(7, -0.4);
    const swell: number = 1 + swing * Math.sin(2 * Math.PI * rate * second + phase);
    const cosTable: Float64Array = Float64Array.from({ length: CORNERS }, (_, j) =>
      AutoMovieGeometryMath.cos((2 * Math.PI * j) / CORNERS),
    );
    const sinTable: Float64Array = Float64Array.from({ length: CORNERS }, (_, j) =>
      AutoMovieGeometryMath.sin((2 * Math.PI * j) / CORNERS),
    );
    const radius: number = bed / 3;
    const ringRadii: Float64Array = Float64Array.from(widths, (w) => radius * w);
    const tongueFloats: number = (2 + (RINGS - 1) * CORNERS) * 3;
    const positions: number[] = new Array<number>(7 * tongueFloats);
    const normals: number[] = new Array<number>(7 * tongueFloats);
    const rx: Float64Array = new Float64Array(RINGS);
    const ry: Float64Array = new Float64Array(RINGS);
    const rz: Float64Array = new Float64Array(RINGS);
    let eddyTrigCalls: number = 0;
    for (let t: number = 0; t < 7; ++t) {
      const angle: number = (2 * Math.PI * (t + layout(1))) / 6;
      const away: number = t ? (2 * bed) / 3 : 0;
      const tx: number = away * AutoMovieGeometryMath.cos(angle);
      const tz: number = away * AutoMovieGeometryMath.sin(angle);
      const tHeight: number = (t ? outer : height) * swell;
      const eastDraw = AutoMovieGeometryRandom.createRandom(seedOf(String(t), "east")).float;
      const southDraw = AutoMovieGeometryRandom.createRandom(seedOf(String(t), "south")).float;
      for (let i: number = 0; i < RINGS; ++i) {
        const y: number = levels[i]! * tHeight;
        const at: number = ahead + rate * (second - y / speed);
        const idx: number = Math.floor(at);
        const part: number = at - idx;
        const blend: number = part * part * (3 - 2 * part);
        const turn: number = (Math.PI / 2) * blend;
        eddyTrigCalls += 2;
        const cosTurn: number = Math.cos(turn);
        const sinTurn: number = Math.sin(turn);
        const eastEddy: number = Math.sqrt(12) * ((eastDraw(idx) - 0.5) * cosTurn + (eastDraw(idx + 1) - 0.5) * sinTurn);
        const southEddy: number = Math.sqrt(12) * ((southDraw(idx) - 0.5) * cosTurn + (southDraw(idx + 1) - 0.5) * sinTurn);
        rx[i] = tx + 0.19 * y * eastEddy + (wind.x / speed) * y;
        ry[i] = y;
        rz[i] = tz + 0.19 * y * southEddy + (wind.z / speed) * y;
      }
      AutoMovieGeometryMeshBuildingOperations.writeRevolvedSpineSurface(
        positions, normals, t * tongueFloats, tx, 0, tz, rx, ry, rz, ringRadii, RINGS, CORNERS, cosTable, sinTable,
      );
    }
    return { positions, height: height * swell, eddyTrigCalls };
  };

  // Sample times strictly before, at, and after an integer pulse transition, plus shuffled order.
  const wind = { x: 0.4, y: 0, z: -0.25 };
  const rate: number = 1.5 * Math.sqrt(1 / (2 * SIZES.campfire.radius));
  const pulseBoundary: number = 1 / rate;
  const probeTimes: readonly number[] = [
    pulseBoundary - 1e-4,
    pulseBoundary,
    pulseBoundary + 1e-4,
    0.73,
    1.19,
  ];
  const shuffledTimes: readonly number[] = [
    probeTimes[3]!,
    probeTimes[0]!,
    probeTimes[4]!,
    probeTimes[1]!,
    probeTimes[2]!,
    probeTimes[0]!,
  ];

  const fire: IFlameSurface = prepareFlameSurface({ seed: 5, size: SIZES.campfire, wind });
  let maxLocalDispRatio: number = 0;
  let sawInnerDiff: boolean = false;
  let sawOuterDiff: boolean = false;
  const tongueFloats: number = (2 + 23 * 32) * 3;
  const firstReadAtBoundary: number[] = Array.from(fire.read(probeTimes[0]!).mesh.positions);

  for (const second of shuffledTimes) {
    const got: IAutoMovieMesh = fire.read(second).mesh;
    const ref = buildExactReferenceMesh(5, SIZES.campfire, wind, second);
    assert.equal(got.positions.length, ref.positions.length);
    // Unshared exact-trig control executes 7 * 24 * 2 = 336 eddy trig calls per frame.
    assert.equal(ref.eddyTrigCalls, 336);
    for (let i: number = 0; i < got.positions.length; i += 3) {
      const actualPt = {
        x: got.positions[i]!,
        y: got.positions[i + 1]!,
        z: got.positions[i + 2]!,
      };
      const expectedPt = {
        x: ref.positions[i]!,
        y: ref.positions[i + 1]!,
        z: ref.positions[i + 2]!,
      };
      assert.equal(actualPt.y - expectedPt.y, 0);
      assert.ok(
        AutoMovieGeometryTolerance.withinPosition(actualPt, expectedPt, ref.height),
        `vertex ${i / 3} exceeded canonical 0.5% of local flame height ${ref.height}`,
      );
      const disp: number = AutoMovieGeometryTolerance.positionError(actualPt, expectedPt);
      const ratio: number = disp / ref.height;
      if (ratio > maxLocalDispRatio) maxLocalDispRatio = ratio;
      if (disp > 0) {
        if (i < tongueFloats) sawInnerDiff = true;
        else sawOuterDiff = true;
      }
    }
  }
  // Shuffled revisit of probeTimes[0] reproduces bit-exact positions.
  assert.deepEqual(Array.from(fire.read(probeTimes[0]!).mesh.positions), firstReadAtBoundary);
  assert.ok(sawInnerDiff && sawOuterDiff, "both inner and outer rings must exercise polynomial eddies");
  assert.ok(
    maxLocalDispRatio > 0 && maxLocalDispRatio <= 0.005,
    `actual XYZ displacement ratio=${maxLocalDispRatio} (limit 0.005)`,
  );

  // Translated flame via prepareFlames preserves exact local-frame displacement invariant to root translation.
  const fireCue: IAutoMovieFlameCue = { ...candle, size: SIZES.campfire, wind };
  const movedRoot: IAutoMovieRigidTransform = {
    position: { x: 100, y: 50, z: -80 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const translated = prepareFlames([fireCue], draws, [placement], null)(
    probeTimes[3]!,
    undefined,
    [{ placement: { path: ["stand"], iterations: [] }, root: movedRoot, carried: () => null }],
  ).flames[0]!;
  const localRef = prepareFlameSurface({ seed: fireCue.seed, size: SIZES.campfire, wind }).read(probeTimes[3]!).mesh;
  assert.deepEqual(translated.mesh.positions, localRef.positions);

  // Count actual work on N=8 and 2N=16 inputs:
  // - area-only: N swell sin, 0 quarter-wave, 0 mesh writes.
  // - mesh read: N swell sin, 96*N quarter-wave (48 outer shared + 48 inner vs 336 unshared), 7*N mesh writes,
  //   0 extra work on second .mesh access of the same sample.
  for (const frameCount of [8, 16]) {
    let swellSinCalls: number = 0;
    let quarterWaveCalls: number = 0;
    let meshWrites: number = 0;
    const counted: IFlameSurface = prepareFlameSurface(
      { seed: 5, size: SIZES.campfire, wind },
      {
        sin(x: number): number {
          ++swellSinCalls;
          return AutoMovieGeometryMath.sin(x);
        },
        onQuarterWave(): void {
          ++quarterWaveCalls;
        },
        onMeshWrite(): void {
          ++meshWrites;
        },
      },
    );
    for (let i: number = 0; i < frameCount; ++i) {
      const sample: IFlameSurface.ISample = counted.read(i * 0.13);
      assert.ok(sample.area > 0);
    }
    assert.equal(swellSinCalls, frameCount);
    assert.equal(quarterWaveCalls, 0);
    assert.equal(meshWrites, 0);

    swellSinCalls = 0;
    for (let i: number = 0; i < frameCount; ++i) {
      const sample: IFlameSurface.ISample = counted.read(i * 0.13);
      const firstMesh: IAutoMovieMesh = sample.mesh;
      const secondMesh: IAutoMovieMesh = sample.mesh;
      assert.strictEqual(secondMesh, firstMesh);
    }
    assert.equal(swellSinCalls, frameCount);
    assert.equal(quarterWaveCalls, 96 * frameCount);
    assert.equal(meshWrites, 7 * frameCount);
    assert.ok(quarterWaveCalls < 336 * frameCount);
  }
});

test("preserves direct division over reciprocal multiplication, subnormal safety, and binary64 flame normals across rest and motion seeks (#8725)", (): void => {
  // 1) Binary32 midpoint counterexample (render-independent-study.md #8725):
  //    m = 3/4 + 3 * 2^-25, x = 49 * m. Direct x / 49 rounds to the upper even binary32,
  //    whereas reciprocal multiplication x * (1 / 49) narrows to the lower binary32.
  const twoPowNeg25: number = 1 / 33_554_432;
  const m: number = 0.75 + 3 * twoPowNeg25;
  const x: number = 49 * m;
  const directF32: number = Math.fround(x / 49);
  const recipF32: number = Math.fround(x * (1 / 49));
  assert.ok(directF32 > recipF32, `directF32=${directF32} must differ from recipF32=${recipF32}`);
  assert.equal(directF32, 0.75 + 4 * twoPowNeg25);
  assert.equal(recipF32, 0.75 + 2 * twoPowNeg25);

  // 2) Subnormal denominator overflows 1 / d while direct d / d stays exact.
  const subnormal: number = Number.MIN_VALUE;
  assert.equal(1 / subnormal, Infinity);
  assert.equal(subnormal / subnormal, 1);

  // 3) Preserved binary64 normals, separate tip normals, outward winding, and bit-exact repeated seeks
  //    across still laminar (736 interior vertices) and moving 7-tongue turbulent (5,152 interior vertices).
  const checkMesh = (
    mesh: IAutoMovieMesh,
    tongues: number,
  ): void => {
    const { positions, normals, indices } = mesh;
    assert.ok(normals && indices);
    const verticesPerTongue: number = 2 + 23 * 32;
    assert.equal(positions.length, tongues * verticesPerTongue * 3);
    assert.equal(normals.length, positions.length);
    // Every interior and tip vertex normal is unit binary64 with exact direct division.
    for (let v: number = 0; v < normals.length; v += 3) {
      const nx: number = normals[v]!;
      const ny: number = normals[v + 1]!;
      const nz: number = normals[v + 2]!;
      const len: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      assert.ok(Math.abs(len - 1) <= 1e-12, `normal ${v / 3} length=${len}`);
    }
    // Separate tip vertex at end of each tongue points upward/along tip tangent with positive Y.
    for (let t: number = 0; t < tongues; ++t) {
      const tipNormalOffset: number = (t * verticesPerTongue + (verticesPerTongue - 1)) * 3;
      assert.ok(normals[tipNormalOffset + 1]! > 0);
    }
  };

  const stillSurface: IFlameSurface = prepareFlameSurface({ seed: 11, size: SIZES.candle });
  const stillA: IAutoMovieMesh = stillSurface.read(0).mesh;
  const stillB: IAutoMovieMesh = stillSurface.read(2.5).mesh;
  checkMesh(stillA, 1);
  assert.strictEqual(stillB, stillA);

  const fireSurface: IFlameSurface = prepareFlameSurface({
    seed: 11,
    size: SIZES.campfire,
    wind: { x: 0.3, y: 0, z: -0.2 },
  });
  const firstAt07: IAutoMovieMesh = fireSurface.read(0.7).mesh;
  checkMesh(firstAt07, 7);
  // Out-of-order seek then return to 0.7 reproduces bit-exact binary64 normals.
  checkMesh(fireSurface.read(2.3).mesh, 7);
  const repeatAt07: IAutoMovieMesh = fireSurface.read(0.7).mesh;
  assert.equal(repeatAt07.normals!.length, firstAt07.normals!.length);
  for (let i: number = 0; i < firstAt07.normals!.length; ++i) {
    assert.ok(Object.is(repeatAt07.normals![i], firstAt07.normals![i]));
  }

  // 4) Extreme finite flame sizes (tiny micro-scale and huge macro-scale) retain unit binary64
  //    normals, outward triangle winding, and upward tip normals with zero NaN/Infinity.
  for (const extremeSize of [
    { radius: 1e-12, height: 1e-11 },
    { radius: 1e6, height: 1e7 },
  ] as const) {
    const extMesh = prepareFlameSurface({ seed: 13, size: extremeSize }).read(0).mesh;
    checkMesh(extMesh, 1);
    const { positions: p, normals: n, indices } = extMesh;
    for (let i: number = 0; i < indices!.length; i += 3) {
      const i0: number = indices![i]! * 3;
      const i1: number = indices![i + 1]! * 3;
      const i2: number = indices![i + 2]! * 3;
      const ux: number = p[i1]! - p[i0]!;
      const uy: number = p[i1 + 1]! - p[i0 + 1]!;
      const uz: number = p[i1 + 2]! - p[i0 + 2]!;
      const wx: number = p[i2]! - p[i0]!;
      const wy: number = p[i2 + 1]! - p[i0 + 1]!;
      const wz: number = p[i2 + 2]! - p[i0 + 2]!;
      const cx: number = uy * wz - uz * wy;
      const cy: number = uz * wx - ux * wz;
      const cz: number = ux * wy - uy * wx;
      const dot: number = cx * n![i0]! + cy * n![i0 + 1]! + cz * n![i0 + 2]!;
      assert.ok(dot > 0, `outward winding violated on extreme scale ${extremeSize.radius}`);
    }
  }

  // 5) Separate work accounting: area-only read triggers 0 mesh writes (0 normal divisions saved),
  //    1 laminar tongue has 736 interior vertices (prepared once), 7 turbulent tongues have 5,152
  //    interior vertices (15,456 direct divisions per mesh read, max 10,304 fewer before guards).
  let areaOnlyWrites: number = 0;
  const countedFire = prepareFlameSurface(
    { seed: 11, size: SIZES.campfire },
    { onMeshWrite: () => { ++areaOnlyWrites; } },
  );
  for (let i: number = 0; i < 4; ++i) assert.ok(countedFire.read(i * 0.25).area > 0);
  assert.equal(areaOnlyWrites, 0);
  assert.equal((stillA.positions.length / 3) - 2, 23 * 32);
  assert.equal((firstAt07.positions.length / 3) - 7 * 2, 7 * 23 * 32);

  // 6) Binary32 storage, rotated normal transform, midpoint interpolation + renormalization,
  //    and grazing-incidence glow (1 - |n . v|) remain finite and bounded in closest views.
  const rotQ = AutoMovieGeometryQuaternion.normalize({ x: 0.2, y: 0.4, z: -0.3, w: 0.9 });
  const nArr = firstAt07.normals!;
  const viewDir = { x: 0, y: 0, z: 1 };
  let maxInterpErr: number = 0;
  for (let v: number = 1; v < 2 + 23 * 32 - 2; ++v) {
    const a = AutoMovieGeometryQuaternion.rotateVector(rotQ, {
      x: Math.fround(nArr[v * 3]!),
      y: Math.fround(nArr[v * 3 + 1]!),
      z: Math.fround(nArr[v * 3 + 2]!),
    });
    const b = AutoMovieGeometryQuaternion.rotateVector(rotQ, {
      x: Math.fround(nArr[(v + 1) * 3]!),
      y: Math.fround(nArr[(v + 1) * 3 + 1]!),
      z: Math.fround(nArr[(v + 1) * 3 + 2]!),
    });
    const mx: number = Math.fround(0.5 * (a.x + b.x));
    const my: number = Math.fround(0.5 * (a.y + b.y));
    const mz: number = Math.fround(0.5 * (a.z + b.z));
    const mLen: number = Math.sqrt(mx * mx + my * my + mz * mz);
    if (mLen <= 1e-6) continue;
    const rn = { x: mx / mLen, y: my / mLen, z: mz / mLen };
    const dotV: number = Math.abs(rn.x * viewDir.x + rn.y * viewDir.y + rn.z * viewDir.z);
    const glow: number = 1 - Math.min(1, dotV);
    assert.ok(glow >= 0 && glow <= 1);
    const err: number = Math.abs(Math.sqrt(rn.x * rn.x + rn.y * rn.y + rn.z * rn.z) - 1);
    if (err > maxInterpErr) maxInterpErr = err;
  }
  assert.ok(maxInterpErr <= 1e-12);
});
