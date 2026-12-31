import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSkin } from "./IModelSkin";
import type { IModelSkins } from "./IModelSkins";
import { prepareModelSkins } from "./prepareModelSkins";

const ORIGIN = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };
const HINGE = { id: "bend", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 };

/** Each link behind its parent, a metre above it. The joint to a link has its name. */
const LINKS = [
  ["trunk", "floor"], ["arm", "trunk"], ["hand", "arm"], ["cap", "trunk"], ["ear", "cap"],
  ["head", "trunk"], ["brow", "head"], ["tail", "floor"], ["tip", "tail"],
] as const;

const model = (mesh: IAutoMovieMesh): Pick<IAutoMovieModel, "rig" | "parts" | "outputs"> => ({
  parts: [{ id: "body", name: "body", geometry: { type: "mesh", mesh }, material: null, attachedBone: null, transform: null }],
  outputs: [{ channel: "puff", factor: 2, to: { type: "morph", target: "cheeks" } }],
  rig: {
    root: { position: ORIGIN, rotation: STILL },
    readings: [{ id: "frown", joint: "brow", axes: [{ ...HINGE, id: "in" }] }],
    rig: {
      type: "rig", id: "body",
      links: ["floor", ...LINKS.map(([id]) => id)].map((id) => ({ id, mass: null, solids: [] })),
      joints: LINKS.map(([id, parent]) => ({
        id, parent, child: id, frame: { position: { x: 0, y: 1, z: 0 }, rotation: STILL },
        motion: { type: "axes", axes: [HINGE] },
      })),
      channels: ["mute", "puff"].map((id) => ({ id, unit: "share", range: null, rest: 0 })),
    },
  },
});

/** A strip whose lower and upper half hang on one of two links each. */
const strip = (joints: string[], more: Partial<IAutoMovieMesh> = {}): IAutoMovieMesh => ({
  positions: [-1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0, -1, 3, 0, 1, 3, 0],
  normals: null, uvs: null, indices: [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4],
  skin: { influences: 1, joints, boneIndices: [0, 0, 0, 1, 1, 1], weights: [1, 1, 1, 1, 1, 1] },
  ...more,
});

/** A field about a point of the plane `z = 0`, which ends where `alpha r^3` is 0.3. For 2.4 that is half a metre off. */
const ball = (x: number, y: number, alpha: number = 2.4): IAutoMovieImplicitRegion => ({
  centres: [x, y, 0], alphas: [alpha], betas: [0, 0, 0], radius: 0.3,
  bounds: [x - 0.5, y - 0.5, -0.5, x + 0.5, y + 0.5, 0.5],
});

/**
 * The strip on the trunk and the arm, with a fold where the arm turns. A ball that hangs 1.15 m below
 * the joint of the tail comes to the corner (1, 1, 0) at a quarter turn.
 */
const pressed = (more: Partial<NonNullable<IAutoMovieMesh["skin"]>> = {}): IAutoMovieMesh => {
  const base: IAutoMovieMesh = strip(["trunk", "arm"]);
  return {
    ...base,
    normals: base.positions.map((_, at) => at % 3 === 2 ? 1 : 0),
    targets: [{ name: "cheeks", indices: [1], positions: [0, 0, 0.1], normals: null }],
    contact: {
      regions: [ball(0.8, 1), ball(0, -0.15)], carriers: ["trunk", "tail"],
      vertexRegions: [0, 0, 0, -1, -1, -1], pairs: [[0, 1]], clearance: 0.001,
    },
    skin: {
      ...base.skin!,
      correctives: {
        moved: [2],
        folds: [{
          center: { x: 0, y: 2, z: 0 }, radius: { x: 2, y: 2, z: 2 }, plateau: 0, share: 0.5, passes: 1, from: 0.1, to: 1,
          swings: [{ bone: "arm", parent: "trunk", axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 } }],
        }],
      },
      ...more,
    },
  };
};

