import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSkinSurface,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySkinKeys } from "../../skinning/AutoMovieGeometrySkinKeys";
import type { IPosedRig } from "../rig-pose/IPosedRig";
import { linkBones } from "../rig-pose/linkBones";
import { prepareSkinHanging } from "../skinning/prepareSkinHanging";
import { prepareSkinMesh } from "../skinning/prepareSkinMesh";
import type { IModelSkins } from "./IModelSkins";
import { dressModelSkins } from "./dressModelSkins";
import { prepareModelSkins } from "./prepareModelSkins";
import { roundSolvedSkin } from "./roundSolvedSkin";

const FIELD = { x: 0, y: 0, z: 0 };
const STILL = { ...FIELD, w: 1 };

/** A strip along `y` whose upper half an arm carries, which turns about `x` through its middle. The trunk turns as a whole. */
const skin: IAutoMovieMesh = {
  positions: [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0],
  normals: null, uvs: null, indices: [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
  skin: {
    influences: 1, joints: ["trunk", "arm"], method: "dual-quaternion",
    boneIndices: [0, 0, 0, 0, 1, 1], weights: [1, 1, 1, 1, 1, 1],
  },
};
/** A face on the upper half of the strip, one across both halves, and a stud over the first one. */
const patch = flat([-1, 2, 0.1, 1, 2, 0.1, 0, 1.6, 0.1]);
const band = flat([-1, 0.2, 0.2, 1, 0.2, 0.2, 0, 2, 0.2]);
const stud = flat([-0.1, 1.8, 0.12, 0.1, 1.8, 0.12, 0, 1.9, 0.12]);
const hang = prepareSkinHanging(skin);

function flat(positions: number[]): IAutoMovieMesh {
  return { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null };
}
function part(id: string, mesh: IAutoMovieMesh): IAutoMovieModelPart {
  return { id, name: id, geometry: { type: "mesh", mesh }, material: null, attachedBone: null, transform: null };
}
function turn(id: string, parent: string, child: string, y: number) {
  return {
    id, parent, child, frame: { position: { x: 0, y, z: 0 }, rotation: STILL },
    motion: { type: "axes" as const, axes: [{ id: "bend", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
  };
}
const model: Pick<IAutoMovieModel, "rig" | "parts" | "outputs"> = {
  parts: [
    part("body", skin), part("layer.patch", hang(patch)), part("layer.band", hang(band)),
    part("layer.patch/stud", hang(stud, { x: 0, y: 1.8, z: 0.1 })),
  ],
  rig: {
    root: { position: FIELD, rotation: STILL },
    rig: {
      type: "rig", id: "person",
      links: ["floor", "trunk", "arm"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [turn("hip", "floor", "trunk", 0), turn("elbow", "trunk", "arm", 1)],
    },
  },
};

/** Dress the model in cloth that is laid by a rule, and keep what the rule was given. */
function dress(
  lay: (skin: ArrayLike<number>, layers: readonly Float32Array[]) => IAutoMovieGarmentStretchFit.IReport,
): { readonly bare: IModelSkins; readonly dressed: IModelSkins; readonly seen: number[][] } {
  const seen: number[][] = [];
  const bare: IModelSkins = prepareModelSkins(model);
  const color = { r: 1, g: 1, b: 1, a: 1, hex: null };
  return {
    bare,
    seen,
    dressed: dressModelSkins(model, bare, {
      wearer: { skin: "body", obstacles: [] },
      layers: ([["patch", patch], ["band", band]] as const).map(([name, { positions }]) =>
        ({ name, color, positions: Float64Array.from(positions), indices: [0, 1, 2] })),
      update: (posed, layers) => {
        seen.push(Array.from(posed));
        return lay(posed, layers);
      },
    }),
  };
}
const MET: IAutoMovieGarmentStretchFit.IReport = { success: true, regions: [] };

/** The model with one angle of each joint, degrees. */
function pose({ poser }: IModelSkins, elbow: number): IPosedRig {
  return poser!.pose({ root: null, values: [{ coordinate: { of: "elbow", axis: "bend" }, value: elbow }] });
}

/** Where a part is drawn: its rest with the shifts of its surface, carried by the joints. */
function draw({ poser }: IModelSkins, posed: IPosedRig, id: string, surface?: IAutoMovieSkinSurface): number[] {
  const { geometry } = model.parts.find((one) => one.id === id)!;
  assert.ok(geometry.type === "mesh");
  const positions: number[] = [...geometry.mesh.positions];
  surface?.vertices.forEach((vertex, index) => {
    for (let axis: number = 0; axis < 3; ++axis) positions[3 * vertex + axis]! += surface.shifts[3 * index + axis]!;
  });
  return prepareSkinMesh({ ...geometry.mesh, positions }, linkBones(poser!.rig, poser!.rest.frames))(linkBones(poser!.rig, posed.frames));
}

function close(a: ArrayLike<number>, b: ArrayLike<number>, reason: string): void {
  assert.equal(a.length, b.length, reason);
  // The buffers of a fit are binary32.
  for (let i: number = 0; i < a.length; ++i) assert.ok(Math.abs(a[i]! - b[i]!) < 1e-6, `${reason} ${i}: ${a[i]} against ${b[i]}`);
}

/**
 * Where the stud lies on a drawn patch. Its middle stands over the patch at rest by 7/24 of the
 * first corner, as much of the second and 5/12 of the last. From there each of its corners goes
 * `x` along the first side, `y` against the way across it and 0.02 m against the way of the face.
 */
function studOn(patchPlaces: readonly number[]): number[] {
  const at = (corner: number, axis: number): number => patchPlaces[3 * corner + axis]!;
  const unit = (vector: readonly number[]): number[] => vector.map((value) => value / Math.hypot(...vector));
  const across = (p: readonly number[], q: readonly number[]): number[] =>
    [p[1]! * q[2]! - p[2]! * q[1]!, p[2]! * q[0]! - p[0]! * q[2]!, p[0]! * q[1]! - p[1]! * q[0]!];
  const side: number[] = unit([0, 1, 2].map((axis) => at(1, axis) - at(0, axis)));
  const way: number[] = unit(across(side, [0, 1, 2].map((axis) => at(2, axis) - at(0, axis))));
  const inward: number[] = across(way, side);
  return [[-0.1, -1 / 30], [0.1, -1 / 30], [0, 1 / 15]].flatMap(([x, y]) => [0, 1, 2].map((axis) =>
    (7 * at(0, axis) + 7 * at(1, axis) + 10 * at(2, axis)) / 24 +
    x! * side[axis]! - y! * inward[axis]! - 0.02 * way[axis]!));
}

/** The length of the change between the ways of a face at two places. */
function wayChange(from: readonly number[], to: readonly number[]): number {
  const way = (p: readonly number[]): number[] => {
    const [ux, uy, uz, vx, vy, vz] = [3, 4, 5, 6, 7, 8].map((k) => p[k]! - p[k % 3]!) as [number, number, number, number, number, number];
    const cross: number[] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    return cross.map((value) => value / Math.hypot(...cross));
  };
  const [a, b] = [way(from), way(to)];
  return Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
}

test("garments are drawn where the fit lays them on the posed skin, each part by a track of its own", (): void => {
  const lift = [0.01, -0.02, 0.03];
  const { bare, dressed, seen } = dress((_, layers) => {
    for (const layer of layers) layer.forEach((value, at) => (layer[at] = value + lift[at % 3]!));
    return MET;
  });
  const posed: IPosedRig = pose(bare, 90);
  const tracks = dressed.solve(posed);
  assert.deepEqual(tracks.map(({ part: id }) => id), ["layer.patch", "layer.band", "layer.patch/stud"]);
  close(seen[0]!, draw(bare, posed, "body"), "posed skin");
  for (const { part: id, reach, keys: [key] } of tracks) {
    assert.equal(reach.length, 0);
    assert.equal(key!.surface.missed, undefined);
    if (id === "layer.patch/stud") continue;
    close(draw(bare, posed, id, key!.surface), draw(bare, posed, id).map((value, at) => value + lift[at % 3]!), id);
    // A face that is only moved keeps its normals.
    close(key!.surface.turns, new Array<number>(9).fill(0), `${id} normals`);
  }
  // The joints blend the corners of the patch and the stud unevenly here, by up to centimetres.
  // The stud follows the face of the patch and not its own joints, so it keeps its 0.02 m from it.
  const [cloth, , held] = tracks.map(({ part: id, keys: [key] }) => draw(bare, posed, id, key!.surface));
  close(held!, studOn(cloth!), "stud");
  const hung: number[] = draw(bare, posed, "layer.patch/stud");
  assert.ok(Math.hypot(...held!.slice(0, 3).map((value, axis) => value - hung[axis]! - lift[axis]!)) > 0.01);
  // The joints only turn what is added to its normals, so the length stays.
  const { turns } = tracks[2]!.keys[0]!.surface;
  for (let at: number = 0; at < 9; at += 3)
    assert.ok(Math.abs(Math.hypot(...turns.subarray(at, at + 3)) - wayChange(hung, held!)) < 1e-5);
});

test("a stud turns with the face of the cloth beneath it, and the cloth is lit as it lies", (): void => {
  // The first layer is laid in the plane `y = 3`, facing up.
  const { bare, dressed } = dress((_, [first]) => {
    first!.set([-1, 3, 0, 1, 3, 0, 0, 3, 0.4]);
    return MET;
  });
  const posed: IPosedRig = pose(bare, 0);
  const [cloth, , held] = dressed.solve(posed).map(({ keys: [key] }) => key!.surface);
  close(draw(bare, posed, "layer.patch", cloth), [-1, 3, 0, 1, 3, 0, 0, 3, 0.4], "cloth");
  // It keeps to the side of the cloth away from the way of the face.
  close(draw(bare, posed, "layer.patch/stud", held), [-0.1, 3.02, 0.2, 0.1, 3.02, 0.2, 0, 3.02, 0.1], "stud");
  // From the way of the face at rest, `-z`, to its way as it lies, `-y`.
  close(cloth!.turns, [0, 1, 2].flatMap(() => [0, -1, 1]), "normals");
});

test("cloth that the fit gives up follows the joints, and the reason is told once", (): void => {
  const { bare, dressed } = dress(() => ({
    success: false, findings: ["It tears."],
    regions: [{ name: "back", success: false, required: 1, uncovered: 0.5, unresolved: 0, reason: null }],
  }));
  const posed: IPosedRig = pose(bare, 60);
  const [first, ...others] = dressed.solve(posed);
  for (const { part: id, keys: [key] } of [first!, others[0]!]) close(key!.surface.shifts, new Array<number>(9).fill(0), id);
  // The stud lies on the patch that the joints carry, as on one that the fit has laid.
  close(
    draw(bare, posed, "layer.patch/stud", others[1]!.keys[0]!.surface),
    studOn(draw(bare, posed, "layer.patch")),
    "stud",
  );
  assert.deepEqual(first!.keys[0]!.surface.missed?.faults, ["It tears.", "back: 0.5 square metres are bare and 0 are not resolved."]);
  assert.ok(others.every(({ keys: [key] }) => key!.surface.missed === undefined));
});

test("garments ask for a new surface when a joint between their links turns, and not when all of them turn as one", (): void => {
  const { bare, dressed } = dress(() => MET);
  const { coordinates, links } = bare.poser!.rig;
  assert.deepEqual(dressed.skins.at(-1)!.reads.map((index) => links[coordinates[index]!.link]!.id), ["arm"]);
});

test("a dressed skin repeats the same pose after another and splits each proved hold", (): void => {
  const { dressed } = dress((body, layers) => {
    layers[0]![1] = body[13]!;
    return { success: false, findings: ["unfinished layer"], regions: [] };
  });
  const cloth = dressed.skins.at(-1)!;
  assert.deepEqual(cloth.depends, { links: [0, 1, 2], coordinates: [] });
  const first = cloth.draw(pose(dressed, 75));
  assert.notDeepEqual(cloth.draw(pose(dressed, 10)), first);
  assert.deepEqual(cloth.draw(pose(dressed, 75)), first);
  const surface = roundSolvedSkin(first);
  const tracks = cloth.split!({
    part: cloth.part, reach: cloth.reach, keys: [
      { second: 1, heldUntil: 2, surface },
      { second: 2, surface },
    ],
  });
  assert.equal(tracks.length, 3);
  for (const { keys } of tracks) {
    assert.deepEqual(keys.map(({ second, heldUntil }) => [second, heldUntil]), [[1, 2], [2, undefined]]);
    assert.equal("heldUntil" in keys[1]!, false);
  }
  assert.deepEqual(tracks.map(({ keys }) => keys[0]!.surface.missed?.faults), [["unfinished layer"], undefined, undefined]);
});

test("one fit reads the posed wearer and obstacle once and preserves failed layers and findings", (): void => {
  const obstacle: IAutoMovieMesh = {
    ...patch, skin: { influences: 1, joints: ["bar"], boneIndices: [0, 0, 0], weights: [1, 1, 1] },
  };
  const scene = {
    ...model,
    parts: [...model.parts, part("bar", obstacle)],
    rig: {
      ...model.rig!, rig: {
        ...model.rig!.rig,
        links: [...model.rig!.rig.links, ...["holder", "bar", "idle"].map((id) => ({ id, mass: null, solids: [] }))],
        joints: [...model.rig!.rig.joints!, turn("stand", "floor", "holder", 0),
          turn("lift", "holder", "bar", 0), turn("unused", "floor", "idle", 0)],
      },
    },
  };
  const bare = prepareModelSkins(scene);
  const failed = { success: false, findings: ["incomplete"], warnings: ["edge"], regions: [] };
  let calls = 0;
  const fit: IAutoMovieGarmentStretchFit = {
    wearer: { skin: "body", obstacles: ["bar", "absent"] },
    layers: [patch, band].map(({ positions }, i) => ({
      name: i ? "band" : "patch", positions: Float64Array.from(positions),
      color: { r: 1, g: 1, b: 1, a: 1, hex: null }, indices: [0, 1, 2],
    })),
    update: (body, layers, contacts, obstacles) => {
      ++calls;
      assert.equal(contacts, true);
      assert.deepEqual([...obstacles!.keys()], ["bar"]);
      layers[0]![1] = body[13]!;
      layers[0]![2] = obstacles!.get("bar")![2]!;
      return failed;
    },
  };
  const drawn = dressModelSkins(scene, bare, fit);
  const { links } = bare.poser!.rig;
  assert.deepEqual(drawn.skins.at(-1)!.depends!.links.map((i) => links[i]!.id).sort(),
    ["arm", "bar", "floor", "holder", "trunk"]);
  const prepare = AutoMovieGeometrySkinKeys.prepareGarmentFit;
  assert.equal(prepare(scene, bare, { ...fit, wearer: undefined }), undefined);
  assert.equal(prepare(scene, bare, { ...fit, layers: [] }), undefined);
  assert.equal(prepare({ parts: [] }, bare, fit), undefined);
  const read = prepare(scene, bare, fit)!;
  assert.equal(calls, 0);
  const bent = bare.poser!.pose({
    root: null, values: ["elbow", "lift"].map((of) => ({ coordinate: { of, axis: "bend" }, value: 90 })),
  });
  const one = read(bent);
  assert.equal(calls, 1);
  assert.equal(one.report, failed);
  assert.deepEqual([...one.layers[0]!.slice(1, 3)], [1, 2]);
  close(one.layers[1]!, draw(bare, bent, "layer.band"), "unwritten layer");
  const kept = one.layers.map((layer) => layer.slice());
  assert.notDeepEqual(read(bare.poser!.rest).layers, kept);
  assert.deepEqual(one.layers, kept);
  const again = read(bent);
  assert.deepEqual(again.layers, kept);
  assert.notEqual(again.layers[0], one.layers[0]);
  assert.equal(calls, 3);
});

test("a fit charges only the current pose and releases scratch after refusal and failure", () => {
  const bare = prepareModelSkins(model);
  const posed = pose(bare, 45);
  let fail = false;
  let observed: IAutoMovieWorkObserver | undefined;
  let calls = 0;
  const fit: IAutoMovieGarmentStretchFit = {
    wearer: { skin: "body", obstacles: ["layer.patch/stud", "absent"] },
    layers: [patch, band].map(({ positions }, i) => ({
      name: i ? "band" : "patch", positions: Float64Array.from(positions),
      color: { r: 1, g: 1, b: 1, a: 1, hex: null }, indices: [0, 1, 2],
    })),
    update(body, layers, _, obstacles, observer) {
      observed = observer;
      ++calls;
      if (fail) throw new Error("fit interrupted");
      layers[0]![1] = body[13]!;
      layers[1]![2] = obstacles!.get("layer.patch/stud")![2]!;
      return MET;
    },
  };
  const read = AutoMovieGeometrySkinKeys.prepareGarmentFit(model, bare, fit)!;
  const expected = AutoMovieGeometrySkinKeys.prepareGarmentFit(model, bare, fit)!(posed);
  const events: number[] = [];
  let operations = 0, traversed = 0, live = 0, peak = 0;
  let limit = Infinity;
  const work: IAutoMovieWorkObserver = {
    debit(resource, count = 1) {
      if (resource === "operations") operations += count;
      if (resource === "traversed") traversed += count;
    },
    reserve(bytes) {
      if (live + bytes > limit) throw new Error("scratch limit");
      live += bytes;
      peak = Math.max(peak, live);
      events.push(bytes);
      return () => {
        live -= bytes;
        events.push(-bytes);
      };
    },
  };
  assert.equal(read.placementBytes, 0);
  assert.deepEqual(read(posed, work), expected);
  assert.equal(read.placementBytes, 72);
  assert.equal(observed, work);
  // Three frames, two three-point layers, one six-point skin and one three-point obstacle.
  assert.equal(operations, 21 + 18 + 18 + 9);
  assert.equal(traversed, 8 * (21 + 2 * 18 + 18 + 9));
  const cold = [72, 144, 72, -72, -144, -72];
  assert.deepEqual(events, cold);
  assert.equal(peak, 288);
  peak = 0;
  assert.equal(live, 0);
  limit = 215;
  assert.throws(() => read(posed, work), /scratch limit/u);
  assert.equal(live, 0);
  assert.equal(calls, 2);
  limit = Infinity;
  fail = true;
  assert.throws(() => read(posed, work), /fit interrupted/u);
  assert.equal(live, 0);
  fail = false;
  const charged = operations;
  assert.deepEqual(read(posed), expected);
  assert.equal(observed, undefined);
  assert.equal(operations, charged);
  assert.deepEqual(read(posed, work), expected);
  assert.equal(operations - charged, 66);
  assert.deepEqual(events.slice(-4), [144, 72, -72, -144]);
  assert.equal(events.filter((value) => value === 72).length, 4);
  assert.equal(peak, 216);
  assert.equal(live, 0);

  const fresh = AutoMovieGeometrySkinKeys.prepareGarmentFit(model, bare, fit)!;
  limit = 71;
  assert.throws(() => fresh(posed, work), /scratch limit/u);
  assert.equal(fresh.placementBytes, 0);
  assert.equal(live, 0);
  limit = Infinity;
  fail = true;
  assert.throws(() => fresh(posed, work), /fit interrupted/u);
  assert.deepEqual(events.slice(-cold.length), cold);
  assert.equal(fresh.placementBytes, 72);
  assert.equal(live, 0);
  fail = false;
  assert.deepEqual(fresh(posed, work), expected);
  assert.deepEqual(events.slice(-4), [144, 72, -72, -144]);
  assert.equal(live, 0);
});

/** The model with other meshes for its layers and the stud, in cloth that rises by a centimetre. */
function dressIn(meshes: readonly IAutoMovieMesh[]): IModelSkins {
  const parts: IAutoMovieModelPart[] = model.parts.map((one, at) => at === 0 ? one : part(one.id, meshes[at - 1]!));
  return dressModelSkins({ ...model, parts }, prepareModelSkins(model), {
    wearer: { skin: "body", obstacles: [] },
    layers: ([["patch", patch], ["band", band]] as const).map(([name, { positions }]) =>
      ({ name, color: { r: 1, g: 1, b: 1, a: 1, hex: null }, positions: Float64Array.from(positions), indices: [0, 1, 2] })),
    update: (_, layers) => {
      for (const layer of layers) layer.forEach((value, at) => (layer[at] = value + (at % 3 === 2 ? 0.01 : 0)));
      return MET;
    },
  });
}
const HUNG: readonly IAutoMovieMesh[] = [hang(patch), hang(band), hang(stud, { x: 0, y: 1.8, z: 0.1 })];

test("a dressed pose that is solved, held and lit later is the one that is drawn at once", (): void => {
  const dressed: IModelSkins = dressIn(HUNG);
  const own = dressed.skins.at(-1)!;
  const [posed, other] = [pose(dressed, 70), pose(dressed, -20)];
  const solved = own.solve(posed);
  assert.equal(solved.shaded.length, 0);
  // Another pose between the two steps leaves no trace.
  own.draw(other);
  const surface = own.shade(posed, solved);
  assert.ok(surface.turns.some((value) => value !== 0));
  assert.deepEqual(surface, roundSolvedSkin(own.draw(posed)));
  assert.deepEqual(dressed.solve(posed), own.split!({ part: own.part, reach: own.reach, keys: [{ second: 0, surface }] }));
});

test("garments that name their joints in lists and rows of their own are drawn as with one list", (): void => {
  const plain: IModelSkins = dressIn(HUNG);
  /** The same skin over another list, each row with one more slot, which weighs nothing. */
  const relist = (mesh: IAutoMovieMesh, joints: string[]): IAutoMovieMesh => {
    const own = mesh.skin!;
    const stride: number = own.influences ?? 4;
    const boneIndices: number[] = [];
    const weights: number[] = [];
    for (let row: number = 0; row < own.weights.length; row += stride) {
      for (let slot: number = row; slot < row + stride; ++slot) {
        boneIndices.push(joints.indexOf(own.joints[own.boneIndices[slot]!]!));
        weights.push(own.weights[slot]!);
      }
      boneIndices.push(0);
      weights.push(0);
    }
    return { ...mesh, skin: { ...own, influences: stride + 1, joints, boneIndices, weights } };
  };
  const mixed: IModelSkins = dressIn([
    HUNG[0]!, relist(HUNG[1]!, ["arm", "trunk"]), relist(HUNG[2]!, ["floor", "arm", "trunk"]),
  ]);
  const posed: IPosedRig = pose(plain, 70);
  const expected = plain.solve(posed);
  for (const [index, { part: id, keys: [key] }] of mixed.solve(posed).entries()) {
    const { surface } = expected[index]!.keys[0]!;
    assert.ok(surface.shifts.some((value) => value !== 0));
    close(key!.surface.shifts, surface.shifts, id);
    close(key!.surface.turns, surface.turns, id);
  }
});

test("a garment that is not blended by its links as the others are is refused", (): void => {
  const own = HUNG[1]!.skin!;
  for (const [name, more] of Object.entries<Partial<typeof own>>({
    method: { method: "linear" },
    binds: { binds: own.joints.map(() => ({ translation: FIELD, rotation: STILL, scale: { x: 1, y: 1, z: 1 } })) },
    strain: { strain: { maximum: 1.1, radii: own.joints.map(() => 0.1) } },
    correctives: { correctives: { moved: [], folds: [] } },
  }))
    assert.throws(() => dressIn([HUNG[0]!, { ...HUNG[1]!, skin: { ...own, ...more } }, HUNG[2]!]), /by one blend/u, name);
});

test("cloth over a nearly collapsed blend tells how far it and its unit normals stay short, and over an ordinary one nothing", (): void => {
  const linear = (mesh: IAutoMovieMesh): IAutoMovieMesh => ({ ...mesh, skin: { ...mesh.skin!, method: "linear" } });
  // The last corner of the first layer hangs on both links by halves. The others hang on the arm.
  const dressed: IModelSkins = dressIn([hang(flat([-1, 2, 0.1, 1, 2, 0.1, 0, 1.5, 0.1])), HUNG[1]!, HUNG[2]!].map(linear));
  const degree: number = Math.PI / 180;
  const [sine, cosine] = [Math.sin(179.9 * degree), Math.cos(179.9 * degree)];
  /** The height over the elbow and the depth of a point after the turn. */
  const turned = (y: number, z: number): readonly [number, number] => [y * cosine - z * sine, y * sine + z * cosine];
  const upper = turned(1, 0.1);
  const whole = turned(0.5, 0.1);
  const last = [(0.5 + whole[0]) / 2, (0.1 + whole[1]) / 2] as const;
  // The blend shrinks the plane of the turn by sin(0.05 deg). The damping is a quarter of the square of sin(0.25 deg).
  const ratio: number = Math.sin(0.05 * degree) / Math.sin(0.25 * degree);
  const left: number = 0.25 / (ratio * ratio + 0.25);
  // The fit lifts all corners by a centimetre and the last one goes along by a part of it, so the face leans.
  const leanAt = (lift: number, own: number): number =>
    Math.atan2(upper[1] + lift - last[1] - own, upper[0] - last[0]);
  const turn: number = leanAt(0.01, 0.01 * (1 - left)) - leanAt(0, 0);
  const change: number = 2 * Math.abs(Math.sin(turn / 2));
  const [first, ...others] = dressed.solve(pose(dressed, 179.9)).map(({ keys: [key] }) => key!.surface.missed);
  assert.ok(Math.abs(first!.short! - 0.01 * left) < 1e-6, `${first!.short}`);
  assert.ok(change * left > 5e-3);
  assert.ok(Math.abs(first!.dulled! - change * left) < 1e-6, `${first!.dulled} instead of ${change * left}`);
  assert.equal(first!.faults, undefined);
  assert.deepEqual(others, [undefined, undefined]);
  assert.equal(dressed.solve(pose(dressed, 90))[0]!.keys[0]!.surface.missed, undefined);
});

test("layers that lie on each other follow an edit of the lowest one and its undo", (): void => {
  const names: readonly string[] = ["patch", "band", "coat"];
  // Farther up, the arm carries more of the last corner, so a bent pose tells the edit.
  const placed = (moved: number): number[] =>
    Array.from(patch.positions, (value, at) => at % 3 === 1 ? value + moved : value);
  /** The lowest layer rises by a centimetre, and each other one lies a tenth of a metre over the one beneath it. */
  const dressOver = (moved: number): IModelSkins => dressModelSkins(
    { ...model, parts: [part("body", skin), ...names.map((name) => part(`layer.${name}`, hang(flat(placed(moved)))))] },
    prepareModelSkins(model),
    {
      wearer: { skin: "body", obstacles: [] },
      layers: names.map((name) => ({
        name, color: { r: 1, g: 1, b: 1, a: 1, hex: null }, positions: Float64Array.from(placed(moved)), indices: [0, 1, 2],
      })),
      update: (_, layers) => {
        for (const [index, layer] of layers.entries())
          layer.forEach((value, at) => {
            layer[at] = (index === 0 ? value : layers[index - 1]![at]!) + (at % 3 === 2 ? (index === 0 ? 0.01 : 0.1) : 0);
          });
        return MET;
      },
    },
  );
  const first: IModelSkins = dressOver(0);
  const [still, bent] = [pose(first, 0), pose(first, 70)];
  const began = first.solve(bent);
  for (const moved of [0, 0.05, 0]) {
    const dressed: IModelSkins = dressOver(moved);
    const tracks = dressed.solve(still);
    assert.deepEqual(tracks.map(({ part: id }) => id), names.map((name) => `layer.${name}`));
    // At rest the joints move nothing, so a shift is the whole way of its corner.
    for (const [index, { keys: [key] }] of tracks.entries())
      close(key!.surface.shifts, [0, 1, 2].flatMap(() => [0, 0, 0.01 + 0.1 * index]), `${moved}, layer ${index}`);
    if (moved === 0) assert.deepEqual(dressed.solve(bent), began);
    else assert.notDeepEqual(dressed.solve(bent), began);
    // The first dressing is left as it was.
    assert.deepEqual(first.solve(bent), began);
  }
});

test("cloth lies on a wearer that is only scaled, through an edit of the scale and its undo", (): void => {
  const breathing: Pick<IAutoMovieModel, "rig" | "parts" | "outputs"> = {
    parts: [part("body", skin), part("layer.patch", hang(patch))],
    rig: { ...model.rig!, rig: { ...model.rig!.rig, channels: [{ id: "breath", unit: "share", range: null, rest: 0 }] } },
  };
  /** The places of the skin that the cloth is given, half a breath in. */
  const wornAt = (factor: number, elbow: number): readonly number[] => {
    const outputs: IAutoMovieModel["outputs"] = [{ channel: "breath", factor, to: { type: "scale", part: "body", axis: "y" } }];
    const bare: IModelSkins = prepareModelSkins({ ...breathing, outputs });
    // Without folds, contact or strain the wearer has no skin of its own to solve.
    assert.deepEqual(bare.skins, []);
    const seen: number[][] = [];
    const dressed: IModelSkins = dressModelSkins({ ...breathing, outputs }, bare, {
      wearer: { skin: "body", obstacles: [] },
      layers: [{
        name: "patch", color: { r: 1, g: 1, b: 1, a: 1, hex: null }, positions: Float64Array.from(patch.positions), indices: [0, 1, 2],
      }],
      update: (posed) => {
        seen.push(Array.from(posed));
        return MET;
      },
    });
    assert.deepEqual(dressed.skins.at(-1)!.depends!.coordinates, [bare.poser!.rig.coordinates.length - 1]);
    dressed.solve(bare.poser!.pose({
      root: null,
      values: [{ coordinate: { of: "breath" }, value: 0.5 }, { coordinate: { of: "elbow", axis: "bend" }, value: elbow }],
    }));
    assert.equal(seen.length, 1);
    return seen[0]!;
  };
  for (const factor of [1, 2, 1]) {
    const scale: number = 1 + factor / 2;
    close(
      wornAt(factor, 0), Array.from(skin.positions, (value, at) => at % 3 === 1 ? scale * value : value), `${factor}, straight`,
    );
    // The arm turns about its joint at one metre and takes the way above it to +Z.
    close(
      wornAt(factor, 90),
      [-1, 0, 0, 1, 0, 0, -1, scale, 0, 1, scale, 0, -1, 1, 2 * scale - 1, 1, 1, 2 * scale - 1],
      `${factor}, bent`,
    );
  }
});

test("a model without its layers or without a named wearer keeps its skins", (): void => {
  const bare: IModelSkins = prepareModelSkins(model);
  const fit = { layers: [], update: () => MET };
  assert.equal(dressModelSkins(model, bare, fit), bare);
  const lone = { ...fit, wearer: { skin: "body", obstacles: [] }, layers: [{ name: "hat" }] as unknown as IAutoMovieGarmentStretchFit["layers"] };
  assert.equal(dressModelSkins(model, bare, lone), bare);
});

test("prepareModelSkins indexes rig readings and coordinates once across many corrective targets", (): void => {
  const count: number = 30;
  let readingIdReads: number = 0;
  const links = [{ id: "root", mass: null, solids: [] }];
  const joints = [];
  const readings = [];
  const targets = [];
  for (let i: number = 0; i < count; ++i) {
    const linkId: string = `link_${i}`;
    const jointId: string = `joint_${i}`;
    const readingId: string = `read_${i}`;
    links.push({ id: linkId, mass: null, solids: [] });
    joints.push(turn(jointId, i === 0 ? "root" : `link_${i - 1}`, linkId, 0.1));
    readings.push({
      get id(): string {
        ++readingIdReads;
        return readingId;
      },
      joint: jointId,
      axes: [{ id: "a", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }],
    });
    targets.push({
      name: `corr_${i}`,
      positions: new Array<number>(skin.positions.length).fill(0),
      normals: null,
      weight: {
        factors: [{
          coordinate: { of: readingId, axis: "a" },
          curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] },
        }],
      },
    });
  }
  const riggedMesh: IAutoMovieMesh = {
    ...skin,
    skin: {
      ...skin.skin!,
      joints: ["link_0", "link_1"],
      correctives: { moved: [], folds: [] },
    },
    targets,
  };
  const prepared: IModelSkins = prepareModelSkins({
    parts: [part("body", riggedMesh)],
    rig: {
      root: { position: FIELD, rotation: STILL },
      readings,
      rig: { type: "rig", id: "many", links, joints },
    },
  });
  assert.equal(prepared.skins.length, 1);
  const readsBefore: number = readingIdReads;
  const reads: readonly number[] = prepared.skins[0]!.reads;
  const listReadsCount: number = readingIdReads - readsBefore;
  assert.equal(reads.length, count);
  // Old listReads() scanned rig.readings.find per target (465 id reads);
  // indexing readings once reads reading.id once per reading (30 reads).
  assert.ok(listReadsCount <= count, `expected <= ${count} listReads reading.id reads, got ${listReadsCount}`);
});

test("interleaved riders keep the first nearest face and its weights across poses and new bindings", (): void => {
  // The unindexed patch has coincident faces with different first edges.
  // The band has more corners than vertices and the lining carries nothing.
  const first: number[] = [-1, 1, 0, 1, 1, 0, 0, 2, 0];
  const other: number[] = [1, 1, 0, -1, 1, 0, 0, 2, 0];
  const onBand: IAutoMovieMesh = {
    ...flat([...first, 0, 0, 0]), indices: [0, 1, 2, 0, 3, 1],
  };
  const bare: IModelSkins = prepareModelSkins(model);
  const posed: IPosedRig = pose(bare, 0);
  const color = { r: 1, g: 1, b: 1, a: 1, hex: null };
  for (const count of [0, 1, 8, 16]) {
    for (const reversed of [false, true]) {
      const cloth: IAutoMovieMesh = {
        ...flat(reversed ? [...other, ...first] : [...first, ...other]), indices: null,
      };
      const fabrics = [["band", onBand], ["lining", band], ["patch", cloth]] as const;
      const buttons = Array.from({ length: count }, (_, i) => {
        const layer: string = i % 3 === 1 ? "band" : "patch";
        const id: string = `layer.${layer}/strip/stud${i}`;
        const y: number = i % 3 === 0 ? 1.25 : 1.5;
        const face: IAutoMovieMesh = flat([-0.1, y - 0.1, 0.1, 0.1, y - 0.1, 0.1, 0, y + 0.2, 0.1]);
        return { id, layer, y, solid: part(id, hang(face, { x: 0, y, z: 0 })) };
      });
      if (reversed) buttons.reverse();
      const parts = [
        part("body", skin),
        ...fabrics.map(([name, mesh]) => part("layer." + name, hang(mesh))),
        ...buttons.map(({ solid }) => solid),
      ];
      let collapse: boolean = false;
      const dressed: IModelSkins = dressModelSkins({ ...model, parts }, bare, {
        wearer: { skin: "body", obstacles: [] },
        layers: fabrics.map(([name, { positions, indices }]) => ({
          name, color, positions: Float64Array.from(positions),
          indices: indices ? Array.from(indices) : [0, 1, 2, 3, 4, 5],
        })),
        update: (_, [belt, , top]) => {
          for (let i: number = 2; i < belt!.length; i += 3) belt![i] = 0.25;
          // Stretch the first face about its bottom edge and send the
          // coincident one away. Only the attachment point should stretch.
          for (let i: number = 0; i < 9; i += 3) {
            top![i + 1] = collapse ? 1 : 2 * top![i + 1]! - 1;
            top![i + 2] = reversed ? 0.5 : 0;
            top![i + 11] = 1;
          }
          return MET;
        },
      });
      for (collapse of [false, true, false]) {
        const tracks = dressed.solve(posed).slice(fabrics.length);
        assert.deepEqual(tracks.map(({ part }) => part), buttons.map(({ id }) => id));
        for (const [i, { id, layer, y }] of buttons.entries()) {
          const { shifts, turns } = tracks[i]!.keys[0]!.surface;
          const delta: number[] = layer === "band" ? [0, 0, 0.25] : [0, collapse ? 0 : y - 1, !collapse && reversed ? 0.5 : 0];
          close(shifts, [...delta, ...delta, ...delta], id);
          close(turns, new Array<number>(9).fill(0), id);
        }
      }
    }
  }
});

test("a solid across a fold of the cloth tells by how much its distance changes, from a millimetre up", (): void => {
  // Two halves meet at `x = 0`. The stud lies 20 mm before the right one and reaches 50 mm over the left one.
  const folding: IAutoMovieMesh = {
    ...flat([-0.5, 1.2, 0.1, 0, 1.2, 0.1, 0.5, 1.2, 0.1, -0.5, 1.8, 0.1, 0, 1.8, 0.1, 0.5, 1.8, 0.1]),
    indices: [0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4],
  };
  const over: IAutoMovieMesh = flat([-0.05, 1.45, 0.12, 0.15, 1.4, 0.12, 0.15, 1.55, 0.12]);
  const parts = [
    part("body", skin), part("layer.patch", hang(folding)),
    part("layer.patch/stud", hang(over, { x: 0.1, y: 1.5, z: 0.1 })),
  ];
  const bare: IModelSkins = prepareModelSkins(model);
  let sine: number = 0;
  const dressed: IModelSkins = dressModelSkins({ ...model, parts }, bare, {
    wearer: { skin: "body", obstacles: [] },
    layers: [{
      name: "patch", color: { r: 1, g: 1, b: 1, a: 1, hex: null },
      positions: Float64Array.from(folding.positions), indices: Array.from(folding.indices!),
    }],
    update: (_, [cloth]) => {
      for (const vertex of [0, 3]) {
        cloth![3 * vertex] = -0.5 * Math.sqrt(1 - sine * sine);
        cloth![3 * vertex + 2] = 0.1 + 0.5 * sine;
      }
      return MET;
    },
  });
  // The left half turns about the fold by an angle `a`. The far corner of the stud then lies
  // `20 cos(a) - 50 sin(a)` mm before it. At a sine of 0.019 that changes by 0.95 mm.
  for (const [turned, told] of [[0, null], [0.019, null], [0.021, "1.1"], [0.6, "34.0"]] as const) {
    sine = turned;
    const [cloth, held] = dressed.solve(pose(bare, 0)).map(({ keys: [key] }) => key!.surface);
    assert.deepEqual(
      cloth!.missed?.faults,
      told === null ? undefined : [`layer.patch/stud: its distance from the cloth beneath changes by ${told} mm.`],
      `${turned}`,
    );
    // The right half stays, and the stud on it.
    close(held!.shifts, new Array<number>(9).fill(0), "stud");
  }
});

test("prepareRider keeps multi-vertex solid riders locked to their cloth face across repeated poses", (): void => {
  const bare: IModelSkins = prepareModelSkins(model);
  const color = { r: 1, g: 1, b: 1, a: 1, hex: null };
  let phase: number = 0;
  const dressed: IModelSkins = dressModelSkins(model, bare, {
    wearer: { skin: "body", obstacles: [] },
    layers: ([["patch", patch], ["band", band]] as const).map(([name, { positions }]) =>
      ({ name, color, positions: Float64Array.from(positions), indices: [0, 1, 2] })),
    update: (_, [first]) => {
      if (phase === 0) first!.set([-1, 3, 0, 1, 3, 0, 0, 3, 0.4]);
      else first!.set([-1, 2, 0.5, 1, 2, 0.5, 0, 1.6, 0.5]);
      return MET;
    },
  });
  const posed: IPosedRig = pose(bare, 0);
  const [, , held0] = dressed.solve(posed).map(({ keys: [key] }) => key!.surface);
  close(draw(bare, posed, "layer.patch/stud", held0), [-0.1, 3.02, 0.2, 0.1, 3.02, 0.2, 0, 3.02, 0.1], "stud pose 0");
  phase = 1;
  const [, , held1] = dressed.solve(posed).map(({ keys: [key] }) => key!.surface);
  close(draw(bare, posed, "layer.patch/stud", held1), [-0.1, 1.8, 0.52, 0.1, 1.8, 0.52, 0, 1.9, 0.52], "stud pose 1");
});
