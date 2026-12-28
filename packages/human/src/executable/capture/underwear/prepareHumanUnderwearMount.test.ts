import type { IAutoMovieGarmentStretchFit, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { AutoMovieRenderPreparedModel } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { afterAll, it, vi } from "vitest";

import { registerHumanSkinFrames } from "../../../internal/skin-rig/registerHumanSkinFrames";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../../../internal/test/people/createRegisteredHumanSurvey";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanTubeConstruction } from "../../../internal/test/skin-rig/createHumanTubeConstruction";
import { CHOICE, PIECES, prepareDrawInspection, refuse, surfaces } from "../../../internal/test/skin-rig/underwearMountFixture";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
import { mountHumanDressingFit } from "./mountHumanDressingFit";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

// The survey and its fin are immutable. Each mount owns its own instance.
let fin: IAutoMovieHumanPreparedSkin | undefined;
afterAll((): void => { fin = undefined; });
function withFin(): IAutoMovieHumanPreparedSkin {
  return fin ??= AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
    contact: false,
    branches: [{
      id: "fin", anchor: "chest",
      turns: [{ id: "fold", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 80 } }],
      frame: { position: { x: 0, y: 0, z: -0.12 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      sections: [0, 0.1].map((at) => ({ at, outline: [
        { x: 0.02, y: 0 }, { x: 0, y: 0.02 }, { x: -0.02, y: 0 },
      ] })),
    }],
  }));
}

