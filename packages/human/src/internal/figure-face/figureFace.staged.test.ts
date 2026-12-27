import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieHumanInput, IAutoMovieModel, IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionGeometry,
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { afterAll, beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { poseFaceMark } from "../test/polygon/poseFaceMark";

/** Degrees by `joint.axis` and weights by channel, as `poseFaceMark` reads them. */
type Pose = Readonly<Record<string, number>>;

const REST: Pose = {};

/** A wink while one eye turns aside and the other widens and turns up, and the mouth opens. */
const TALKING: Pose = {
  "leftEye.twist": 12, "rightEye.flexion": -8, "head.twist": 25,
  eyeBlinkLeft: 1, eyeWideRight: 1, jawOpen: 0.6, browInnerUp: 1, mouthSmileRight: 0.5,
};

/** Where the person stands, far from the origin and turned. */
const STAND: IAutoMovieRigidTransform = { position: { x: 3, y: 1, z: -2 }, rotation: { x: 0, y: 0.6, z: 0, w: 0.8 } };

/** The face of the polygon figure as a staging draws it, by the rig of the person alone. */
describe("the drawn face in a staging", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const prepared: IAutoMovieRenderPreparedModel[] = [];
  let model: IAutoMovieModel;
  let rig: IAutoMovieResolvedRig;

  beforeAll((): void => {
    const person: IAutoMovieHumanInput = { type: "human", id: "performer", parameters: HUMAN_TEST_PEOPLE.averageWoman.params };
    const drawn = compiler.model.product(person, { type: "polygon", face: true, hair: { color: "#201510", style: "crop" } });
    const profile = compiler.model.product(person, { type: "rig" });
    assert.ok(drawn.success && profile.success);
    model = drawn.value;
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: profile.value });
    assert.ok(admitted.success);
    rig = admitted.value;
  });
  afterAll((): void => {
    for (const one of prepared) one.dispose(true);
    compiler.close();
  });

  function stage(shown: IAutoMovieModel): { instance: IAutoMovieRenderModelInstance; silent: readonly string[]; bare: readonly string[]; play: (pose: Pose) => THREE.Matrix4 } {
    const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(shown);
    prepared.push(template);
    const instance: IAutoMovieRenderModelInstance = template.instantiate();
    const binding = instance.bindBody({ rig });
    const whole = AutoMovieGeometryRigPoseOperations.prepareWholeRig(rig);
    const head: number = whole.rig.links.findIndex(({ id }) => id === "head");
    return {
      instance, silent: binding.silent, bare: binding.bare,
      /** Draw a pose. Returns where the head then stands. */
      play: (pose) => {
        const values: Float64Array = whole.values(Float64Array.from(
          rig.coordinates, ({ of, axis, rest }) => pose[axis === null ? of : `${of}.${axis}`] ?? rest,
        ));
        const swept = AutoMovieKinematicsTreeSweep.sweep({
          rig: whole.rig, want: {}, pose: { body: 0, root: STAND, values, velocity: null, rates: null },
        });
        assert.ok(swept.success);
        const { frames } = swept.value;
        binding.write({ type: "present", frames, values, velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [] });
        instance.model.object.updateMatrixWorld(true);
        return new THREE.Matrix4().compose(
          new THREE.Vector3().fromArray(frames, 7 * head), new THREE.Quaternion().fromArray(frames, 7 * head + 3), new THREE.Vector3(1, 1, 1),
        );
      },
    };
  }

  test("follows the eye joints and the weights on the head, wherever the person stands", (): void => {
    const { instance, bare, silent, play } = stage(model);
    assert.deepEqual(bare, []);
    // A pucker has no mark, and whoever plays one is told.
    assert.ok(silent.includes("mouthPucker"));
    for (const id of ["jawOpen", "eyeBlinkLeft", "browInnerUp", "mouthSmileRight"]) assert.ok(!silent.includes(id), id);
    const marks = model.parts.filter(({ id }) => id.startsWith("face."));
    assert.equal(marks.length, 8);
    const seen: Map<string, number> = new Map();
    for (const pose of [REST, TALKING, REST]) {
      const head: THREE.Matrix4 = play(pose);
      for (const { id, geometry } of marks) {
        const node: THREE.Object3D | undefined = instance.model.parts.get(id);
        assert.ok(node instanceof THREE.Mesh && geometry.type === "mesh", id);
        const rest = poseFaceMark(geometry.mesh);
        for (const [i, corner] of poseFaceMark(geometry.mesh, pose).entries()) {
          const wanted: THREE.Vector3 = new THREE.Vector3().copy(corner).applyMatrix4(head);
          const drawn: THREE.Vector3 = node.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(node.matrixWorld);
          // A drawn corner and its targets are binary32 metres.
          assert.ok(drawn.distanceTo(wanted) < 1e-6, `${id} ${i}: ${drawn.distanceTo(wanted)}`);
          seen.set(id, Math.max(seen.get(id) ?? 0, new THREE.Vector3().copy(corner).distanceTo(new THREE.Vector3().copy(rest[i]!))));
        }
      }
    }
    // The pose moves every mark but the nose by more than a millimetre.
    for (const [id, moved] of seen) assert.equal(moved > 1e-3, id !== "face.nose", `${id} ${moved}`);
  });

  test("lies in the head and over itself without a collision, at rest and in an expression", async (): Promise<void> => {
    const queries = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const headed: IAutoMovieModel = { ...model, parts: model.parts.filter(({ attachedBone }) => attachedBone === "head") };
    const { fits: _fits, ...unfitted } = headed;
    const found = ([headed, unfitted] as const).map((shown): number => {
      const { instance, play } = stage(shown);
      const scene: THREE.Scene = new THREE.Scene();
      scene.add(instance.model.object);
      let findings: number = 0;
      for (const pose of [REST, TALKING]) {
        play(pose);
        scene.updateMatrixWorld(true);
        const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = { id: "face", root: scene, localSeconds: 0, required: true, sweeps: [] };
        // Each mark is a closed solid that the check reads.
        assert.equal(AutoMovieRenderInspectionGeometry.collectCollisionParts(layer, { posedVertices: null }).surfaces.size, shown.parts.length);
        const report = AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: { filmTime: 0 }, layers: [layer], geometry: queries,
          limits: { comparisons: null, posedVertices: null, surfaceTriangles: null, sweptCells: null },
        });
        assert.deepEqual(report.coverage.filter((row) => !row.success && row.type === "unsupported"), []);
        findings += report.findings.length;
      }
      return findings;
    });
    assert.equal(found[0], 0);
    // Without what the model says of its fits, the same marks are reported.
    assert.ok(found[1]! > 0);
  });
});