describe("prepareModelSkins", (): void => {
  test("a skin names every frame and value of the rig that its surface reads", (): void => {
    const drivenBy = (of: string, axis: string): IAutoMovieMeshMorphTarget => ({
      name: `by ${of}`, indices: [0], positions: [0, 0, 0.1], normals: null,
      weight: { factors: [{ coordinate: { of, axis }, curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] } }] },
    });
    const base: IAutoMovieMesh = strip(["hand", "hand"]);
    const { poser, skins: [skin] }: IModelSkins = prepareModelSkins(model({
      ...base,
      skin: {
        ...base.skin!,
        correctives: {
          moved: [2],
          folds: [{
            center: { x: 0, y: 2, z: 0 }, radius: { x: 2, y: 2, z: 2 }, plateau: 0, share: 0.5, passes: 1, from: 0.1, to: 1,
            swings: [{ bone: "tip", parent: "floor", axis: { x: 0, y: 0, z: 1 }, toward: { x: 1, y: 0, z: 0 } }],
          }],
        },
      },
      contact: { regions: [], carriers: ["ear"], vertexRegions: [-1, -1, -1, -1, -1, -1], pairs: [], clearance: 0 },
      targets: [
        drivenBy("arm", "bend"), drivenBy("frown", "in"), drivenBy("nothing", "bend"),
        { name: "cheeks", indices: [0], positions: [0, 0, 0.1], normals: null },
      ],
    }));
    const { links, coordinates } = poser!.rig;
    // The joint of the skin asks for all links above it, the carrier and the swing for their own ones alone,
    // and the reading for both sides of its joint. The cap, the tail and the other channel are read by nothing.
    assert.deepEqual(
      skin!.depends!.links.map((link) => links[link]!.id),
      ["floor", "trunk", "arm", "hand", "ear", "head", "brow", "tip"],
    );
    assert.deepEqual(skin!.depends!.coordinates.map((one) => coordinates[one]!.of), ["arm", "puff"]);
  });

  test("a strained surface keeps every bit while only links move that it does not name", (): void => {
    const base: IAutoMovieMesh = strip(["trunk", "arm"]);
    const strain = { maximum: 1.1, radii: [0.2, 0.2] };
    const rigid = prepareModelSkins(model({ ...base, skin: { ...base.skin!, strain } }));
    // A singly weighted vertex is pinned. Only the middle row of this strip can relax.
    const { poser, skins: [skin] }: IModelSkins = prepareModelSkins(model({
      ...base, skin: {
        ...base.skin!, strain, influences: 2,
        boneIndices: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
        weights: [1, 0, 1, 0, 0.5, 0.5, 0.5, 0.5, 0, 1, 0, 1],
      },
    }));
    const { links } = poser!.rig;
    assert.deepEqual(skin!.depends!.links.map((link) => links[link]!.id), ["floor", "trunk", "arm"]);
    assert.deepEqual(skin!.depends!.coordinates, []);
    const pose = (arm: number, others: number) => poser!.pose({
      root: null,
      values: LINKS.map(([of]) => ({ coordinate: { of }, value: of === "trunk" ? 10 : of === "arm" ? arm : others })),
    });
    const drawAt = (arm: number, others: number): ReturnType<IModelSkin["draw"]> => skin!.draw(pose(arm, others));
    assert.equal(rigid.skins[0]!.draw(pose(40, 0)).vertices.length, 0);
    const bent = drawAt(40, 0);
    assert.ok(bent.vertices.length > 0);
    assert.deepEqual(drawAt(40, 25), bent);
    assert.notDeepEqual(drawAt(41, 0), bent);
  });

  test("an edit draws as a fresh preparation, there and back, and keeps the parts that read nothing of it", (): void => {
    const stripMesh = pressed({ strain: { maximum: 1.1, radii: [0.2, 0.2] } });
    // Split the lower left point across the two faces. Only one copy gets a hard normal below.
    const mesh: IAutoMovieMesh = {
      ...stripMesh,
      positions: [...stripMesh.positions, -1, 1, 0],
      normals: [...stripMesh.normals!, 0, 0, 1],
      indices: [0, 1, 3, 6, 3, 2, 2, 3, 5, 2, 5, 4],
      skin: { ...stripMesh.skin!, boneIndices: [0, 0, 0, 1, 1, 1, 0], weights: [1, 1, 1, 1, 1, 1, 1] },
      contact: { ...stripMesh.contact!, vertexRegions: [0, 0, 0, -1, -1, -1, 0] },
    };
    const whole: ReturnType<typeof model> = model(mesh);
    const wearing = (edit: Partial<IAutoMovieMesh>): ReturnType<typeof model> =>
      ({ ...whole, parts: model({ ...mesh, ...edit }).parts });
    const names = ["strain", "folds", "normals", "contact", "solver"] as const;
    const edits: Record<string, readonly [edited: ReturnType<typeof model>, kept: readonly string[]]> = {
      targets: [
        wearing({ targets: [{ name: "cheeks", indices: [1], positions: [0, 0, 0.05], normals: null }] }),
        ["strain", "folds", "normals", "contact"],
      ],
      outputs: [
        { ...whole, outputs: [{ channel: "puff", factor: 3, to: { type: "morph", target: "cheeks" } }] }, names,
      ],
      normals: [wearing({ normals: [...stripMesh.normals!, 0.6, 0, 0.8] }), ["strain", "folds"]],
      links: [
        {
          ...whole,
          rig: {
            ...whole.rig!,
            rig: {
              ...whole.rig!.rig,
              joints: whole.rig!.rig.joints!.map((joint) => joint.id === "arm"
                ? { ...joint, frame: { ...joint.frame, position: { x: 0, y: 1.2, z: 0 } } }
                : joint),
            },
          },
        },
        ["strain"],
      ],
      "one region of the contact": [
        wearing({ contact: { ...mesh.contact!, regions: [mesh.contact!.regions[0]!, ball(0, -0.15, 3)] } }),
        ["strain", "folds", "normals"],
      ],
      weights: [wearing({ skin: { ...mesh.skin!, boneIndices: [0, 0, 1, 1, 1, 1, 0] } }), ["contact"]],
    };
    const drawn = ({ poser, skins: [skin] }: IModelSkins): ReturnType<IModelSkin["draw"]> => skin!.draw(poser!.pose({
      root: null,
      values: [["arm", 40], ["tail", 90], ["puff", 0.5]].map(([of, value]) =>
        ({ coordinate: { of: of as string }, value: value as number })),
    }));
    const base: IModelSkins = prepareModelSkins(whole);
    const first = drawn(base);
    assert.ok(first.vertices.includes(1), "the ball on the tail presses the skin");
    assert.equal(prepareModelSkins(whole, base).skins[0], base.skins[0]);
    for (const [name, [edited, kept]] of Object.entries(edits)) {
      const after: IModelSkins = prepareModelSkins(edited, base);
      const [before, now] = [base.skins[0]!.prepared!, after.skins[0]!.prepared!];
      assert.deepEqual(names.filter((one) => before[one] === now[one]), kept, name);
      const changed = drawn(after);
      assert.deepEqual(changed, drawn(prepareModelSkins(edited)), name);
      assert.notDeepEqual(changed, first, name);
      assert.deepEqual(drawn(prepareModelSkins(whole, after)), first, `${name}, undone`);
      // The edited shape shares parts with the first one and leaves it as it was.
      assert.deepEqual(drawn(base), first, `${name}, beside`);
    }
  });

  test("the signals of a skin are zero where nothing sets in, and tell each fold, pair and driven target apart", (): void => {
    const mesh: IAutoMovieMesh = pressed();
    const { poser, skins: [skin] }: IModelSkins = prepareModelSkins(model({
      ...mesh,
      targets: [...mesh.targets!, {
        name: "by arm", indices: [5], positions: [0, 0, 0.1], normals: null,
        weight: { factors: [{
          coordinate: { of: "arm", axis: "bend" }, curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] },
        }] },
      }],
    }));
    const read = (arm: number, tail: number): { signals: number[]; folded: boolean; pushed: boolean } => {
      const posed = poser!.pose({
        root: null, values: [{ coordinate: { of: "arm" }, value: arm }, { coordinate: { of: "tail" }, value: tail }],
      });
      const { corrected, vertices } = skin!.solve(posed);
      return {
        signals: [...skin!.signals!(posed)], folded: corrected.some((one) => one !== 0), pushed: vertices.length > 0,
      };
    };
    assert.deepEqual(read(0, 0), { signals: [0, 0, 0], folded: false, pushed: false });
    // The fold sets in at a tenth of a radian, between five and eight degrees, and is whole at one radian.
    const below = read(5, 0);
    assert.deepEqual([below.signals[0], below.folded], [0, false]);
    const beside = read(8, 0);
    const way: number = ((8 * Math.PI) / 180 - 0.1) / 0.9;
    assert.ok(Math.abs(beside.signals[0]! - way * way * (3 - 2 * way)) < 1e-12);
    assert.ok(beside.folded);
    const whole = read(90, 0);
    assert.equal(whole.signals[0], 1);
    assert.ok(Math.abs(whole.signals[2]! - 1) < 1e-12);
    // The tail swings a cube of a metre about its joint. Its box meets the other one before the ball within it presses.
    for (let tail: number = 0; tail <= 90; tail += 10) {
      const [sine, cosine] = [Math.sin((tail * Math.PI) / 180), Math.cos((tail * Math.PI) / 180)];
      const half: number = 0.5 * (sine + cosine);
      const [x, y] = [1.15 * sine, 1 - 1.15 * cosine];
      const overlap: number = Math.max(0, Math.min(
        Math.min(1.3, x + half) - Math.max(0.3, x - half), Math.min(1.5, y + half) - Math.max(0.5, y - half), 1,
      ));
      const { signals, pushed } = read(0, tail);
      assert.ok(Math.abs(signals[1]! - overlap) < 1e-12, `${tail}: ${signals[1]} against ${overlap}`);
      if (signals[1] === 0) assert.equal(pushed, false, `${tail}`);
      if (tail === 90) assert.ok(pushed);
    }
    assert.equal(read(0, 10).signals[1], 0);
    assert.ok(read(0, 20).signals[1]! > 0);
  });

  test("a part that names a joint, a carrier or a side of a fold that the rig lacks is lost and stays at rest", (): void => {
    const mesh: IAutoMovieMesh = pressed();
    const swinging = (side: "bone" | "parent"): IAutoMovieMesh => {
      const correctives = mesh.skin!.correctives!;
      const folds = correctives.folds.map((fold) =>
        ({ ...fold, swings: fold.swings.map((swing) => ({ ...swing, [side]: "absent" })) }));
      return { ...mesh, skin: { ...mesh.skin!, correctives: { ...correctives, folds } } };
    };
    assert.deepEqual(prepareModelSkins(model(mesh)).lost, []);
    for (const [name, torn] of Object.entries({
      joint: { ...mesh, skin: { ...mesh.skin!, joints: ["trunk", "absent"] } },
      carrier: { ...mesh, contact: { ...mesh.contact!, carriers: ["trunk", "absent"] } },
      "bone of a fold": swinging("bone"),
      "parent of a fold": swinging("parent"),
    })) {
      const { poser, skins, lost, solve }: IModelSkins = prepareModelSkins(model(torn));
      assert.deepEqual(lost, ["body"], name);
      assert.deepEqual(skins, [], name);
      assert.deepEqual(solve(poser!.pose({ root: null, values: [{ coordinate: { of: "arm" }, value: 40 }] })), [], name);
    }
  });
});
