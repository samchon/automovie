import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometrySurfaceClearanceOperations } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

function measureSkin(links: IAutoMovieRigLink[], mesh: IAutoMovieMesh) {
  const frames = new Map(links.map(({ id }) => [id, STILL]));
  const part: IAutoMovieModelPart = {
    id: "cover", name: null, attachedBone: null, material: null, transform: null,
    geometry: { type: "mesh", mesh },
  };
  let probes = 0;
  const solids = new Map([...AutoMovieGeometrySurfaceClearanceOperations.linkSolids(links)].map(([id, queries]) => [
    id,
    queries.map(({ id, distance }) => ({
      id,
      distance(point: IAutoMovieRigidTransform["position"]) {
        ++probes;
        return distance(point);
      },
    })),
  ] as const));
  const { far, lost } = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn(links, [part], null, frames, solids);
  const drawn = AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance({
    links, frames, drawing: [part], rootLinkId: links[0]!.id,
    partsByLink: new Map(), placedPartIds: new Set(),
  });
  return { probes, result: { far: [...far], lost, drawn } };
}

const roller: IAutoMovieRigLink = {
  id: "roller", mass: null,
  solids: [{
    kind: "cylinder", id: "drum", material: "steel", transform: STILL,
    radius: 1, halfLength: 1,
  }],
};

test.each([8, 16])("skinDrawn measures physical rows once across %i split texture faces", (faces) => {
  const positions: number[] = [];
  const vertices: number[] = [];
  const uvs: number[] = [];
  for (let face = 0; face < faces; ++face) {
    positions.push(0, 0, 0, 1.25, face / faces, 0, 1.25, (face + 1) / faces, 0);
    vertices.push(faces + 1, face, face + 1);
    uvs.push(0, 0, 1, 0, 1, 1);
  }
  const mesh: IAutoMovieMesh = {
    positions: Float32Array.from(positions), indices: null, normals: null, uvs,
    physicalVertices: {
      sources: [{ domain: "shell", id: 31, count: faces + 2 }], vertices,
    },
    skin: {
      joints: [roller.id], influences: 1,
      weights: new Float32Array(vertices.length).fill(1),
      boneIndices: new Uint16Array(vertices.length),
    },
  };
  const original = structuredClone(mesh);
  const direct = measureSkin([roller], { ...mesh, physicalVertices: undefined });
  const reduced = measureSkin([roller], mesh);
  assert.deepEqual(direct.result, { far: [["roller", 0.25]], lost: false, drawn: { roller: 0.25 } });
  assert.deepEqual(reduced.result, direct.result);
  assert.deepEqual(mesh, original);
  assert.equal(direct.probes, 3 * faces);
  assert.ok(reduced.probes <= faces + 2, `${reduced.probes} probes for ${faces + 2} physical points`);
});

test("skinDrawn rechecks source positions, winning joints and live solids after edits", () => {
  const positions = [1, 0, 0, 0, 0, 0, 0, 0.5, 0, 1, 0, 0];
  const weights = [1, 0, 1, 0, 1, 0, 0.5, 0.5];
  const vertices: (number | null)[] = [2, 0, 1, 2];
  const mesh: IAutoMovieMesh = {
    positions, indices: [0, 1, 2, 3, 2, 1], normals: null, uvs: null,
    physicalVertices: { sources: [{ domain: "rim", id: 2, count: 3 }], vertices },
    skin: {
      joints: ["roller", "shaft"], influences: 2,
      boneIndices: [0, 1, 0, 1, 0, 1, 0, 1], weights,
    },
  };
  let shaft: IAutoMovieRigLink = {
    id: "shaft", mass: null,
    solids: [{ kind: "sphere", id: "hub", transform: STILL, material: "steel", radius: 0.5 }],
  };
  function check(probes: number, drawn: Record<string, number>): void {
    const direct = measureSkin([roller, shaft], { ...mesh, physicalVertices: undefined });
    const current = measureSkin([roller, shaft], mesh);
    assert.deepEqual(current.result.drawn, drawn);
    assert.deepEqual(current.result, direct.result);
    assert.equal(current.probes, probes);
  }
  check(3, { roller: 0, shaft: 0 });
  for (const x of [1 + Number.EPSILON, 1 - Number.EPSILON, 1]) {
    positions[9] = x;
    check(x === 1 ? 3 : 4, { roller: Math.max(0, x - 1), shaft: 0 });
  }
  vertices[3] = null;
  check(4, { roller: 0, shaft: 0 });
  vertices[3] = 2;
  weights[6] = 0;
  weights[7] = 1;
  // The shared triangle asks the hub for both corners of the roller, and the drum for the corner of the shaft.
  check(4 + 3, { roller: 0, shaft: 0.5 });
  shaft = { ...shaft, solids: [{ kind: "sphere", id: "hub", transform: STILL, material: "steel", radius: 0.25 }] };
  check(4 + 3, { roller: 0, shaft: 0.75 });
  weights[6] = weights[7] = 0.5;
  check(3, { roller: 0, shaft: 0 });
});

