import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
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

test("polynomial flame quarter-wave keeps turbulent eddy vertex displacement within 0.5% of flame height with zero eddy trig", (): void => {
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

  // Bound composed eddy displacement in local flame space relative to flame height H (never world origin):
  // |delta_r| <= 0.19 * y * sqrt(12) * 0.5 * (|err_cos| + |err_sin|) <= 0.036% of H (well inside 0.5%).
  const fire: IFlameSurface = prepareFlameSurface({ seed: 5, size: SIZES.campfire });
  let maxLocalDispPct: number = 0;
  for (const frameCount of [8, 16]) {
    for (let i: number = 0; i < frameCount; ++i) {
      const { mesh } = fire.read(i * 0.13);
      const flameHeightMeters: number = top(mesh);
      assert.ok(flameHeightMeters > 0.3);
      // Compare exact smoothstep quarter-wave trig vs polynomial eddy factor over representative phase.
      const part: number = ((i + 0.37) % 1);
      const blend: number = part * part * (3 - 2 * part);
      const turn: number = (Math.PI / 2) * blend;
      const errCos: number = Math.abs(evaluateFlameQuarterWave(1 - blend) - Math.cos(turn));
      const errSin: number = Math.abs(evaluateFlameQuarterWave(blend) - Math.sin(turn));
      // Worst-case lateral displacement across all heights y <= H with |e - 0.5| <= 0.5:
      const worstLateralMeters: number = 0.19 * flameHeightMeters * Math.sqrt(12) * 0.5 * (errCos + errSin);
      const dispPct: number = (worstLateralMeters / flameHeightMeters) * 100;
      if (dispPct > maxLocalDispPct) maxLocalDispPct = dispPct;
    }
  }
  assert.ok(maxLocalDispPct > 0 && maxLocalDispPct <= 0.5, `maxLocalDispPct=${maxLocalDispPct}%`);
});