it.each([
  ["child", 5], ["unequalWoman", 31], ["largeMan", 73],
] as const)("a registered %s keeps its measured body and obstacle at age %i", (key, ageYears) => {
  const params = structuredClone(HUMAN_TEST_PEOPLE[key].params);
  params.body.ageYears = ageYears;
  const { skeleton, bind, parameters } = createRegisteredHumanSurvey({ params });
  assert.ok(bind);
  // Keep these compact synthetic skins independent of the finished sports fit.
  // The bind follows the person's complete survey. Scale the trunk width to
  // the waist tape relative to the tube's 140 mm radius at its widest point.
  const { stature, waistCircumference } = parameters.body.anatomy;
  assert.ok(stature && waistCircumference);
  const size = stature / 1640;
  const width = waistCircumference / (2 * Math.PI * 140 * size);
  const construction = createHumanTubeConstruction(size, {
    contact: false,
    branches: [{
      id: "tab", anchor: "chest",
      frame: { position: { x: size / 8, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      turns: [{ id: "swing", direction: { x: 1, y: 0, z: 0 }, range: { least: -60, most: 60 } }],
      sections: [0, size / 4].map((at) => ({ at, outline: [
        { x: size / 32, y: 0 }, { x: 0, y: size / 16 }, { x: -size / 32, y: 0 },
      ] })),
    }],
  });
  const { mesh } = construction;
  const skin = AutoMovieHumanPreparedSkin.prepare({
    ...construction, skeleton, bind,
    ...registerHumanSkinFrames(bind, { left: [0, 1], right: [0, 1] }),
    mesh: {
      ...mesh,
      positions: Array.from(mesh.positions, (value, i) =>
        i % 3 === 2 && mesh.owners[mesh.coordinates[i - 2]!] === "trunk" ? value * width : value),
    },
  });
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  const { object, parts } = instance.model;
  const foreign = new THREE.Group();
  const snapshots: Float64Array[] = [];
  let mount: IHumanUnderwearMount | undefined;
  try {
    const body = parts.get("body");
    const tab = parts.get("branch/tab");
    assert.ok(body instanceof THREE.SkinnedMesh && tab instanceof THREE.SkinnedMesh);
    let planned: IAutoMovieGarmentStretchFit.IReport = { success: true, regions: [] };
    mount = mountHumanDressingFit(skin, instance, () => ({
      layers: [{
        name: "shell", color: { r: 1, g: 1, b: 1, a: 1, hex: null },
        positions: new Float64Array([0, 0, 0, width, 0, 0, 0, size, 0]), indices: [0, 1, 2],
      }],
      update(positions, _draw, _contacts, obstacles) {
        assert.equal(positions.length, skin.coordinates.length);
        assert.deepEqual([...obstacles!.keys()], ["branch/tab"]);
        snapshots.push(Float64Array.from(obstacles!.get("branch/tab")!));
        return planned;
      },
    }), undefined, true);
    const shell = object.getObjectByName("underwear.shell");
    assert.ok(shell instanceof THREE.Mesh);
    const turn = (value: number): void => {
      assert.deepEqual(instance.applyPose({ root: null, values: [
        { coordinate: { of: "branch/tab", axis: "swing" }, value },
      ] }), []);
      object.updateMatrixWorld(true);
    };
    turn(0);
    assert.equal(mount.update(), planned);
    for (const part of [body, tab]) {
      const parent = part.parent!;
      parent.add(foreign);
      foreign.add(part);
      object.updateMatrixWorld(true);
      assert.ok(foreign.matrixWorld.equals(parent.matrixWorld));
      assert.throws(() => mount!.checkWearer!(), /Detached garment/u);
      assert.throws(() => mount!.update(), /Detached garment/u);
      assert.equal(shell.visible, false);
      parent.add(part);
      foreign.removeFromParent();
      object.updateMatrixWorld(true);
      mount.checkWearer!();
    }
    assert.equal(snapshots.length, 1);
    turn(30);
    planned = { success: false, regions: [], findings: ["An independent panel folded."] };
    assert.throws(() => mount!.update(), (failure) => failure instanceof Error && failure.cause === planned);
    assert.equal(shell.visible, false);
    assert.notDeepEqual(snapshots[0], snapshots[1]);
    turn(0);
    planned = { success: true, regions: [] };
    assert.equal(mount.update(), planned);
    assert.equal(shell.visible, true);
    assert.deepEqual(snapshots[2], snapshots[0]);
    mount.dispose();
    assert.equal(shell.parent, null);
    assert.throws(() => mount!.checkWearer!(), /Disposed garment/u);
    assert.throws(() => mount!.update(), /Disposed garment/u);
    assert.equal(snapshots.length, 3);
  } finally {
    mount?.dispose();
    instance.dispose();
    template.dispose();
  }
});

it("the mounted draw separates crossing face pairs, seam copies and physical edge witnesses", () => {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  const { object } = instance.model;
  // Both small faces share one edge at a UV seam. A movement of their shared
  // point pierces the large face along three edges, four in the drawn copies.
  const resting = new Float64Array([
    0, 0, 0, 2, 0, 0, 0, 2, 0,
    0.125, 0.125, 0.125, 0.375, 0.125, 0.25, 0.125, 0.375, 0.25,
    0.375, 0.125, 0.25, 0.125, 0.125, 0.125, 0.625, 0.0625, 0.25,
  ]);
  const layers = [CHOICE.bottom, CHOICE.top].map((name, i) => ({
    name, color: { r: 0, g: 0, b: 0, a: 1, hex: null },
    positions: resting.map((number) => i ? -2 * number : number),
    indices: Array.from({ length: resting.length / 3 }, (_, index) => index),
  }));
  let height = 0.125;
  let updates = 0;
  let mount: IHumanUnderwearMount | undefined;
  try {
    mount = mountHumanDressingFit(skin, instance, () => ({
      layers,
      update(_skin, draws) {
        ++updates;
        for (const [i, positions] of draws.entries())
          for (const slot of [11, 23]) positions[slot] = i ? -2 * height : height;
        if (height < 0)
          return { success: false, regions: [], findings: ["The panel crossed itself."] };
        return { success: true, regions: [] };
      },
    }), undefined, true);
    const inspect = prepareDrawInspection(object);
    object.updateMatrixWorld(true);
    for (const z of [0.125, 0, -0.25, 0.125]) {
      height = z;
      if (z < 0) assert.throws(() => mount!.update(), /crossed itself/u);
      else assert.ok(mount.update().success);
      const { draws } = inspect();
      assert.deepEqual(draws.map(({ name }) => name), PIECES);
      for (const draw of draws) {
        assert.equal(draw.visible, z >= 0);
        assert.equal(draw.coplanar, 0);
        assert.equal(draw.transverse, z < 0 ? 2 : 0);
        assert.equal(draw.drawEdges, z < 0 ? 4 : 0);
        assert.equal(draw.edgesWeldedAtRest, z < 0 ? 3 : 0);
        if (z < 0) {
          const hit = draw.first;
          assert.ok(hit);
          assert.deepEqual(hit.edge, [3, 4]);
          assert.deepEqual(hit.face, [0, 1, 2]);
          // All five exact shares use sixteenths at this dyadic midpoint.
          assert.deepEqual(hit.shares.map((share) => 16 * share), [8, 8, 13, 2, 1]);
          const factor = draw.name === PIECES[0] ? -2 : 1;
          assert.equal(hit.point[0], factor / 4);
          assert.equal(hit.point[1], factor / 8);
          assert.ok(hit.point[2] === 0);
        } else assert.equal(draw.first, undefined);
      }
    }
    assert.equal(updates, 4);
  } finally {
    mount?.dispose();
    instance.dispose();
    template.dispose();
  }
});

it("requires each physical attachment before fitting even when the body is present", () => {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare({
    ...skin.model, parts: skin.model.parts.filter(({ id }) => id !== "branch/fin"),
  });
  const instance = template.instantiate();
  try {
    assert.throws(() => mountHumanDressingFit(skin, instance,
      () => assert.fail("Cannot fit before the attachment is present.")), /branch\/fin/u);
    assert.throws(() => prepareHumanUnderwearMount(skin, instance, CHOICE), /branch\/fin/u);
    assert.equal(instance.model.object.getObjectByName("underwear.bra"), undefined);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

it("passes each posed source and obstacle to one fit and reveals only the approved draw buffers", () => {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  const { object, parts } = instance.model;
  const material = new THREE.MeshBasicMaterial();
  let shift = 0;
  class SeamCopy extends THREE.SkinnedMesh {
    override getVertexPosition(_index: number, point: THREE.Vector3): THREE.Vector3 {
      assert.ok(this.parent instanceof THREE.SkinnedMesh);
      this.parent.getVertexPosition(0, point);
      point.x += shift;
      return point;
    }
  }
  const copy = new SeamCopy(new THREE.BufferGeometry(), material);
  let mount: IHumanUnderwearMount | undefined;
  try {
    const body = parts.get("body");
    const fin = parts.get("branch/fin");
    assert.ok(body instanceof THREE.SkinnedMesh && fin instanceof THREE.SkinnedMesh);
    const pieces = surfaces(instance);
    const source = body.geometry.userData.automovieSourceVertices;
    copy.userData.automovieMorphRegion = true;
    copy.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
    copy.geometry.userData.automovieSourceVertices = new Int32Array([source?.[0] ?? 0]);
    body.add(copy);
    const layers = [CHOICE.top, CHOICE.bottom].map((name) => ({
      name, color: { r: 0, g: 0, b: 0, a: 1, hex: null },
      positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: [0, 1, 2],
    }));
    const covered = {
      success: true, regions: ["chest", "pelvis"].map((name) => ({
        name, success: true, required: 1, uncovered: 0, unresolved: 0, reason: null,
      })),
    };
    const failed = {
      success: false, findings: ["A panel is overstretched."],
      regions: [covered.regions[0]!, { ...covered.regions[1]!, success: false, uncovered: 0.1 }],
    };
    let report: IAutoMovieGarmentStretchFit.IReport = covered;
    const poses: Float64Array[] = [];
    const fins: Float64Array[] = [];
    let requests = 0;
    const meshes: THREE.Mesh[] = [];
    mount = mountHumanDressingFit(skin, instance, () => {
      ++requests;
      return {
        layers,
        update(posed, draws, contacts, obstacles) {
          assert.equal(contacts, false);
          assert.deepEqual([...obstacles!.keys()], ["branch/fin"]);
          const rows = new Float64Array(skin.coordinates.length);
          const point = new THREE.Vector3();
          for (const part of pieces) {
            const mapping = part.geometry.userData.automovieSourceVertices;
            for (let i = 0; i < part.geometry.getAttribute("position").count; ++i)
              part.getVertexPosition(i, point).toArray(rows, 3 * (mapping?.[i] ?? i));
          }
          poses.push(Float64Array.from(posed));
          assert.deepEqual(poses.at(-1), rows);
          const expected = new Float64Array(fin.geometry.getAttribute("position").count * 3);
          for (let i = 0; i < expected.length; i += 3)
            fin.getVertexPosition(i / 3, point).toArray(expected, i);
          fins.push(Float64Array.from(obstacles!.get("branch/fin")!));
          assert.deepEqual(fins.at(-1), expected);
          assert.equal(draws.length, meshes.length);
          for (const [i, mesh] of meshes.entries()) {
            assert.equal(mesh.visible, false);
            assert.equal(draws[i], mesh.geometry.getAttribute("position").array);
            draws[i]![2] = poses.length;
          }
          return report;
        },
      };
    }, undefined, true);
    for (const name of PIECES) {
      const mesh = object.getObjectByName(name);
      assert.ok(mesh instanceof THREE.Mesh && !mesh.visible);
      meshes.push(mesh);
    }
    const fold = (value: number): void => {
      assert.deepEqual(instance.applyPose({ root: null, values: [
        { coordinate: { of: "branch/fin", axis: "fold" }, value },
      ] }), []);
      object.updateMatrixWorld(true);
    };
    const shown = (): void => {
      assert.equal(mount!.update(), covered);
      for (const mesh of meshes) {
        assert.ok(mesh.visible);
        assert.equal(mesh.geometry.getAttribute("position").getZ(0), poses.length);
      }
    };
    const hidden = (): void => assert.ok(meshes.every((mesh) => !mesh.visible));
    fold(0);
    shown();
    shift = 0.001;
    assert.throws(() => mount!.update(), /Divergent garment skin copies/u);
    hidden();
    shift = 0;
    const triangles = meshes[1]!.geometry.index!;
    triangles.setX(0, 1);
    assert.throws(() => mount!.update(), /Changed garment triangle/u);
    hidden();
    triangles.setX(0, 0);
    const geometry = meshes[1]!.geometry;
    const previous = geometry.drawRange.count;
    geometry.setDrawRange(0, triangles.count - 1);
    assert.throws(() => mount!.update(), /Invalid garment draw binding/u);
    hidden();
    geometry.setDrawRange(0, previous);
    assert.equal(poses.length, 1);
    fold(45);
    report = failed;
    assert.throws(() => mount!.update(), (error: Error) =>
      error.cause === failed && error.message.includes("overstretched") && error.message.includes("pelvis"));
    hidden();
    assert.deepEqual(poses[0], poses[1]);
    assert.notDeepEqual(fins[0], fins[1]);
    fold(0);
    report = covered;
    shown();
    assert.deepEqual(poses[0], poses[2]);
    assert.deepEqual(fins[0], fins[2]);
    instance.applyShape({ positions: new Map([["body", skin.bodyMesh.positions]]) });
    assert.throws(() => mount!.update(), /Changed garment rest shape/u);
    hidden();
    assert.equal(poses.length, 3);
    assert.equal(requests, 1);
  } finally {
    mount?.dispose();
    copy.removeFromParent();
    copy.geometry.dispose();
    material.dispose();
    instance.dispose();
    template.dispose();
  }
});

it.each(["body", "branch/fin"] as const)(
  "rejects a detached %s even in an identical parent frame and recovers on return",
  (id) => {
    const skin = withFin();
    const template = AutoMovieRenderPreparedModel.prepare(skin.model);
    const instance = template.instantiate();
    const other = new THREE.Group();
    let mount: IHumanUnderwearMount | undefined;
    let updates = 0;
    try {
      const part = instance.model.parts.get(id)!;
      const parent = part.parent!;
      mount = mountHumanDressingFit(skin, instance, () => ({
        layers: [{
          name: CHOICE.bottom, color: { r: 0, g: 0, b: 0, a: 1, hex: null },
          positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: [0, 1, 2],
        }],
        update() {
          ++updates;
          return { success: true, regions: [] };
        },
      }));
      const mesh = instance.model.object.getObjectByName("underwear.boxerBriefs")!;
      instance.model.object.updateMatrixWorld(true);
      mount.update();
      assert.ok(mesh.visible);
      other.add(part);
      try {
        other.updateMatrixWorld(true);
        assert.ok(part.matrixWorld.equals(instance.model.object.matrixWorld));
        assert.throws(() => mount!.update(), /garment (?:obstacle|skin|wearer)/iu);
        assert.ok(!mesh.visible);
        assert.equal(updates, 1);
      } finally {
        parent.add(part);
      }
      instance.model.object.updateMatrixWorld(true);
      mount.update();
      assert.ok(mesh.visible);
      assert.equal(updates, 2);
    } finally {
      mount?.dispose();
      instance.dispose();
      template.dispose();
    }
  },
);

/** A measured shell with an independently owned source map for every drawn region. */
function measuredShell() {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  const { object } = instance.model;
  const regions = new Map<THREE.BufferGeometry, Int32Array>();
  for (const piece of surfaces(instance)) {
    const { geometry } = piece;
    const source = geometry.userData.automovieSourceVertices;
    regions.set(geometry, source ? Int32Array.from(source) :
      Int32Array.from({ length: geometry.getAttribute("position").count }, (_, i) => i));
  }
  const layer: IAutoMovieGarmentStretchFit.ILayer = {
    name: "shield", color: { r: 0, g: 0, b: 0, a: 1, hex: null },
    positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: [0, 1, 2],
  };
  const covered: IAutoMovieGarmentStretchFit.IReport = {
    success: true, regions: [{ name: "side", success: true, required: 1, uncovered: 0, unresolved: 0, reason: null }],
  };
  const state = { acquired: 0, updates: 0, report: covered };
  let mount: IHumanUnderwearMount | undefined;
  function bind(
    read = (geometry: THREE.BufferGeometry): unknown => regions.get(geometry),
    required = true,
  ): IHumanUnderwearMount {
    mount = mountHumanDressingFit(skin, instance, () => {
      ++state.acquired;
      return {
        layers: [layer],
        update(_skin, drawn) {
          ++state.updates;
          drawn[0]!.set(layer.positions);
          return state.report;
        },
      };
    }, read, required);
    object.updateMatrixWorld(true);
    return mount;
  }
  function dispose(): void {
    mount?.dispose();
    instance.dispose();
    template.dispose();
  }
  return { bind, state, covered, instance, regions, dispose, skin };
}

it.each([true, false])("fit warnings survive drawing and refusal once in order, required = %s", (required) => {
  const f = measuredShell();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const mount = f.bind(undefined, required);
    const layer = f.instance.model.object.getObjectByName("underwear.shield")!;
    const warnings = ["Fallback direction.", "Second warning."];
    const usable = { ...f.covered, warnings };
    f.state.report = usable;
    assert.equal(mount.update(), usable);
    assert.ok(layer.visible);
    assert.deepEqual(warn.mock.calls, warnings.map((reason) => [reason]));
    assert.equal(error.mock.calls.length, 0);
    for (const regions of [f.covered.regions, []]) {
      warn.mockClear();
      error.mockClear();
      const mixed = { success: false, findings: ["Lost support"], warnings, regions };
      f.state.report = mixed;
      if (required || !regions.length) {
        assert.throws(() => mount.update(), (failure: Error) =>
          failure.cause === mixed && failure.message.includes("Lost support") &&
          !failure.message.includes(warnings[0]!));
        assert.equal(layer.visible, false);
        assert.equal(error.mock.calls.length, 0);
      } else {
        assert.equal(mount.update(), mixed);
        assert.ok(layer.visible);
        assert.deepEqual(error.mock.calls, [["Garment coverage failed: Lost support."]]);
      }
      assert.deepEqual(warn.mock.calls, warnings.map((reason) => [reason]));
    }
    warn.mockClear();
    f.state.report = f.covered;
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    assert.equal(warn.mock.calls.length, 0);
  } finally {
    error.mockRestore();
    warn.mockRestore();
    f.dispose();
  }
});

it("a mounted resource keeps its composed appearance binding after a rejected region edit", () => {
  const f = measuredShell();
  try {
    const order = Int32Array.from({ length: f.skin.coordinates.length / 3 }, (_, i) => i);
    for (const [geometry, region] of f.regions)
      geometry.userData.automovieSourceVertices = region;
    const mount = f.bind(prepareHumanDrawSource(order));
    const layer = f.instance.model.object.getObjectByName("underwear.shield")!;
    assert.equal(mount.update(), f.covered);
    function swap(): void {
      for (const region of f.regions.values())
        for (let i = 0; i < region.length; ++i)
          if (region[i] === 0) region[i] = 1;
          else if (region[i] === 1) region[i] = 0;
    }
    swap();
    assert.throws(() => mount.update(), /changed.*appearance/iu);
    assert.ok(!layer.visible);
    assert.equal(f.state.updates, 1);
    swap();
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    assert.equal(f.state.updates, 2);
    assert.equal(f.state.acquired, 1);
  } finally {
    f.dispose();
  }
});

it.each(["before release", "on removal", "while retiring geometry"] as const)(
  "a mounted resource releases only its own drawings when substituted %s",
  (at) => {
    const f = measuredShell();
    const g = measuredShell();
    try {
      const a = f.bind();
      const b = g.bind();
      const left = f.instance.model.object.getObjectByName("underwear.shield");
      const right = g.instance.model.object.getObjectByName("underwear.shield");
      assert.ok(left instanceof THREE.Mesh && right instanceof THREE.Mesh);
      assert.ok(left.material instanceof THREE.Material && right.material instanceof THREE.Material);
      assert.equal(a.update(), f.covered);
      assert.equal(b.update(), g.covered);
      const events: string[] = [];
      left.geometry.addEventListener("dispose", () => { events.push("first geometry"); });
      left.material.addEventListener("dispose", () => { events.push("first material"); });
      right.geometry.addEventListener("dispose", () => { events.push("second geometry"); });
      right.material.addEventListener("dispose", () => { events.push("second material"); });
      const borrow = (): void => {
        left.geometry = right.geometry;
        left.material = right.material;
      };
      if (at === "before release") borrow();
      else if (at === "on removal") left.addEventListener("removed", borrow);
      else left.geometry.addEventListener("dispose", borrow);
      a.dispose();
      a.dispose();
      assert.equal(left.parent, null);
      assert.deepEqual(events, ["first geometry", "first material"]);
      assert.equal(b.update(), g.covered);
      assert.ok(right.visible);
      b.dispose();
      assert.deepEqual(events, ["first geometry", "first material", "second geometry", "second material"]);
    } finally {
      f.dispose();
      g.dispose();
    }
  },
);

it("a mounted resource rejects a substituted geometry even when the replacement borrows its buffers", () => {
  const f = measuredShell();
  const borrowed = new THREE.BufferGeometry();
  try {
    const mount = f.bind();
    const mesh = f.instance.model.object.getObjectByName("underwear.shield");
    assert.ok(mesh instanceof THREE.Mesh);
    const original = mesh.geometry;
    assert.equal(mount.update(), f.covered);
    borrowed.setIndex(original.index);
    borrowed.setAttribute("position", original.getAttribute("position"));
    mesh.geometry = borrowed;
    try {
      assert.throws(() => mount.update(), /garment draw binding/iu);
      assert.ok(!mesh.visible);
      assert.equal(f.state.updates, 1);
      assert.equal(borrowed.getAttribute("normal"), undefined);
    } finally {
      mesh.geometry = original;
    }
    assert.equal(mount.update(), f.covered);
    assert.equal(f.state.updates, 2);
    assert.ok(mesh.visible);
  } finally {
    f.dispose();
    borrowed.dispose();
  }
});

it("the measured shell rejects a changed skin face before acquiring the fit", () => {
  const f = measuredShell();
  try {
    const geometry = [...f.regions.keys()].find((part) => part.index && part.index.count >= 3)!;
    const original = geometry.index!;
    // Reverse one face without moving any vertex or changing its source row.
    const reversed = original.clone();
    reversed.setX(0, original.getX(1));
    reversed.setX(1, original.getX(0));
    geometry.setIndex(reversed);
    try {
      assert.throws(() => f.bind(), /garment skin triangle/iu);
      assert.equal(f.state.acquired, 0);
    } finally {
      geometry.setIndex(original);
    }
    assert.equal(f.bind().update(), f.covered);
    assert.equal(f.state.acquired, 1);
  } finally {
    f.dispose();
  }
});

it("the measured shell follows exactly the mounted skin triangles through edits and recovery", () => {
  const f = measuredShell();
  try {
    const geometry = [...f.regions.keys()].find((part) => part.index && part.index.count >= 3)!;
    const index = geometry.index!;
    const mount = f.bind();
    const layer = f.instance.model.object.getObjectByName("underwear.shield")!;
    assert.equal(mount.update(), f.covered);
    const original = index.getX(0);
    const range = geometry.drawRange.count;
    try {
      index.setX(0, index.getX(1));
      assert.throws(() => mount.checkWearer!(), /garment skin triangle/iu);
      assert.throws(() => mount.update(), /garment skin triangle/iu);
      assert.ok(!layer.visible);
      index.setX(0, original);
      geometry.setDrawRange(0, index.count - 3);
      assert.throws(() => mount.update(), /garment skin triangle/iu);
      assert.equal(f.state.updates, 1);
    } finally {
      index.setX(0, original);
      geometry.setDrawRange(0, range);
    }
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    assert.equal(f.state.updates, 2);
    assert.equal(f.state.acquired, 1);
  } finally {
    f.dispose();
  }
});

it("the measured shell keeps its source order through an in-place permutation and recovery", () => {
  const f = measuredShell();
  try {
    const mount = f.bind();
    const layer = f.instance.model.object.getObjectByName("underwear.shield")!;
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    function swap(): void {
      for (const rows of f.regions.values()) {
        for (let i = 0; i < rows.length; ++i) {
          if (rows[i] === 0) rows[i] = 1;
          else if (rows[i] === 1) rows[i] = 0;
        }
      }
    }
    swap();
    assert.throws(() => mount.update(), /garment.*(?:mapping|source|region)/iu);
    assert.equal(f.state.updates, 1);
    assert.ok(!layer.visible);
    swap();
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    assert.equal(f.state.acquired, 1);
    assert.equal(f.state.updates, 2);
  } finally {
    f.dispose();
  }
});

it("the measured shell does not accept a closed parent cycle as a mounted obstacle", () => {
  const f = measuredShell();
  const piece = f.instance.model.parts.get("branch/fin")!;
  const parent = piece.parent!;
  const a = new THREE.Group();
  const b = new THREE.Group();
  try {
    a.add(piece, b);
    b.add(a);
    assert.throws(f.bind, /garment.*(?:detached|cycle|part)|detached garment/iu);
    assert.equal(f.state.acquired, 0);
  } finally {
    b.remove(a);
    parent.add(piece);
    f.dispose();
  }
});

it("the measured shell keeps independent physical failures beside fully covered regions", () => {
  const f = measuredShell();
  try {
    const mount = f.bind();
    const layer = f.instance.model.object.getObjectByName("underwear.shield")!;
    assert.equal(mount.update(), f.covered);
    f.state.report = { ...f.covered, findings: ["A seam opened.", "A face collapsed."] };
    assert.throws(() => mount.update(), (error: Error) =>
      error.cause === f.state.report && /seam opened.*face collapsed/u.test(error.message));
    assert.ok(!layer.visible);
    f.state.report = f.covered;
    assert.equal(mount.update(), f.covered);
    assert.ok(layer.visible);
    assert.equal(f.state.updates, 3);
    assert.equal(f.state.acquired, 1);
  } finally {
    f.dispose();
  }
});

it("a released shell cannot refit or dispose again while another wearer keeps drawing", () => {
  const f = measuredShell();
  const g = measuredShell();
  try {
    const first = f.bind();
    const second = g.bind();
    const top = f.instance.model.object.getObjectByName("underwear.shield");
    assert.ok(top instanceof THREE.Mesh && top.material instanceof THREE.Material);
    let materials = 0;
    let geometries = 0;
    top.material.addEventListener("dispose", () => { ++materials; });
    top.geometry.addEventListener("dispose", () => { ++geometries; });
    assert.equal(first.update(), f.covered);
    assert.equal(second.update(), g.covered);
    f.state.report = { success: false, regions: [], findings: ["no placement"] };
    assert.throws(() => first.update(), /no placement/u);
    first.dispose();
    first.dispose();
    assert.equal(second.update(), g.covered);
    assert.equal(g.state.updates, 2);
    assert.deepEqual([materials, geometries], [1, 1]);
    assert.throws(() => first.checkWearer?.(), /disposed/iu);
    assert.throws(() => first.update(), /disposed/iu);
    assert.equal(f.state.updates, 2);
  } finally {
    f.dispose();
    g.dispose();
  }
});

it.each(["missing", "outside"] as const)(
  "the shell rejects a %s source row before acquiring a fit",
  (problem) => {
    const f = measuredShell();
    try {
      for (const rows of f.regions.values())
        for (let i = 0; i < rows.length; ++i)
          if (rows[i] === 1) rows[i] = problem === "missing" ? 0 : -1;
      assert.throws(f.bind, /garment.*(?:mapping|source|region|vertex)/iu);
      assert.equal(f.state.acquired, 0);
    } finally {
      f.dispose();
    }
  },
);

it("the shell rejects a modified rest shape before acquiring a fit for the original", () => {
  const f = measuredShell();
  try {
    const body = f.instance.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    const original = f.skin.bodyMesh.positions;
    const edited = Float32Array.from(original);
    edited[0] = edited[0]! + 0.01;
    f.instance.applyShape({ positions: new Map([["body", edited]]) });
    assert.ok(f.instance.shapeRevision > 0);
    assert.throws(f.bind, /rest shape/iu);
    assert.equal(f.state.acquired, 0);
  } finally {
    f.dispose();
  }
});

it("the shell reports disposal for both wearer checks and updates without another skin read", () => {
  const f = measuredShell();
  try {
    const mount = f.bind();
    assert.equal(mount.update(), f.covered);
    mount.dispose();
    const calls = [mount.checkWearer!, mount.update];
    const failures = calls.map((read) => {
      try {
        read();
        return "";
      } catch (error) {
        return String(error);
      }
    });
    assert.equal(f.state.updates, 1);
    assert.deepEqual(failures.map((message) => /disposed/iu.test(message)), [true, true], failures.join(", "));
  } finally {
    f.dispose();
  }
});

it("the shell releases its material when the geometry reports a disposal fault", () => {
  const f = measuredShell();
  const failure = new Error("A pending upload failed.");
  const refuseUpload = (): never => { throw failure; };
  try {
    const mount = f.bind();
    const layer = f.instance.model.object.getObjectByName("underwear.shield");
    assert.ok(layer instanceof THREE.Mesh && layer.material instanceof THREE.Material);
    let count = 0;
    layer.material.addEventListener("dispose", () => { ++count; });
    layer.geometry.addEventListener("dispose", refuseUpload);
    try {
      assert.throws(() => mount.dispose(), (error: Error) => error === failure);
      assert.equal(layer.parent, null);
      assert.equal(count, 1);
    } finally {
      layer.geometry.removeEventListener("dispose", refuseUpload);
    }
  } finally {
    f.dispose();
  }
});

it("draws nothing on a body whose pelvis is open", (): void => {
  refuse(bindHumanTube(false).skin, CHOICE,
    /Cannot (?:measure the wearer|resolve the fitted sports set)|Garment coverage failed/u);
}, 900_000);