test("skinDrawn keeps per-face compound bounds and missing owners across chart copies", () => {
  const link: IAutoMovieRigLink = {
    id: "bracket", mass: null,
    solids: [0, 3].map((x) => ({
      kind: "sphere", id: String(x), radius: 1, material: "steel",
      transform: { ...STILL, position: { x, y: 0, z: 0 } },
    })),
  };
  const joints = ["bracket"];
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 3, 0, 0, 0, 0.25, 0, 0, 0, 0],
    indices: [0, 1, 2, 3, 2, 1], normals: null, uvs: null,
    physicalVertices: {
      sources: [{ domain: "left", id: 2 }, { domain: "right", id: 2, count: 2 }],
      vertices: [0, 1, 2, 0],
    },
    skin: { joints, influences: 1, boneIndices: [0, 0, 0, 0], weights: [1, 1, 1, 1] },
  };
  const direct = measureSkin([link], { ...mesh, physicalVertices: undefined });
  const reduced = measureSkin([link], mesh);
  assert.equal(direct.probes, 8);
  assert.equal(reduced.probes, 6);
  assert.deepEqual(reduced.result, direct.result);
  assert.deepEqual(reduced.result.drawn, { bracket: 2 });
  joints[0] = "missing";
  assert.deepEqual(measureSkin([link], mesh), {
    probes: 0, result: { far: [], lost: true, drawn: {} },
  });
});

test("skinDrawn keeps unmeasured corners separate and refuses partial position rows", () => {
  const positions = [0, 0, 0, 1.5, 0, 0, 0, 0.5, 0, 1.5, 0, 0];
  const mesh: IAutoMovieMesh = {
    positions, indices: [0, 1, 2, 3, 2, 0], normals: null, uvs: null,
    physicalVertices: {
      sources: [{ domain: "end", id: 0, count: 3 }],
      vertices: [0, 1, 2, 1],
    },
    skin: {
      joints: ["roller", "unknown"], influences: 1,
      boneIndices: [0, 1, 0, 0], weights: [1, 1, 1, 1],
    },
  };
  // Three corners belong to the roller. The corner of the unknown joint is measured for it once more.
  assert.deepEqual(measureSkin([roller], mesh), {
    probes: 3 + 1, result: { far: [["roller", 0.5]], lost: true, drawn: {} },
  });
  positions.pop();
  assert.throws(() => measureSkin([roller], mesh), RangeError);
});

test("skinDrawn bounds a triangle across a gap for both of its links and measures a seam corner once", () => {
  const ball = (id: string, x: number): IAutoMovieRigLink => ({
    id, mass: null,
    solids: [{
      kind: "sphere", id: `${id}-ball`, material: "steel", radius: 1,
      transform: { ...STILL, position: { x, y: 0, z: 0 } },
    }],
  });
  // Every corner lies on the ball of its own link. The faces between the balls lie on none.
  const mesh: IAutoMovieMesh = {
    positions: [1, 0, 0, 0, 1, 0, 4, 0, 0, 4, 0, 0, 0, -1, 0],
    indices: [0, 1, 2, 0, 3, 4], normals: null, uvs: null,
    physicalVertices: { sources: [{ domain: "web", id: 1, count: 4 }], vertices: [0, 1, 2, 2, 3] },
    skin: { joints: ["near", "far"], influences: 1, boneIndices: [0, 0, 1, 1, 0], weights: [1, 1, 1, 1, 1] },
  };
  const links = [ball("near", 0), ball("far", 5)];
  const joined = measureSkin(links, mesh);
  const split = measureSkin(links, { ...mesh, physicalVertices: undefined });
  const far = new Map(joined.result.far);
  assert.ok(Math.abs(far.get("near")! - 3) < 1e-12);
  assert.ok(Math.abs(far.get("far")! - (Math.sqrt(26) - 1)) < 1e-12);
  assert.deepEqual(split.result, joined.result);
  // Four points for their own links and four for the other one. The copy adds one of each without its source.
  assert.deepEqual([joined.probes, split.probes], [8, 10]);
});

