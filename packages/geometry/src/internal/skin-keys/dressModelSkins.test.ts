import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSkinSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import { linkBones } from "../rig-pose/linkBones";
import { prepareSkinHanging } from "../skinning/prepareSkinHanging";
import { prepareSkinMesh } from "../skinning/prepareSkinMesh";
import type { IModelSkins } from "./IModelSkins";
import { dressModelSkins } from "./dressModelSkins";
import { prepareModelSkins } from "./prepareModelSkins";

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
    close(draw(bare, posed, id, key!.surface), draw(bare, posed, id).map((value, at) => value + lift[at % 3]!), id);
    // A face that is only moved keeps its normals.
    close(key!.surface.turns, new Array<number>(9).fill(0), `${id} normals`);
    assert.equal(key!.surface.missed, undefined);
  }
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
  for (const { part: id, keys: [key] } of [first!, ...others]) close(key!.surface.shifts, new Array<number>(9).fill(0), id);
  assert.deepEqual(first!.keys[0]!.surface.missed?.faults, ["It tears.", "back: 0.5 square metres are bare and 0 are not resolved."]);
  assert.ok(others.every(({ keys: [key] }) => key!.surface.missed === undefined));
});

test("garments ask for a new surface when a joint between their links turns, and not when all of them turn as one", (): void => {
  const { bare, dressed } = dress(() => MET);
  const { coordinates, links } = bare.poser!.rig;
  assert.deepEqual(dressed.skins.at(-1)!.reads.map((index) => links[coordinates[index]!.link]!.id), ["arm"]);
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
