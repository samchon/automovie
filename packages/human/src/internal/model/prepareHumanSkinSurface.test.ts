import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLoftPart } from "../profile-loft/IHumanLoftPart";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import type { IHumanProfile } from "../profile-loft/IHumanProfile";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

test("a preparation without a needed bind station is refused", (): void => {
  const input: IPreparation = createRegisteredHumanSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const preset: IHumanLoftPreset = drawHead(input, [0, 0, 0]);
  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none, preset)), [["unsupported", ["human", "observations"], null]]);
  assert.deepEqual(
    kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) }, preset)), [["reference", ["bind"], bind[0]!.id]],
  );
  const tailed: IHumanLoftPreset = { ...preset, joints: { ...preset.joints, tail: [0, 0, 0] } };
  assert.deepEqual(kinds(prepareHumanSkinSurface(input, tailed)), [["reference", ["bind"], "tail"]]);
  // A head without eye pockets cannot hold the globes.
  assert.deepEqual(
    kinds(prepareHumanSkinSurface(input, { ...preset, assembly: "head" })), [["unsupported", ["bind"], null]],
  );
});

test("a preset drawn on another skeleton follows the bind and closes round both globes", (): void => {
  const input: IPreparation = createRegisteredHumanSurvey();
  const [side, up, forward] = station(input, "leftEye");
  const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(input, drawHead(input, [0, 40, -25]));
  assert.ok(result.success);
  const { mesh: { positions, indices }, options, skeleton, bind } = result.value;
  assert.deepEqual([options.revision, options.contact], [input.identity, false]);
  assert.equal(skeleton, input.skeleton);
  assert.equal(bind, input.bind);

  assertClosed(indices);

  // The head lies round the bind's head, in metres forward, up and right.
  const span = (values: ArrayLike<number>, axis: number): [number, number] => {
    let [low, high] = [Infinity, -Infinity];
    for (let i = axis; i < values.length; i += 3) [low, high] = [Math.min(low, values[i]!), Math.max(high, values[i]!)];
    return [low, high];
  };
  const near = (actual: number, expected: number, tolerance: number): void =>
    assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not ${expected}`);
  const [low, high] = span(positions, 1);
  near(low, (up - 20 - HEAD[1]) / 1000, 0.001);
  near(high, (up - 20 + HEAD[1]) / 1000, 0.001);
  const [right, left] = span(positions, 2);
  near(right, -HEAD[0] / 1000, 0.001);
  near(left, HEAD[0] / 1000, 0.001);

  // Each globe is centred on its joint and stays inside the pocket.
  assert.deepEqual(options.eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
  for (const [i, sign] of [-1, 1].entries()) {
    const [inner, outer] = span(options.eyePieces![i]!.positions, 2);
    near((inner + outer) / 2, sign * side / 1000, 1e-9);
    assert.ok((outer - inner) / 2 < POCKET / 1000);
  }
  // Landmarks keep their place on the head.
  const { stomion } = options.faceLandmarks;
  near(stomion[0], forward + 11, 1e-9);
  near(stomion[1], up - 65, 1e-9);
});

test("the package's own preset closes one skin of a bounded size on another person's bind", (): void => {
  const input: IPreparation = createRegisteredHumanSurvey();
  const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(input);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { mesh: { positions, indices, coordinates, owners }, options } = result.value;
  assertClosed(indices);

  // The skin holds every joint of the bind and spreads no further than twice their height.
  const joints: AutoMovieVector3Tuple[] = input.bind!.flatMap(({ stations }) => stations)
    .map(({ position: { x, y, z } }) => [z, y, x]);
  const heights: number[] = joints.map((joint) => joint[1]);
  const tall: number = Math.max(...heights) - Math.min(...heights);
  for (const axis of [0, 1, 2] as const) {
    let [low, high] = [Infinity, -Infinity];
    for (let i = axis; i < positions.length; i += 3)
      [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
    assert.ok(high - low < 2 * tall, `axis ${axis} spans ${high - low}`);
    for (const joint of joints)
      assert.ok(low < joint[axis] && joint[axis] < high, `${joint} lies outside ${low} to ${high} on axis ${axis}`);
  }
  assert.ok(positions.length / 3 >= 40_000 && positions.length / 3 <= 80_000, `${positions.length / 3} vertices`);

  // One sheet: every vertex is reached from the first one.
  const root: Uint32Array = Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  const find = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]!]!;
    return i;
  };
  for (let i = 0; i < indices.length; i += 3)
    for (const k of [1, 2]) root[find(indices[i + k]!)] = find(indices[i]!);
  assert.equal(new Set(Array.from(root, (_, i) => find(i))).size, 1);

  // Every part comes to the surface.
  const shown: Set<number> = new Set();
  for (let i = 0; i < coordinates.length; i += 3) shown.add(coordinates[i]!);
  assert.deepEqual(owners.filter((_, i) => !shown.has(i)), []);
  assert.deepEqual(options.eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
});

/** Every edge of a closed skin runs once each way. */
function assertClosed(indices: Uint32Array): void {
  const edges: Map<string, number> = new Map();
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b] = [indices[i + k]!, indices[i + (k + 1) % 3]!];
      const key: string = `${Math.min(a, b)}:${Math.max(a, b)}`;
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    }
  assert.ok([...edges.values()].every((count) => count === 0));
}

/** Half sizes of the head in millimetres: side, height, depth. */
const HEAD: AutoMovieVector3Tuple = [75, 120, 85];
/** Radius of the eye pockets in millimetres. */
const POCKET: number = 12.5;

/** A bind station in millimetres left, up and forward. */
function station({ bind }: IPreparation, name: string): AutoMovieVector3Tuple {
  const { x, y, z } = bind!.flatMap(({ stations }) => stations)
    .find(({ joints }) => (joints as readonly string[]).includes(name))!.position;
  return [1000 * x, 1000 * y, 1000 * z];
}

/** An egg-shaped head with two eye pockets and a slit, drawn on a moved copy of the bind. */
function drawHead(input: IPreparation, move: AutoMovieVector3Tuple): IHumanLoftPreset {
  const moved = (name: string): AutoMovieVector3Tuple => {
    const [x, y, z] = station(input, name);
    return [x + move[0], y + move[1], z + move[2]];
  };
  const joints: IHumanLoftPreset["joints"] = { head: moved("head"), leftEye: moved("leftEye"), rightEye: moved("rightEye") };
  const [head, eye] = [joints.head!, joints.leftEye!];
  const mark = (x: number, y: number, z: number): AutoMovieVector3Tuple => [x, eye[1] + y, eye[2] + z];
  const fromHead = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x - head[0], y - head[1], z - head[2]];
  return {
    joints,
    parts: {
      head: egg("head", fromHead(mark(0, -20, -68)), HEAD, 5),
      globe: egg("leftEye", [0, 0, 0], [POCKET, POCKET, POCKET], 1.5),
      lipSlit: egg("head", fromHead(mark(0, -65, 8)), [25, 3, 12], 1.5),
    },
    assembly: {
      type: "difference", radius: 0, children: ["head", { type: "pair", radius: 0, child: "globe" }, "lipSlit"],
    },
    landmarks: {
      nasion: mark(0, 5, 16), pronasale: mark(0, -35, 30), subnasale: mark(0, -45, 15),
      labraleSuperius: mark(0, -57, 14), stomion: mark(0, -65, 11), labraleInferius: mark(0, -74, 12),
      sublabiale: mark(0, -83, 7), pogonion: mark(0, -98, 5), menton: mark(0, -108, -5), cervical: mark(0, -105, -45),
      endocanthion: mark(eye[0] - 10, -1, 8), exocanthion: mark(eye[0] + 10, 1, 4), cheilion: mark(22, -65, 6),
      tragion: mark(70, -10, -90), gonion: mark(50, -85, -70),
      vertex: mark(0, 100, -68), opisthocranion: mark(0, 0, -153), eurion: mark(75, 0, -68),
      glabella: mark(0, 25, 12), frontotemporale: mark(52, 35, -5), zygion: mark(64, -20, -40),
      alare: mark(17, -42, 12), palpebraleSuperius: mark(eye[0], 6, 11), palpebraleInferius: mark(eye[0], -5, 11.5),
      superaurale: mark(88, 24, -105), subaurale: mark(74, -38, -98), postaurale: mark(88, 8, -125),
      otobasionSuperius: mark(77, 15, -95), helix: mark(90, -10, -118), mastoid: mark(70, -10, -118),
    },
  };
}

/** An ellipsoid of level sketches about a rig point. */
function egg(
  joint: string, offset: AutoMovieVector3Tuple, [wide, tall, deep]: AutoMovieVector3Tuple, detail: number,
): IHumanLoftPart {
  return {
    path: [{ joint, offset }], front: [0, 0, 1], detail,
    ends: { start: [0, -tall, 0], end: [0, tall, 0] },
    profiles: [1, 2, 3, 4, 5, 6, 7].map((i): IHumanProfile => {
      const level: number = Math.PI * i / 8;
      return {
        plane: { type: "placed", origin: [0, -tall * Math.cos(level), 0], side: [1, 0, 0], front: [0, 0, 1] },
        points: Array.from({ length: 16 }, (_, j): IHumanProfile.IPoint => {
          const turn: number = Math.PI * j / 8;
          return [wide * Math.sin(level) * Math.cos(turn), deep * Math.sin(level) * Math.sin(turn)];
        }),
      };
    }),
  };
}