test("skinDrawn places a skin over rigid parts by the links that carry them", () => {
  const frames = new Map([[roller.id, { ...STILL, position: { x: 2, y: 0, z: 0 } }]]);
  const part: IAutoMovieModelPart = {
    id: "cover", name: null, attachedBone: null, material: null, transform: null,
    geometry: { type: "mesh", mesh: {
      positions: [2, 0, 0, 3.5, 0, 0, 2, 0.5, 0], indices: [0, 1, 2], normals: null, uvs: null,
      skin: {
        joints: ["panel"], influences: 1, boneIndices: [0, 0, 0], weights: [1, 1, 1],
        // The bind belongs to the part, which rests on its link, so it does not move the surface.
        binds: [{ translation: { x: 9, y: 0, z: 0 }, rotation: STILL.rotation, scale: { x: 1, y: 1, z: 1 } }],
      },
    } },
  };
  const measure = (carriers?: ReadonlyMap<string, string>) =>
    AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([roller], [part], null, frames, AutoMovieGeometrySurfaceClearanceOperations.linkSolids([roller]), carriers);
  const { far, lost } = measure(new Map([["panel", roller.id]]));
  assert.equal(lost, false);
  assert.ok(Math.abs(far.get(roller.id)! - 0.5) < 1e-12);
  assert.equal(measure().lost, true);
});

test("skinDrawn maps each corner of a triangle by the bind of its own helper joint", () => {
  const owner: IAutoMovieRigLink = {
    id: "owner", mass: null,
    solids: [{
      kind: "box", id: "core", material: "steel", transform: STILL, halfExtents: { x: 1, y: 1, z: 1 },
    }],
  };
  const helpers = [["upper", 2], ["lower", -2]] as const;
  const skinRig: IAutoMovieSkinRig = {
    root: STILL,
    rig: {
      type: "rig", id: "frame",
      links: [owner, ...helpers.map(([id]) => ({ id, mass: null, solids: [] }))],
      joints: helpers.map(([id, y]) => ({
        id, parent: "owner", child: id, frame: { ...STILL, position: { x: 0, y, z: 0 } },
        motion: { type: "axes", axes: [] },
      })),
    },
  };
  // The mesh was modelled with its lower helper at -5 m. At rest that corner lies 0.75 m below the helper,
  // at -2.75 m, which is 1.75 m out of the box. The upper corners lie 1.5 m and 1 m out.
  const binds = [2, -5].map((y) => ({
    translation: { x: 0, y, z: 0 }, rotation: STILL.rotation, scale: { x: 1, y: 1, z: 1 },
  }));
  const part: IAutoMovieModelPart = {
    id: "sleeve", name: null, attachedBone: null, material: null, transform: null,
    geometry: { type: "mesh", mesh: {
      positions: [0, 2.5, 0, 0.5, 2, 0, 0, -5.75, 0], indices: [0, 1, 2], normals: null, uvs: null,
      skin: { joints: ["upper", "lower"], binds, influences: 1, boneIndices: [0, 0, 1], weights: [1, 1, 1] },
    } },
  };
  const { far, lost } = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([owner], [part], skinRig, new Map(), AutoMovieGeometrySurfaceClearanceOperations.linkSolids([owner]));
  assert.equal(lost, false);
  assert.ok(Math.abs(far.get("owner")! - 1.75) < 1e-9, `${far.get("owner")}`);
});

