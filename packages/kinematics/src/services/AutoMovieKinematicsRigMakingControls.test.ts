import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieModelPart,
  IAutoMoviePartLeaf,
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingsOf } from "../internal/finding-placing/findingsOf";
import { modelSource } from "../internal/test/modelSource";
import { AutoMovieKinematicsRigMaking } from "./AutoMovieKinematicsRigMaking";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };
const STILL = { position: { x: 0, y: 0, z: 0 }, rotation: UPRIGHT };

function triangle(id: string, positions: number[], given: Partial<IAutoMovieModelPart> = {}): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material: null,
    attachedBone: null,
    transform: null,
    geometry: { type: "mesh", mesh: { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null } },
    ...given,
  };
}

describe("AutoMovieKinematicsRigMaking public controls", (): void => {
  test("partModel applies the motion allowance to the final scaled occurrence", () => {
    const part: IAutoMoviePartLeaf = {
      type: "leaf",
      ports: {},
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.001 },
        weight: { type: "measured", kg: 0.01 },
        color: "#808080",
        roughness: 0.5,
      },
      yields: {
        type: "sheet", along: "x", source: "test", fabric: { bending: 0.005 },
        accuracy: { traction: 12, compliance: 0.01, tangentVariation: 3, nodalError: 0.00075 },
      },
    };
    const make = (scale: number) => {
      const assembled = AutoMovieGeometryModel.assemblePart({ id: "square", root: { part, scale } });
      if (!assembled.success) assert.fail(JSON.stringify(assembled.errors));
      return AutoMovieKinematicsRigMaking.partModel(assembled.value);
    };
    // The full square allows 1 mm. At half scale only 0.5 mm is available.
    const full = make(1);
    if (!full.success) assert.fail(JSON.stringify(full.errors));
    const [sheet] = full.value.loose ?? [];
    assert.ok(sheet?.type === "sheet" && sheet.triangles.length > 0);
    assert.deepEqual(full.warnings ?? [], []);
    const small = make(0.5);
    assert.equal(small.success, false);
    assert.deepEqual(small.errors.map(({ producer, kind, value }) => [producer, kind, value]), [
      ["AutoMoviePhysicsSheetMechanics.cellLength", "undecided", 0.00075],
    ]);
    assert.equal(small.value.loose, undefined);
    assert.deepEqual(make(1), full);
  });

  test("solid converts box, hull, and ground shapes preserving hull points and material fallback", (): void => {
    const hullPoints = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const bounds = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };
    const hullShape: IAutoMovieEnvironmentCollisionShape = {
      id: "rock",
      entryId: "rock",
      partId: null,
      anchored: true,
      bounds,
      frame: { position: { x: 2, y: 0, z: -1 }, rotation: UPRIGHT },
      material: null,
      geometry: { kind: "hull", points: hullPoints },
    };
    const hullSolid = AutoMovieKinematicsRigMaking.solid(hullShape, "unknown");
    assert.equal(hullSolid.kind, "hull");
    assert.equal(hullSolid.material, "unknown");
    assert.deepEqual(hullSolid.points, hullPoints);
    assert.deepEqual(hullSolid.transform, hullShape.frame);

    const boxShape: IAutoMovieEnvironmentCollisionShape = {
      id: "crate",
      entryId: "crate",
      partId: null,
      anchored: true,
      bounds,
      frame: STILL,
      material: { id: "oak", friction: [{ against: "rubber", static: 0.6, kinetic: 0.5, source: "test" }] },
      geometry: { kind: "box", halfExtents: { x: 0.5, y: 0.5, z: 0.5 } },
    };
    const boxSolid = AutoMovieKinematicsRigMaking.solid(boxShape, "unknown");
    assert.equal(boxSolid.kind, "box");
    assert.equal(boxSolid.material, "oak");

    // Edit and restore parity.
    const edited = AutoMovieKinematicsRigMaking.solid({ ...hullShape, frame: STILL }, "unknown");
    assert.equal(edited.kind, "hull");
    assert.deepEqual(edited.transform, STILL);
    assert.deepEqual(AutoMovieKinematicsRigMaking.solid(hullShape, "unknown"), hullSolid);
  });

  test("drawn excludes loose parts and links without solids across unrelated rigs", (): void => {
    const ball = (id: string, x: number): IAutoMovieRigSolid => ({
      kind: "sphere",
      id,
      material: "tin",
      radius: 1,
      transform: { position: { x, y: 0, z: 0 }, rotation: UPRIGHT },
    });
    const link = (id: string, ...solids: readonly IAutoMovieRigSolid[]): IAutoMovieRigLink => ({
      id,
      mass: null,
      solids,
    });
    const capeLoose = [{
      type: "sheet" as const,
      id: "cape",
      material: "cloth",
      rest: Float64Array.of(0, 0, 0),
      triangles: Uint32Array.of(),
      thickness: 0.002,
      density: 0.2,
      stretch: 1,
      shear: 0.4,
      bend: 0.1,
      damping: 0.5,
      fixed: [],
    }];

    // Rig 1: single root with fixed rigid part + far loose cloth part (must be excluded).
    const source1 = modelSource({ fixedParts: ["shell", "cape"] });
    const shell = triangle("shell", [1.5, 0, 0, 0, 1.25, 0, 0, 0, 0.5]);
    const cape = triangle("cape", [50, 0, 0, 51, 0, 0, 50, 1, 0]);
    const drawn1 = AutoMovieKinematicsRigMaking.drawn({
      source: source1,
      rig: { links: [link("root", ball("core", 0))], loose: capeLoose },
      scene: { parts: [shell, cape] },
    });
    assert.ok(nclose(drawn1.root!, 0.5, 0.001));

    // Rig 2: articulated two-link arm where empty root has no drawn parts (0) and arm carries its part.
    const source2 = modelSource({
      joints: [{
        id: "arm",
        kind: "hinge",
        parent: null,
        parts: ["sleeve"],
        rest: { translation: { x: 0, y: 4, z: 0 }, rotation: UPRIGHT, scale: { x: 1, y: 1, z: 1 } },
        axes: [{ channel: "swing", direction: { x: 0, y: 0, z: 1 }, unit: "deg", range: [-45, 45] }],
      }],
    });
    const sleeve = triangle("sleeve", [2, 0, 0, 0, 0, 0, 0, 0, 0.5], {
      transform: { translation: { x: 0, y: 4, z: 0 }, rotation: UPRIGHT, scale: { x: 1, y: 1, z: 1 } },
    });
    const drawn2 = AutoMovieKinematicsRigMaking.drawn({
      source: source2,
      rig: { links: [link("root"), link("arm", ball("bone", 0))] },
      scene: { parts: [sleeve] },
    });
    assert.equal(drawn2.root, 0);
    assert.ok(nclose(drawn2.arm!, 1, 0.001));
    // A link with drawn parts but no solids is omitted from the result.
    assert.deepEqual(
      AutoMovieKinematicsRigMaking.drawn({
        source: modelSource({ fixedParts: ["shell"] }),
        rig: { links: [link("root")] },
        scene: { parts: [shell] },
      }),
      {},
    );

    // Edit and restore parity.
    const moved = AutoMovieKinematicsRigMaking.drawn({
      source: source1,
      rig: { links: [link("root", ball("core", -1))], loose: capeLoose },
      scene: { parts: [shell, cape] },
    });
    assert.ok(nclose(moved.root!, 1.5, 0.001));
    assert.deepEqual(
      AutoMovieKinematicsRigMaking.drawn({
        source: source1,
        rig: { links: [link("root", ball("core", 0))], loose: capeLoose },
        scene: { parts: [shell, cape] },
      }),
      drawn1,
    );
  });

  test("environment static-only fast path skips riding-link ordering and triangulation", (): void => {
    const makeGround = (holeReads: () => void): IAutoMovieEnvironmentCollisionShape => ({
      id: "lawn",
      entryId: "lawn",
      partId: null,
      anchored: true,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 0, z: 2 } },
      frame: STILL,
      material: { id: "grass", friction: [{ against: "sole", static: 0.5, kinetic: 0.4, source: "test" }] },
      geometry: {
        kind: "ground",
        spaceId: "yard",
        surfaceId: "lawn",
        key: "lawn",
        rule: { kind: "constant", value: 0 },
        boundary: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 2 }, { x: 0, z: 2 }],
        get holes() {
          holeReads();
          return [];
        },
      },
    });
    let staticHoleReads = 0;
    const staticRig = AutoMovieKinematicsRigMaking.environment(
      "yard",
      { key: "yard", anchored: [makeGround(() => { ++staticHoleReads; })], movable: [] },
      [{ path: ["bench"], frame: STILL }],
    );
    assert.equal(staticRig.links.length, 1);
    assert.equal(staticRig.joints, undefined);

    let ridingHoleReads = 0;
    const ridingRig = AutoMovieKinematicsRigMaking.environment(
      "ship",
      { key: "ship", anchored: [makeGround(() => { ++ridingHoleReads; })], movable: [] },
      [{ path: ["yard", "bench"], frame: STILL }],
      [],
      [{ path: ["yard"], parentPath: null, restOffset: STILL }],
    );
    assert.equal(ridingRig.links.length, 2);
    assert.ok(ridingHoleReads > staticHoleReads);

    // Edit and restore parity.
    assert.deepEqual(
      AutoMovieKinematicsRigMaking.environment(
        "yard",
        { key: "yard", anchored: [makeGround(() => {})], movable: [] },
        [{ path: ["bench"], frame: STILL }],
      ),
      staticRig,
    );
  });

  test("model tells a drag without a side once, and carries the drag and the rolling of a single ball", (): void => {
    const compile = (...parts: readonly string[]) => {
      const made = AutoMovieKinematicsRigMaking.model(modelSource({
        fixedParts: parts,
        solids: Object.fromEntries(parts.map((id) => [id, [{
          kind: "sphere", id, material: "felt", radius: 0.1, transform: STILL,
        } satisfies IAutoMovieRigSolid]])),
        drag: { coefficient: 0.5, area: 0.02 },
        outcome: { rolling: 0.03, embed: 0.1 },
      }));
      assert.ok(made.value !== null);
      const told = findingsOf(made);
      return {
        flow: made.value.links[0]!.flow,
        rolling: made.value.materials?.find(({ id }) => id === "felt")?.rolling,
        drags: told.filter(({ expected }) => expected.includes("drag was measured")).map(({ severity, kind }) => [severity, kind]),
        impacts: told.map(({ value }) => value).filter((value) => typeof value === "string" && value.includes("embed")),
      };
    };
    const one = compile("ball");
    // 0.5 over 0.02 square metres, spread over the disc of the ball. Its rolling is a length on that radius.
    assert.ok(nclose(one.flow!.drag! * Math.PI * 0.01, 0.01, 0.00001));
    assert.ok(nclose(one.rolling!, 0.003, 0.000003));
    assert.deepEqual([one.drags, one.impacts], [[], ["embed"]]);
    // Two balls are no single one, so both measurements are lost, and each of them is told once.
    const two = compile("ball", "twin");
    assert.deepEqual([two.flow, two.rolling], [undefined, undefined]);
    assert.deepEqual([two.drags, two.impacts], [[["warning", "missing"]], ["rolling, embed"]]);
  });

  test("model and partModel compile clean rigs, reuse supplied fills and zero-home joints, and keep edit/restore parity", (): void => {
    const simpleSource = modelSource({
      fixedParts: ["shell"],
    });
    const madeModel = AutoMovieKinematicsRigMaking.model(simpleSource);
    assert.equal(madeModel.success, true);
    assert.equal(madeModel.value.links.length, 1);
    assert.deepEqual(AutoMovieKinematicsRigMaking.model(simpleSource), madeModel);

    const cube: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: {
        base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: "door",
      root: {
        part: {
          type: "assembly",
          base: "post",
          uses: { post: { part: cube }, leaf: { part: cube } },
          joins: {
            pin: {
              type: "hinge",
              from: { use: "post", name: "top" },
              to: { use: "leaf", name: "base" },
              range: [0, 90],
            },
          },
          controls: { swing: { joint: "pin" } },
        },
      },
    });
    assert.equal(assembled.success, true);
    let outputReads = 0;
    const watchedCompiled = {
      ...assembled.value,
      scene: {
        ...assembled.value.scene,
        get outputs() { ++outputReads; return assembled.value.scene.outputs; },
      },
    };
    const withFills = AutoMovieKinematicsRigMaking.partModel(watchedCompiled, { fills: [] });
    assert.equal(withFills.success, true);
    assert.equal(outputReads, 0);
    assert.deepEqual(withFills.value.controls, { swing: { target: "pin" } });
    assert.equal("axisId" in withFills.value.controls!.swing!, false);

    // Edit controls to empty and restore.
    const noControls = AutoMovieKinematicsRigMaking.partModel({ ...assembled.value, controls: {} }, { fills: [] });
    assert.equal(noControls.success, true);
    assert.equal(noControls.value.controls, undefined);
    const restored = AutoMovieKinematicsRigMaking.partModel(assembled.value, { fills: [] });
    assert.deepEqual(restored, withFills);
  });
});