describe("AutoMovieGeometrySurfaceClearanceOperations", (): void => {
  test("prepareOutside measures analytic cylinder and convex box distances", (): void => {
    const cylDist = AutoMovieGeometrySurfaceClearanceOperations.prepareOutside({
      kind: "cylinder",
      id: "drum",
      material: "steel",
      transform: { position: { x: 1, y: 2, z: 0 }, rotation: STILL.rotation },
      radius: 0.5,
      halfLength: 1,
    });
    assert.ok(cylDist !== null);
    assert.equal(cylDist({ x: 1, y: 2, z: 0 }), 0);
    assert.ok(Math.abs(cylDist({ x: 2, y: 2, z: 0 }) - 0.5) < 1e-12);
    assert.ok(Math.abs(cylDist({ x: 2, y: 4, z: 0 }) - Math.hypot(0.5, 1)) < 1e-12);

    const boxDist = AutoMovieGeometrySurfaceClearanceOperations.prepareOutside({
      kind: "box",
      id: "block",
      material: "wood",
      transform: STILL,
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    });
    assert.ok(boxDist !== null);
    assert.equal(boxDist({ x: 0, y: 0, z: 0 }), 0);
    assert.ok(Math.abs(boxDist({ x: 1.5, y: 0, z: 0 }) - 1) < 1e-9);
  });

  test("skinDrawn maps vertices bound to an offset rotated helper joint with explicit binds into the owning link frame", (): void => {
    // Owner link sits at world (1, 0, 0). Helper joint is a child of owner at local (0, 2, 0)
    // rotated 90 degrees about Z. Its skin bind transform matches its world rest pose.
    // The solid on owner is a box centered at owner local (0, 2, 0) with half-extents 0.5,
    // so world (1, 2, 0) is inside the owner solid and world (1, 2.8, 0) is 0.3 m outside it.
    const quarterZ: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: Math.PI / 2 });

    const ownerLink: IAutoMovieRigLink = {
      id: "owner",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "ownerBox",
          material: "mat",
          transform: { position: { x: 0, y: 2, z: 0 }, rotation: STILL.rotation },
          halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
        },
      ],
    };

    const skinRig: IAutoMovieSkinRig = {
      rig: {
        id: "helperRig",
        type: "rig",
        links: [
          ownerLink,
          {
            id: "helper",
            mass: null,
            solids: [],
          },
        ],
        joints: [
          {
            id: "ownerToHelper",
            parent: "owner",
            child: "helper",
            frame: { position: { x: 0, y: 2, z: 0 }, rotation: quarterZ },
            motion: { type: "axes", axes: [] },
          },
        ],
      },
      root: { position: { x: 1, y: 0, z: 0 }, rotation: STILL.rotation },
    };

    const skinnedPart: IAutoMovieModelPart = {
      id: "sleeve",
      name: "sleeve",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          // One triangle whose corners in model space are (1, 2.0, 0), (1, 2.2, 0), (1, 2.8, 0).
          // In owner's frame (owner at (1, 0, 0)), those are (0, 2.0, 0), (0, 2.2, 0), (0, 2.8, 0).
          // Distance to ownerBox centered at (0, 2, 0) halfExtents 0.5 is 0, 0, and 0.3 m.
          positions: [1, 2.0, 0, 1, 2.2, 0, 1, 2.8, 0],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: {
            joints: ["helper"],
            binds: [
              {
                translation: { x: 1, y: 2, z: 0 },
                rotation: quarterZ,
                scale: { x: 1, y: 1, z: 1 },
              },
            ],
            influences: 1,
            boneIndices: [0, 0, 0],
            weights: [1, 1, 1],
          },
        },
      },
    };

    const solidsByLink = AutoMovieGeometrySurfaceClearanceOperations.linkSolids([ownerLink]);
    const result = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn(
      [ownerLink],
      [skinnedPart],
      skinRig,
      new Map(),
      solidsByLink,
    );
    assert.equal(result.lost, false);
    const distance: number | undefined = result.far.get("owner");
    assert.ok(distance !== undefined);
    // Without the helper-to-owner composition fix, the vertex would land near (0.8, 0, 0) in
    // helper's frame and report ~1.53 m instead of 0.3 m!
    assert.ok(Math.abs(distance - 0.3) < 1e-9, `expected 0.3, got ${distance}`);
  });

  test("skinDrawn handles absent binds, attachedBone on owner vs helper, empty solids, and unknown bones", (): void => {
    const ownerLink: IAutoMovieRigLink = {
      id: "owner",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "ownerBox",
          material: "mat",
          transform: STILL,
          halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
        },
      ],
    };
    const emptyLink: IAutoMovieRigLink = {
      id: "hollow",
      mass: null,
      solids: [],
    };
    const skinRig: IAutoMovieSkinRig = {
      rig: {
        id: "testRig",
        type: "rig",
        links: [
          ownerLink,
          emptyLink,
          { id: "helper", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "ownerToHollow",
            parent: "owner",
            child: "hollow",
            frame: { position: { x: 3, y: 0, z: 0 }, rotation: STILL.rotation },
            motion: { type: "axes", axes: [] },
          },
          {
            id: "ownerToHelper",
            parent: "owner",
            child: "helper",
            frame: { position: { x: 0, y: 1, z: 0 }, rotation: STILL.rotation },
            motion: { type: "axes", axes: [] },
          },
        ],
      },
      root: { position: { x: 2, y: 0, z: 0 }, rotation: STILL.rotation },
    };

    // Skinned part with absent skin.binds falls back to owner's rest frame (2, 0, 0).
    // Vertex at model (2.7, 0, 0) is at owner local (0.7, 0, 0) -> 0.2 m outside halfExtent 0.5.
    const noBindsPart: IAutoMovieModelPart = {
      id: "noBinds",
      name: "noBinds",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [2.0, 0, 0, 2.2, 0, 0, 2.7, 0, 0],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: {
            joints: ["owner"],
            influences: 1,
            boneIndices: [0, 0, 0],
            weights: [1, 1, 1],
          },
        },
      },
    };
    const solidsByLink = AutoMovieGeometrySurfaceClearanceOperations.linkSolids([ownerLink, emptyLink]);
    const noBindsRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn(
      [ownerLink, emptyLink],
      [noBindsPart],
      skinRig,
      new Map(),
      solidsByLink,
    );
    assert.equal(noBindsRes.lost, false);
    assert.ok(Math.abs(noBindsRes.far.get("owner")! - 0.2) < 1e-9);

    // attachedBone directly on owner vs on helper child joint (shifted +1 along Y).
    const onOwner: IAutoMovieModelPart = {
      id: "badge",
      name: "badge",
      attachedBone: "owner",
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1.2, height: 0.4, depth: 0.4 } },
    };
    const onHelper: IAutoMovieModelPart = {
      id: "crest",
      name: "crest",
      attachedBone: "helper",
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
    };
    const ownerRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([ownerLink], [onOwner], skinRig, new Map(), solidsByLink);
    assert.equal(ownerRes.lost, false);
    assert.ok(Math.abs(ownerRes.far.get("owner")! - 0.1) < 1e-9);

    // crest on helper sits at owner local (0, 1, 0) with halfExtent 0.1 -> corner at (0.1, 1.1, 0.1),
    // outside ownerBox (halfExtent 0.5) by 0.6 along Y.
    const helperRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([ownerLink], [onHelper], skinRig, new Map(), solidsByLink);
    assert.equal(helperRes.lost, false);
    assert.ok(Math.abs(helperRes.far.get("owner")! - 0.6) < 1e-9);

    // Attached to a link with empty solids -> Infinity.
    const onHollow: IAutoMovieModelPart = {
      id: "shell",
      name: "shell",
      attachedBone: "hollow",
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
    };
    const hollowRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn(
      [ownerLink, emptyLink],
      [onHollow],
      skinRig,
      new Map(),
      solidsByLink,
    );
    assert.equal(hollowRes.lost, false);
    assert.equal(hollowRes.far.get("hollow"), Infinity);

    // Unknown bone -> lost: true.
    const unknownBone: IAutoMovieModelPart = {
      id: "ghostPart",
      name: "ghostPart",
      attachedBone: "ghost",
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
    };
    const lostRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([ownerLink], [unknownBone], skinRig, new Map(), solidsByLink);
    assert.equal(lostRes.lost, true);
  });

  test("measureDrawnClearance combines rigid and skinned parts, respects partsByLink, and omits root on unplaced or lost parts", (): void => {
    const rootLink: IAutoMovieRigLink = {
      id: "root",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "bodyPart",
          material: "mat",
          transform: STILL,
          halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
        },
      ],
    };
    const limbLink: IAutoMovieRigLink = {
      id: "limb",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "limbCore",
          material: "mat",
          transform: STILL,
          halfExtents: { x: 0.2, y: 0.5, z: 0.2 },
        },
      ],
    };
    const emptyLink: IAutoMovieRigLink = {
      id: "empty",
      mass: null,
      solids: [],
    };
    const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map([
      ["root", STILL],
      ["limb", { position: { x: 2, y: 0, z: 0 }, rotation: STILL.rotation }],
      ["empty", { position: { x: -2, y: 0, z: 0 }, rotation: STILL.rotation }],
    ]);

    const rigidBody: IAutoMovieModelPart = {
      id: "bodyPart",
      name: "bodyPart",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 1.4, height: 1.0, depth: 1.0 } },
    };
    const attachedSleeve: IAutoMovieModelPart = {
      id: "sleeve",
      name: "sleeve",
      attachedBone: "limb",
      material: "mat",
      transform: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.6, height: 1.0, depth: 0.4 } },
    };
    const emptyPart: IAutoMovieModelPart = {
      id: "emptyPart",
      name: "emptyPart",
      attachedBone: null,
      material: "mat",
      transform: {
        translation: { x: -2, y: 0, z: 0 },
        rotation: STILL.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
      geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
    };

    const measured = AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance({
      links: [rootLink, limbLink, emptyLink],
      frames,
      rootLinkId: "root",
      partsByLink: new Map([
        ["root", ["bodyPart"]],
        ["empty", ["emptyPart"]],
      ]),
      placedPartIds: new Set(["bodyPart", "emptyPart"]),
      drawing: [rigidBody, attachedSleeve, emptyPart],
    });
    assert.ok(Math.abs(measured["root"]! - 0.2) < 1e-9);
    assert.ok(Math.abs(measured["limb"]! - 0.1) < 1e-9);
    // Link with empty solids has Infinity clearance and is omitted.
    assert.equal(measured["empty"], undefined);

    // Unplaced rigid part omits rootLinkId while keeping other links.
    const unplaced = AutoMovieGeometrySurfaceClearanceOperations.measureDrawnClearance({
      links: [rootLink, limbLink],
      frames,
      rootLinkId: "root",
      partsByLink: new Map([["root", ["bodyPart"]]]),
      placedPartIds: new Set([]),
      drawing: [rigidBody, attachedSleeve],
    });
    assert.equal(unplaced["root"], undefined);
    assert.ok(Math.abs(unplaced["limb"]! - 0.1) < 1e-9);
  });

  test("contactFacePatch extracts coplanar box/hull contact patches and falls back to point otherwise", (): void => {
    const boxSolid = {
      kind: "box",
      id: "foot",
      material: "rubber",
      transform: { position: { x: 0, y: 0.2, z: 0 }, rotation: STILL.rotation },
      halfExtents: { x: 0.15, y: 0.2, z: 0.1 },
    } as const;
    const patch = AutoMovieGeometrySurfaceClearanceOperations.contactFacePatch(STILL, [boxSolid]);
    assert.equal(patch.type, "patch");
    assert.equal(patch.outline.length, 4);

    // Contact plane shifted away from the box faces -> point.
    const lifted = AutoMovieGeometrySurfaceClearanceOperations.contactFacePatch(
      { position: { x: 0, y: -0.5, z: 0 }, rotation: STILL.rotation },
      [boxSolid],
    );
    assert.equal(lifted.type, "point");

    // Round solids have no flat face corners -> point.
    const round = AutoMovieGeometrySurfaceClearanceOperations.contactFacePatch(STILL, [
      { kind: "sphere", id: "ball", material: "rubber", transform: STILL, radius: 0.2 },
    ]);
    assert.equal(round.type, "point");
  });

  test("partOutside detects small rotational and radial protrusions on curved primitives without hiding them", (): void => {
    const cylSolid = {
      kind: "cylinder",
      id: "drum",
      material: "steel",
      transform: STILL,
      radius: 0.5,
      halfLength: 1,
    } as const;
    const solids = AutoMovieGeometrySurfaceClearanceOperations.linkSolids([{ id: "link", mass: null, solids: [cylSolid] }]).get("link")!;

    // Exact concentric cylinder inside solid -> 0.
    const exactPart: IAutoMovieModelPart = {
      id: "exact",
      name: "exact",
      attachedBone: null,
      material: "steel",
      transform: null,
      geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.5, height: 2 } },
    };
    assert.equal(AutoMovieGeometrySurfaceClearanceOperations.partOutside(exactPart, STILL, solids), 0);

    // Slightly tilted cylinder (5e-5 rad about Z -> 1 - cos(2.5e-5) = 3.125e-10 < 1e-9,
    // strictly inside the old quadratic dot slack, yet protruding ~5e-5 m at end caps) must be > 0.
    const tinyTilt: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: 5e-5 });
    const tiltedPart: IAutoMovieModelPart = {
      ...exactPart,
      id: "tilted",
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: tinyTilt, scale: { x: 1, y: 1, z: 1 } },
    };
    const tiltedDist: number = AutoMovieGeometrySurfaceClearanceOperations.partOutside(tiltedPart, STILL, solids);
    assert.ok(tiltedDist > 2e-5, `expected positive protrusion for 5e-5 rad tilt, got ${tiltedDist}`);

    // Sub-nanometre radial oversize (+5e-10 m < 1e-9) and translation shift (+5e-10 m < 1e-9) must be > 0.
    const widePart: IAutoMovieModelPart = {
      ...exactPart,
      id: "wide",
      geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.5 + 5e-10, height: 2 } },
    };
    assert.ok(AutoMovieGeometrySurfaceClearanceOperations.partOutside(widePart, STILL, solids) > 0);

    const shiftedPart: IAutoMovieModelPart = {
      ...exactPart,
      id: "shifted",
      transform: { translation: { x: 5e-10, y: 0, z: 0 }, rotation: STILL.rotation, scale: { x: 1, y: 1, z: 1 } },
    };
    assert.ok(AutoMovieGeometrySurfaceClearanceOperations.partOutside(shiftedPart, STILL, solids) > 0);

    // Slightly tilted capsule (5e-5 rad) against identical capsule solid must also report > 0.
    const capSolid = {
      kind: "capsule",
      id: "cap",
      material: "steel",
      transform: STILL,
      radius: 0.2,
      halfLength: 1,
    } as const;
    const capSolids = AutoMovieGeometrySurfaceClearanceOperations.linkSolids([{ id: "capLink", mass: null, solids: [capSolid] }]).get("capLink")!;
    const tiltedCapsule: IAutoMovieModelPart = {
      id: "tiltedCap",
      name: "tiltedCap",
      attachedBone: null,
      material: "steel",
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: tinyTilt, scale: { x: 1, y: 1, z: 1 } },
      geometry: { type: "primitive", shape: { type: "capsule", radius: 0.2, height: 2 } },
    };
    assert.ok(AutoMovieGeometrySurfaceClearanceOperations.partOutside(tiltedCapsule, STILL, capSolids) > 2e-5);
  });

  test("skinDrawn records exact 0 clearance for fully enclosed skinned meshes (same-owner and mixed-owner triangles)", (): void => {
    const ownerA: IAutoMovieRigLink = {
      id: "owner",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "boxA",
          material: "mat",
          transform: STILL,
          halfExtents: { x: 1, y: 1, z: 1 },
        },
      ],
    };
    const ownerB: IAutoMovieRigLink = {
      id: "other",
      mass: null,
      solids: [
        {
          kind: "box",
          id: "boxB",
          material: "mat",
          transform: STILL,
          halfExtents: { x: 1, y: 1, z: 1 },
        },
      ],
    };
    const solidsByLink = AutoMovieGeometrySurfaceClearanceOperations.linkSolids([ownerA, ownerB]);
    const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map([
      ["owner", STILL],
      ["other", STILL],
    ]);

    const enclosedSameOwner: IAutoMovieModelPart = {
      id: "innerSame",
      name: "innerSame",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [0, 0, 0, 0.2, 0, 0, 0, 0.2, 0],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: {
            joints: ["owner"],
            influences: 1,
            boneIndices: [0, 0, 0],
            weights: [1, 1, 1],
          },
        },
      },
    };
    const sameRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([ownerA], [enclosedSameOwner], null, frames, solidsByLink);
    assert.equal(sameRes.lost, false);
    assert.equal(sameRes.far.get("owner"), 0);

    const enclosedMixed: IAutoMovieModelPart = {
      id: "innerMixed",
      name: "innerMixed",
      attachedBone: null,
      material: "mat",
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [0, 0, 0, 0.2, 0, 0, 0, 0.2, 0],
          indices: [0, 1, 2],
          normals: null,
          uvs: null,
          skin: {
            joints: ["owner", "other"],
            influences: 1,
            boneIndices: [0, 0, 1],
            weights: [1, 1, 1],
          },
        },
      },
    };
    const mixedRes = AutoMovieGeometrySurfaceClearanceOperations.skinDrawn([ownerA, ownerB], [enclosedMixed], null, frames, solidsByLink);
    assert.equal(mixedRes.lost, false);
    assert.equal(mixedRes.far.get("owner"), 0);
    assert.equal(mixedRes.far.get("other"), 0);
  });
});
