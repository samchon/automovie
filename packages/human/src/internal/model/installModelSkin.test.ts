import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGeometry,
  IAutoMovieHumanBranch,
  IAutoMovieHumanError,
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { afterAll, beforeAll, describe, test } from "vitest";

import { HUMAN_CAPTURE_STANCES } from "../../executable/capture/HUMAN_CAPTURE_STANCES";
import { prepareHumanAbdominalTrace } from "../../executable/capture/prepareHumanAbdominalTrace";
import { prepareHumanCaptureStance } from "../../executable/capture/prepareHumanCaptureStance";
import { prepareHumanCaptureStand } from "../../executable/capture/prepareHumanCaptureStand";
import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { resolveHumanDesign } from "../parameter-resolution/resolveHumanDesign";
import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";
import { layHumanTrunk } from "../profile-loft/limb/layHumanTrunk";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { digestHumanSkinSpec } from "../skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../skin-rig/archive/encodeHumanSkin";
import { attachRegisteredSkinTopology } from "../skin-rig/attachRegisteredSkinTopology";
import { bindRegisteredHumanSkin } from "../skin-rig/bindRegisteredHumanSkin";
import { humanSkinPhysicalRows } from "../skin-rig/humanSkinPhysicalRows";
import { registeredHumanSkinRig } from "../skin-rig/registeredHumanSkinRig";
import { registeredHumanWearerLandmarks } from "../skin-rig/registeredHumanWearerLandmarks";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { installHumanArms } from "./installHumanArms";
import { installHumanParameters } from "./installHumanParameters";
import { installModelSkin } from "./installModelSkin";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";
import { verifyHumanArchive } from "./verifyHumanArchive";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

interface IFixture extends ReturnType<typeof installModelSkin> {
  generate: ReturnType<typeof installHumanParameters>["generate"];
  /** What each drawing of the arms was asked for. */
  readonly arms: readonly unknown[];
  executions(name?: string): number;
}

const context: IAutoMovieCompilerQueryContext = {
  digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
  size: () => assert.fail(),
  member: () => assert.fail(),
  index: () => assert.fail(),
  service: () => assert.fail(),
};

// Exercise the same isolation boundary as a top-level compiler read. A
// retained function fails the clone, and a second query would repeat work.
function recordingRegistry(onArm?: (input: unknown) => void) {
  const counts = new Map<string, number>();
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      const memo: Map<string, ReturnType<typeof definition.execute>> = new Map();
      return (current, key) => {
        const digest: string = current.digest(key.input);
        let result: ReturnType<typeof definition.execute> | undefined = memo.get(digest);
        if (!result) {
          if (definition.name === "human.armSketches") onArm?.(key.input);
          counts.set(definition.name, (counts.get(definition.name) ?? 0) + 1);
          result = definition.execute(current, structuredClone(key));
          memo.set(digest, result);
        }
        return structuredClone(result);
      };
    },
  };
  return {
    registry,
    executions: (name?: string): number => name === undefined
      ? [...counts.values()].reduce((a, b) => a + b, 0) : counts.get(name) ?? 0,
  };
}

function fixture(): IFixture {
  const arms: unknown[] = [];
  const { registry, executions } = recordingRegistry((input) => arms.push(input));
  return {
    ...installModelSkin(registry),
    generate: installHumanParameters(registry, () => assert.fail()).generate,
    arms,
    executions,
  };
}

test("settled skin queries freeze physical rows and preserve archive bytes without duplicating the body mesh", (): void => {
  const settledByName: Map<string, boolean> = new Map();
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      settledByName.set(definition.name, definition.settled === true);
      return (current, key) => definition.execute(current, structuredClone(key));
    },
  };
  installModelSkin(registry);
  for (const name of ["human.skinSurface", "human.boundSkin", "human.skinBodyMesh", "human.drawSkin"])
    assert.equal(settledByName.get(name), true, `${name} must be settled`);

  const construction = createHumanTubeConstruction(1, { contact: false });
  const id = AutoMovieGeometryPlainContentOperations.digestPlainContent({ tube: 1 });
  const bound = bindRegisteredHumanSkin(construction, id);
  const plainArchive = encodeHumanSkin(bound.prepared, id, Number.MAX_SAFE_INTEGER);
  let settledBody = bound.prepared.bodyMesh;
  humanSkinPhysicalRows(bound.prepared, (mesh, rows) => {
    assert.ok(Object.isFrozen(rows));
    assert.ok(Object.isFrozen(rows.sources));
    assert.ok(Object.isFrozen(rows.vertices));
    if (mesh === bound.prepared.bodyMesh) settledBody = { ...mesh, physicalVertices: rows };
  });
  const attached = attachRegisteredSkinTopology(bound.prepared, settledBody);
  assert.equal(attached.bodyMesh, settledBody);
  const bodyPart = attached.model.parts.find(({ id: partId }) => partId === "body")!.geometry;
  assert.ok(bodyPart.type === "mesh");
  assert.equal(bodyPart.mesh, settledBody);
  // Source bound mesh stays clean of private physical rows so archive encoding stays bit-for-bit identical.
  assert.equal(bound.prepared.bodyMesh.physicalVertices, undefined);
  assert.deepEqual(encodeHumanSkin(bound.prepared, id, Number.MAX_SAFE_INTEGER), plainArchive);
});

test("arm drawings follow their own joints and finger tapes across edits and undo", () => {
  const { registry, executions } = recordingRegistry();
  const read = installHumanArms(registry)(context);
  const params = HUMAN_TEST_PEOPLE.smallMan.params;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const same = { arm: false, hand: false };
  const fingers = { left: {}, right: {} };
  const base = drawHumanArms.input(body, [{ own }], same, fingers);
  const cold = drawHumanArms(base);
  const first = read(base);
  assert.deepEqual(first, cold);
  assert.notEqual(first.hands, cold.hands);
  const foot = drawHumanArms.input(
    { ...body, heelBreadth: 61 },
    [{ own: { ...own, leftFoot: [42, 70, 20] } }], same, fingers,
  );
  assert.deepEqual(read(foot), cold);
  assert.equal(executions("human.armSketches"), 1);
  for (const side of ["left", "right"] as const) {
    const changed = drawHumanArms.input(
      body, [{ own }, { own }], { ...same, hand: true },
      { ...fingers, [side]: { indexFingerGirth: 58 } },
    );
    const result = read(changed);
    assert.deepEqual(result, drawHumanArms(changed));
    assert.equal(result.armNotes.length, 1);
    assert.equal(result.hands.length, 2);
    assert.deepEqual(result.hands[side === "left" ? 1 : 0], cold.hands[0]);
    assert.notDeepEqual(result.hands[0], result.hands[1]);
  }
  const wrist = structuredClone(own.leftHand!);
  wrist[1] += 1;
  const moved = drawHumanArms.input(body, [{ own: { ...own, leftHand: wrist } }], same, fingers);
  assert.deepEqual(read(moved), drawHumanArms(moved));
  assert.deepEqual(read(structuredClone(base)), cold);
  assert.equal(executions("human.armSketches"), 4);
});

function identify(input: Omit<IPreparation, "identity">): IPreparation {
  return { ...input, identity: humanSkinIdentity(context, input) };
}

test("arm cache keys keep fitted width, turn and standing depth through undo", (): void => {
  const { registry, executions } = recordingRegistry();
  const read = installHumanArms(registry)(context);
  const person = HUMAN_TEST_PEOPLE.averageWoman.params;
  const body = humanBodyAnatomyResolve(person);
  const own = humanCanonicalJointsOf(person);
  const ridge = layHumanTrunk(own, body).form.shoulder;
  assert.ok(ridge?.depths?.length);
  const input = (line: typeof ridge) => drawHumanArms.input(
    body, [{ own }], { arm: false, hand: false }, { left: {}, right: {} }, line,
  );
  const original = read(input(ridge));
  const changed = [
    { ...ridge, half: ridge.half + 2 },
    { ...ridge, turn: ridge.turn + 0.05 },
    { ...ridge, depths: ridge.depths.map(([y, z]) => [y, z + 2] as const) },
  ];
  for (const line of changed) {
    const request = input(line);
    const actual = read(request);
    assert.deepEqual(actual, drawHumanArms(request));
    assert.deepEqual(request.ridge, line);
    assert.deepEqual(read(input(structuredClone(ridge))), original);
  }
  assert.equal(executions("human.armSketches"), 4);
});

test("abdominal observations invalidate detached preparations before any surface is drawn", (): void => {
  const compiler = new AutoMovieCompiler();
  const queries = fixture();
  const base = createHumanParameterExample();
  const read = (layers: Pick<IPreparation["parameters"]["body"]["anatomy"],
    "rectusAbdominisThickness" | "abdominalSubcutaneousFatThickness">) => {
    const result = compiler.model.product({
      type: "skin", id: "drawing", detail: "contact",
      human: { type: "human", id: "actor", parameters: {
        ...base, body: { anatomy: { ...base.body.anatomy, sex: "female", waistCircumference: 705, ...layers } },
      } },
    }, { type: "skinPreparation" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(verifyHumanPreparation(result.value, context.digest));
    return result.value;
  };
  try {
    const original = read({});
    const spec = ({ parameters }: IPreparation) =>
      digestHumanSkinSpec({ revision: "layers", parameters, contact: true });
    for (const key of ["rectusAbdominisThickness", "abdominalSubcutaneousFatThickness"] as const) {
      const changed = read({ [key]: 12 });
      assert.deepEqual(changed.parameters.body.anatomy, { ...original.parameters.body.anatomy, [key]: 12 });
      assert.deepEqual(changed.bind, original.bind);
      assert.deepEqual(changed.skeleton, original.skeleton);
      assert.notEqual(changed.identity, original.identity);
      assert.notEqual(spec(changed), spec(original));
      const stale = { ...changed, identity: original.identity };
      assert.ok(!verifyHumanPreparation(stale, context.digest));
      const result = queries.encode(context, stale);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ segments }) => segments), [["identity"]]);
      assert.equal(queries.executions(), 0);
      assert.deepEqual(read({}), original);
    }
  } finally {
    compiler.close();
  }
});

function crest(): IAutoMovieHumanBranch {
  return {
    id: "crest", anchor: "head",
    frame: { position: { x: 0, y: 0.08, z: 0 }, rotation: Q.identity() },
    sections: [0, 0.1].map((at) => ({ at, outline: [
      { x: 0, y: 0.01 }, { x: -0.01, y: 0 }, { x: 0.01, y: 0 },
    ] })),
  };
}

for (const count of [16, 32])
  test(`Keep surface errors independent of contact and ${count} branch revisions`, (): void => {
    const queries = fixture();
    const plain = identify({
      construction: { accuracy: 0.0001, detail: "coordinates" },
      skeleton: { bones: [], centerlines: [], helpers: [] },
      parameters: createHumanParameterExample(),
    });
    const expected = fixture().skin(context, plain);
    assert.ok(!expected.success && expected.errors.some(({ reason }) => reason.includes("native bind")));
    for (let i: number = 0; i < count; ++i) {
      const branch = { ...crest(), id: `crest-${i}` };
      const edited = identify({
        ...plain, branches: [branch],
        construction: { ...plain.construction, detail: i % 2 ? "coordinates" : "contact" },
      });
      assert.notEqual(plain.identity, edited.identity);
      assert.deepEqual(queries.skin(context, edited), expected);
      assert.deepEqual(queries.skin(context, plain), expected);
    }
    assert.equal(queries.executions("human.boundSkin"), count + 1);
    assert.equal(queries.executions("human.skinSurface"), 1);
    const finer = identify({ ...plain, construction: { ...plain.construction, accuracy: 0.00005 } });
    assert.deepEqual(queries.skin(context, finer), expected);
    const absent = identify({ ...plain, bind: [] });
    assert.deepEqual(queries.skin(context, absent), expected);
    assert.deepEqual(queries.skin(context, plain), expected);
    assert.equal(queries.executions("human.skinSurface"), 3);
    assert.equal(queries.executions("human.armSketches"), 0);
    assert.deepEqual(fixture().skin(context, plain), expected);
  });

test("branch edits invalidate detached bindings and removal restores the original preparation", () => {
  const compiler = new AutoMovieCompiler();
  const branch = crest();
  const read = (branches?: readonly IAutoMovieHumanBranch[]) => {
    const result = compiler.model.product({
      type: "skin", id: "drawing", detail: "draw",
      human: { type: "human", id: "actor", parameters: HUMAN_TEST_PEOPLE.smallMan.params, ...(branches && { branches }) },
    }, { type: "skinPreparation" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result;
  };
  try {
    const plain = read().value;
    const added = read([branch]).value;
    const changed = read([{ ...branch, anchor: "chest" }]).value;
    assert.deepEqual(added.branches, [branch]);
    assert.notEqual(plain.identity, added.identity);
    assert.notEqual(added.identity, changed.identity);
    assert.deepEqual(read([]).value, plain);
    assert.deepEqual(read().value, plain);
    const stale = { ...changed, identity: added.identity };
    assert.ok(!verifyHumanPreparation(stale, context.digest));
    const queries = fixture();
    const encoded = queries.encode(context, stale);
    assert.ok(!encoded.success);
    assert.deepEqual(encoded.errors.map(({ segments }) => segments), [["identity"]]);
    assert.equal(queries.executions(), 0);
    const bad = read([{ ...branch, anchor: "missing" }]);
    assert.deepEqual(bad.value, plain);
    assert.deepEqual(bad.warnings?.filter(({ segments }) => segments.includes("branches")).map(({ segments }) => segments),
      [["human", "branches", 0, "anchor"]]);
  } finally {
    compiler.close();
  }
});

test("a missing bind keeps the earlier deviation warning", () => {
  const queries = fixture();
  const input = identify({
    construction: { accuracy: 0.0001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  });
  for (const deviation of [-0.001, 0.001, -0.001]) {
    const result = queries.wearerSkin(context, input, deviation);
    assert.ok(!result.success && result.errors.some(({ reason }) => reason.includes("native bind")));
    assert.deepEqual((result.warnings ?? []).map(({ segments, value }) => [segments, value]),
      deviation < 0 ? [[["deviation"], deviation]] : []);
  }
});

test("a missing bind separates only the selected attachment revisions across installations", () => {
  const keys = new Map<string, string[]>();
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (current, key) => {
        const seen = keys.get(definition.name) ?? [];
        seen.push(current.digest(key.input));
        keys.set(definition.name, seen);
        return definition.execute(current, structuredClone(key));
      };
    },
  };
  const input: IPreparation = identify({
    construction: { accuracy: 0.0001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  });
  const prepare = (): never => assert.fail("No hair can be built without a bound skin.");
  for (const [chosen, unrelated] of [["one", "a"], [null, "a"], ["two", "a"], ["one", "b"]] as const) {
    const attachments: IAutoMovieHumanPartFactories["attachments"] = {
      ...(chosen && { curve: { revision: chosen, region: "lash", prepare } }),
      unused: { revision: unrelated, region: "scalp", prepare },
    };
    const queries = installModelSkin(registry, { attachments });
    const result = queries.appearance(context, input, {
      appearance: { attachments: [{ region: "lash", side: "right", factory: "curve", revision: "one" }] },
    }, 256);
    assert.ok(!result.success && result.errors.some((error) => error.reason.includes("native bind")));
  }
  const appearances = keys.get("human.appearance")!;
  assert.equal(appearances.length, 4);
  assert.equal(new Set(appearances).size, 3);
  assert.equal(appearances[0], appearances[3]);
  for (const name of ["human.skinSurface", "human.boundSkin"]) {
    assert.equal(keys.get(name)?.length, 4);
    assert.equal(new Set(keys.get(name)).size, 1);
  }
});

test("neutral drawings reuse the projected binding, including an unavailable body", () => {
  const queries = fixture();
  const input = identify({
    construction: { accuracy: 0.0001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  });
  const first = queries.drawing(context, input);
  assert.ok(!first.success && first.errors.some(({ reason }) => reason.includes("native bind")));
  assert.deepEqual(queries.drawing(context, input), first);
  assert.equal(queries.executions("human.drawSkin"), 1);
  assert.equal(queries.executions("human.boundSkin"), 1);
  const edited = identify({ ...input, bind: [] });
  assert.ok(!queries.drawing(context, edited).success);
  assert.deepEqual(queries.drawing(context, input), first);
  assert.equal(queries.executions("human.drawSkin"), 2);
});

test("paint revisions request one coordinate binding and separate appearance keys", (): void => {
  const queries: IFixture = fixture();
  const input: IPreparation = identify({
    construction: { accuracy: 0.0001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  });
  const charted: IPreparation = identify({ ...input, construction: { ...input.construction, detail: "coordinates" } });
  // Empty bones stop at the native bind check. Observe the actual keys up
  // to this boundary without building another full body just to count them.
  for (const b of [0, 1, 0]) {
    const result = queries.appearance(context, input, {
      appearance: { skin: { oiliness: 0, wrinkles: 0, paint: { base: { r: 0, g: 1, b, a: 1, hex: null } } } },
    });
    assert.ok(!result.success && result.errors.some((error) => error.reason.includes("native bind")));
  }
  assert.ok(!queries.skin(context, charted).success);
  assert.equal(queries.executions("human.appearance"), 2);
  assert.equal(queries.executions("human.boundSkin"), 1);
  assert.equal(queries.executions("human.skinSurface"), 1);
});

test("detached edits refuse before construction, while missing registration reports the actual evidence", (): void => {
  const queries: IFixture = fixture();
  const input: IPreparation = identify({
    construction: { accuracy: 0.0001, detail: "draw" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  });
  const edits: IPreparation[] = [
    { ...input, bind: [] },
    { ...input, construction: { ...input.construction, detail: "coordinates" } },
    { ...input, parameters: { ...input.parameters, head: { ...input.parameters.head, mouthOpening: 48 } } },
  ];
  for (const edit of edits) {
    const stale: ReturnType<typeof queries.encode> = queries.encode(context, edit);
    assert.ok(!stale.success);
    assert.deepEqual(stale.errors.map((error) => error.segments), [["identity"]]);
  }
  assert.equal(queries.executions(), 0);

  const missing: ReturnType<typeof queries.skin> = queries.skin(context, input);
  assert.ok(!missing.success);
  assert.ok(missing.errors.some((error) => error.reason.includes("native bind")));
  const encoded: ReturnType<typeof queries.encode> = queries.encode(context, input);
  assert.ok(!encoded.success);
  assert.ok(encoded.errors.every((error) => error.producer === "human.encodeSkin"));
  assert.deepEqual(encoded.errors.map(({ segments, reason }) => ({ segments, reason })),
    missing.errors.map(({ segments, reason }) => ({ segments, reason })));
  assert.deepEqual(encoded.errors.map(({ segments }) => segments), [["human", "observations"]]);
});

test.each([
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan],
  ["smallWoman", HUMAN_TEST_PEOPLE.smallWoman],
  ["unequalWoman", HUMAN_TEST_PEOPLE.unequalWoman],
] as const)("a generated calibration straightens the native limbs and maps their bind points into T, %s", (_name, person): void => {
  const { body, head, extremities } = createRegisteredHumanSurvey(person).parameters;
  assert.ok(extremities);
  const generated = fixture().generate(context, { body, head, extremities });
  assert.ok(generated.success, generated.success ? "" : JSON.stringify(generated.errors));
  const { skeleton, bind } = generated.value;
  const rig = registeredHumanSkinRig(skeleton, bind, "generated");
  const pivots = new Map<string, ReturnType<typeof V.add>>();
  for (const bone of rig.skeleton.bones) {
    const point = bone.parent === null ? bone.rest.translation :
      V.add(pivots.get(bone.parent)!, bone.rest.translation);
    pivots.set(bone.bone, point);
    const [x, y, z] = rig.jointPositions.get(bone.bone)!;
    assert.ok(V.distance(point, { x, y, z }) < 1e-12, bone.bone);
  }
  const stations = (line: IAutoMovieHumanSharedSkeleton.ILine) => line.stations;
  const rest = skeleton.centerlines.flatMap(stations);
  const native = bind.flatMap(stations);
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? 1 : -1;
    for (const [from, to, axis] of [
      [`${side}UpperArm`, `${side}LowerArm`, { x: sign, y: 0, z: 0 }],
      [`${side}LowerArm`, `${side}Hand`, { x: sign, y: 0, z: 0 }],
      [`${side}UpperLeg`, `${side}LowerLeg`, { x: 0, y: -1, z: 0 }],
      [`${side}LowerLeg`, `${side}Foot`, { x: 0, y: -1, z: 0 }],
    ] as const) {
      const a = native.find((station) => station.joints.includes(from))!.position;
      const b = native.find((station) => station.joints.includes(to))!.position;
      const p = rest.find((station) => station.joints.includes(from))!.position;
      const q = rest.find((station) => station.joints.includes(to))!.position;
      const delta = V.subtract(q, p);
      assert.ok(V.distance(delta, V.scale(axis, V.distance(a, b))) < 1e-12);
      const inverse = rig.bindings.get(from)!.inverseBind;
      const local = V.add(inverse.position, Q.rotateVector(inverse.rotation, { x: b.z, y: b.y, z: -b.x }));
      assert.ok(V.distance(local, delta) < 1e-12);
    }
  }
});

test("the edited right forearm and head reach the native joint and frame maps before any loft", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "male", measures: { stature: 1790 } });
  const errors: IAutoMovieHumanError[] = [];
  const edited = resolveHumanDesign({
    ...parameters,
    design: { targets: [
      { name: "headHeight", reference: "stature", ratio: 0.14 },
      { name: "forearmLength", side: "right", mm: 281 },
    ] },
  }, errors);
  assert.deepEqual(errors, []);
  const queries = fixture();
  const calibration = (shape: IPreparation["parameters"]) => {
    const generated = queries.generate(context, shape);
    assert.ok(generated.success, generated.success ? "" : JSON.stringify(generated.errors));
    const { skeleton, bind } = generated.value;
    const rig = registeredHumanSkinRig(skeleton, bind, "edited");
    const { joints, frames } = registeredHumanWearerLandmarks(rig);
    const stations = bind.flatMap((line) => line.stations);
    const names = stations.flatMap((station) => station.joints);
    assert.ok(names.length > 0);
    assert.deepEqual(names.filter((name) => !joints[name]), []);
    assert.deepEqual(names.filter((name) => !frames[name]), []);
    for (const { joints: group, position: { x, y, z } } of stations)
      for (const name of group) {
        assert.deepEqual(joints[name], { x: z, y, z: -x }, name);
        assert.ok(V.distance(frames[name]!.position, joints[name]!) < 1e-9, name);
      }
    return {
      span: V.distance(joints.rightHand!, joints.rightLowerArm!),
      head: joints.head,
      identity: identify({
        skeleton, bind, parameters: shape, construction: { detail: "coordinates", accuracy: 0.001 },
      }).identity,
    };
  };
  const selected = calibration(edited.parameters);
  const omitted = calibration(parameters);
  assert.notEqual(selected.identity, omitted.identity);
  assert.notEqual(selected.span, omitted.span);
  assert.notDeepEqual(selected.head, omitted.head);
  assert.equal(queries.executions("human.skinSurface"), 0);
});

interface IRegisteredSuiteState {
  queries: IFixture;
  again: ReturnType<IFixture["generate"]>;
  preparedIdentity: string;
  preparedValidBeforeMutation: boolean;
  preparedValidAfterMutation: boolean;
  fresh: IPreparation;
  drawnSummary?: {
    readonly skeleton: IPreparation["skeleton"];
    readonly bind: string;
    readonly hasCoordinates: boolean;
  };
  encodedSummary?: {
    readonly identity: string;
    readonly archiveValid: boolean;
  };
  originalRootY: number;
  countsAfterGenerate: readonly [number, number, number, number, number];
  countsAfterWearer: readonly [number, number, number, number];
  countsAfterSkin?: readonly [number, number, number];
  countsAfterEncode?: readonly [number, number, number];
}

describe("one registered binding across calibration, skin, archive, wearer, and appearance queries", (): void => {
  let state: IRegisteredSuiteState | undefined;

  const stance = [{ coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 35 }] as const;

  // Stage calibration + neutral surface, skin binding, and archive encoding in
  // separate hooks so no single lifecycle step combines full lofting and full
  // skin binding inside HANG_LIMIT_MS (120 s).
  beforeAll((): void => {
    const queries: IFixture = fixture();
    const survey: IPreparation = createRegisteredHumanSurvey();
    const construction: IPreparation["construction"] = survey.construction;
    const { body, head, extremities } = survey.parameters;
    assert.ok(extremities);
    const shape = { body, head, extremities };
    const generated: ReturnType<IFixture["generate"]> = queries.generate(context, shape);
    assert.ok(generated.success, generated.success ? "" : JSON.stringify(generated.errors));
    const { skeleton } = generated.value;
    const prepared: IPreparation = identify({ ...generated.value, parameters: shape, construction });
    const preparedValidBeforeMutation: boolean = verifyHumanPreparation(prepared, context.digest);
    const originalRootY: number = skeleton.bones[0]!.rest.translation.y;
    skeleton.bones[0]!.rest.translation.y += 1;
    const preparedValidAfterMutation: boolean = verifyHumanPreparation(prepared, context.digest);
    const again: ReturnType<IFixture["generate"]> = queries.generate(context, structuredClone(shape));
    assert.ok(again.success);
    const countsAfterGenerate: readonly [number, number, number, number, number] = [
      queries.executions("human.rigPlacement"),
      queries.executions("human.parameterRig"),
      queries.executions("human.skinSurface"),
      queries.executions("human.boundSkin"),
      queries.executions("human.skinArchive"),
    ];
    const fresh: IPreparation = identify({ ...again.value, parameters: shape, construction });
    const surfaceRead: ReturnType<IFixture["wearer"]> = queries.wearer(context, fresh);
    assert.ok(surfaceRead.success, surfaceRead.success ? "" : JSON.stringify(surfaceRead.errors));
    const countsAfterWearer: readonly [number, number, number, number] = [
      queries.executions("human.skinSurface"),
      queries.executions("human.skinWearer"),
      queries.executions("human.boundSkin"),
      queries.executions("human.skinArchive"),
    ];
    state = {
      queries,
      again,
      preparedIdentity: prepared.identity,
      preparedValidBeforeMutation,
      preparedValidAfterMutation,
      fresh,
      originalRootY,
      countsAfterGenerate,
      countsAfterWearer,
    };
  }, 120_000);

  beforeAll((): void => {
    assert.ok(state);
    const fitted = state.queries.wearer(context, state.fresh, stance);
    assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
    assert.equal(state.queries.executions("human.boundSkin"), 1);
    assert.equal(state.queries.executions("human.posedWearer"), 1);
    assert.equal(state.queries.executions("human.skinArchive"), 0);
    const drawn: ReturnType<IFixture["skin"]> = state.queries.skin(context, state.fresh);
    assert.ok(drawn.success, drawn.success ? "" : JSON.stringify(drawn.errors));
    state.drawnSummary = {
      skeleton: drawn.value.skeleton,
      bind: drawn.value.bind,
      hasCoordinates: Boolean(drawn.value.coordinates),
    };
    state.countsAfterSkin = [
      state.queries.executions("human.skinSurface"),
      state.queries.executions("human.boundSkin"),
      state.queries.executions("human.skinArchive"),
    ];
  }, 120_000);

  beforeAll((): void => {
    assert.ok(state);
    const encoded: ReturnType<IFixture["encode"]> = state.queries.encode(context, structuredClone(state.fresh));
    assert.ok(encoded.success, encoded.success ? "" : JSON.stringify(encoded.errors));
    state.encodedSummary = {
      identity: encoded.value.identity,
      archiveValid: verifyHumanArchive(state.fresh, encoded.value.archive),
    };
    state.countsAfterEncode = [
      state.queries.executions("human.skinSurface"),
      state.queries.executions("human.boundSkin"),
      state.queries.executions("human.skinArchive"),
    ];
  }, 120_000);

  afterAll((): void => {
    state = undefined;
  });

  test("equal measures find one calibration again, and an edit of its result does not reach it", (): void => {
    assert.ok(state && state.drawnSummary && state.encodedSummary && state.countsAfterSkin && state.countsAfterEncode);
    const {
      preparedIdentity,
      preparedValidBeforeMutation,
      preparedValidAfterMutation,
      fresh,
      again,
      originalRootY,
      countsAfterGenerate,
      countsAfterWearer,
      drawnSummary,
      countsAfterSkin,
      encodedSummary,
      countsAfterEncode,
    } = state;
    assert.equal(preparedValidBeforeMutation, true);
    assert.equal(preparedValidAfterMutation, false);
    assert.ok(verifyHumanPreparation(fresh, context.digest));
    assert.ok(again.success);
    assert.equal(again.value.skeleton.bones[0]!.rest.translation.y, originalRootY);
    // Equal measures found the placement and its calibration again.
    assert.deepEqual(countsAfterGenerate, [1, 1, 0, 0, 0]);
    // Reading the neutral wearer surface builds only the surface without binding or archiving.
    assert.deepEqual(countsAfterWearer, [1, 1, 0, 0]);

    // The edit above reached the skeleton of the first preparation.
    assert.equal(fresh.identity, preparedIdentity);
    assert.equal(drawnSummary.skeleton, again.value.skeleton);
    assert.equal(drawnSummary.bind, fresh.identity);
    assert.equal(drawnSummary.hasCoordinates, true);
    // Same-session skin reads bind once without encoding an archive.
    assert.deepEqual(countsAfterSkin, [1, 1, 0]);
    assert.equal(encodedSummary.archiveValid, true);
    assert.equal(drawnSummary.bind, encodedSummary.identity);
    assert.deepEqual(countsAfterEncode, [1, 1, 1]);
  });

  test("the direct surface and installed archive agree on bind geometry and construction findings", (): void => {
    assert.ok(state);
    const { queries, fresh } = state;
    const direct = prepareHumanSkinSurface(fresh);
    assert.ok(direct.success, direct.success ? "" : JSON.stringify(direct.errors));
    const encoded = queries.encode(context, fresh);
    assert.ok(encoded.success, encoded.success ? "" : JSON.stringify(encoded.errors));
    const { archive, identity } = encoded.value;
    const restored = decodeHumanSkin(archive, identity, archive.length);
    const { mesh, options } = direct.value;
    const { vertices, rows } = AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(
      mesh.positions.length / 3, mesh.indices,
    );
    const positions = new Float32Array(3 * vertices.length);
    vertices.forEach((v, row) => positions.set(mesh.positions.subarray(3 * v, 3 * v + 3), 3 * row));
    assert.deepEqual(restored.bodyMesh.positions, positions);
    assert.deepEqual(Uint32Array.from(restored.bodyMesh.indices!), Uint32Array.from(mesh.indices, (v) => rows[v]!));
    assert.equal(options.accuracy, fresh.construction.accuracy);
    assert.deepEqual(direct.value.bind, fresh.bind);
    // Binding appends its own notes after the original construction's.
    const notes = options.diagnostics ?? [];
    assert.deepEqual(restored.constructionDiagnostics.slice(0, notes.length), notes);
    assert.equal(queries.executions("human.armSketches"), 1);
    assert.equal(queries.executions("human.skinSurface"), 1);
  });

  test("a seated trace follows the same archived abdominal vertices through each stage and back", (): void => {
    assert.ok(state);
    const { queries, fresh } = state;
    const encoded = queries.encode(context, fresh);
    assert.ok(encoded.success);
    const { archive, identity } = encoded.value;
    const prepared = decodeHumanSkin(archive, identity, archive.length);
    const body = humanBodyAnatomyResolve(fresh.parameters);
    const stand = prepareHumanCaptureStance(prepared.model.rig!, prepareHumanCaptureStand(body, prepared.restBones));
    const lines: string[] = [];
    const trace = prepareHumanAbdominalTrace(prepared, body, (line) => lines.push(line));
    assert.ok(lines.some((line) => line.includes("replay=hips")));
    const ids = (line: string): string[] => line.match(/\[\d+\]/gu) ?? [];
    const rest = lines.flatMap(ids);
    assert.ok(rest.length > 1);
    const read = (stance: "neutral" | "seated"): string[] => {
      lines.length = 0;
      trace({ root: null, values: stand(HUMAN_CAPTURE_STANCES[stance]) });
      const stages = lines.slice(0, 4);
      assert.deepEqual(stages.map((line) => line.split(" ")[0]), ["weights", "weights+folds", "weights+folds+targets", "instance"]);
      for (const stage of stages) assert.deepEqual(ids(stage), rest);
      return stages;
    };
    const before = read("neutral");
    const after = read("seated");
    assert.notEqual(before[3], after[3]);
    assert.deepEqual(read("neutral"), before);
  });

  test("one registered binding supplies detached archives, anatomical toes and material readers", (): void => {
    assert.ok(state);
    const { queries, fresh: input } = state;
    const encodedRead: ReturnType<typeof queries.encode> = queries.encode(context, structuredClone(input));
    assert.ok(encodedRead.success, encodedRead.success ? "" : JSON.stringify(encodedRead.errors));
    const { archive, identity } = encodedRead.value;
    const wearer = queries.wearer(context, input);
    assert.ok(wearer.success, wearer.success ? "" : JSON.stringify(wearer.errors));
    assert.ok(wearer.value.vertices.length > 0);
    assert.ok(wearer.value.vertices.length < wearer.value.neutral.positions.length / 3);
    assert.ok(wearer.value.neutral.indices.length > 0);
    assert.equal("accepts" in wearer.value.neutral, false);
    // Bone frames of the native skin stand on its own joints, and the ankle's place
    // in the shin leads to the ankle of this skin.
    const { frames, joints: landmarks } = wearer.value.neutral;
    assert.ok(frames);
    for (const [bone, frame] of Object.entries(frames))
      assert.ok(V.distance(frame!.position, landmarks[bone as keyof typeof landmarks]!) < 1e-9, bone);
    // Each joint of the bind has its place and its frame there. The native skin has forward, up and right axes.
    for (const { joints, position: { x, y, z } } of input.bind!.flatMap(({ stations }) => stations))
      for (const joint of joints) {
        assert.deepEqual(landmarks[joint], { x: z, y, z: -x }, joint);
        assert.ok(frames[joint], joint);
      }
    for (const side of ["left", "right"] as const) {
      const knee = landmarks[`${side}LowerLeg`]!;
      const ankle = landmarks[`${side}Foot`]!;
      const { translation } = input.skeleton!.bones.find(({ bone }) => bone === `${side}Foot`)!.rest;
      const shin = Q.rotateVector(frames[`${side}LowerLeg`]!.rotation, translation);
      assert.ok(V.distance(V.add(knee, shin), ankle) < 1e-9, side);
    }
    const drawOnly = identify({ ...input, construction: { ...input.construction, detail: "draw" } });
    assert.ok(queries.wearer(context, drawOnly).success);
    assert.equal(queries.executions("human.skinWearer"), 1);
    // Between hips and chest the trunk is one closed outline inside the whole one.
    const sections = queries.sections(context, input);
    assert.ok(sections.success, sections.success ? "" : JSON.stringify(sections.errors));
    const { floor, crown, cut } = sections.value;
    const [hips, chest] = ["hips", "chest"].map((name) => 1000 * input.bind!.flatMap(({ stations }) => stations)
      .find(({ joints }) => joints.some((joint) => joint === name))!.position.y);
    assert.ok(floor < hips! && chest! < crown);
    const [torso, whole] = [true, false].map((selected) => cut((hips! + chest!) / 2 - floor, selected, [[1, 0]]));
    assert.deepEqual([torso!.outer.length, torso!.flags], [1, []]);
    assert.ok(torso!.extremes![0]!.reach <= whole!.extremes![0]!.reach);
    assert.equal(queries.executions("human.skinSurface"), 1);
    assert.equal(queries.executions("human.boundSkin"), 1);
    assert.equal(queries.executions("human.skinArchive"), 1);
    assert.equal(identity, input.identity);
    assert.ok(verifyHumanPreparation(input, context.digest));
    assert.ok(verifyHumanArchive(input, archive));
    const general: string = digestHumanSkinSpec({
      revision: input.identity, parameters: input.parameters, accuracy: input.construction.accuracy,
    });
    assert.equal(verifyHumanArchive({ identity: general }, archive), false);
    const restored: IAutoMovieHumanPreparedSkin = decodeHumanSkin(archive, identity, archive.length);
    assert.equal(restored.revision, identity);
    assert.deepEqual(restored.bodyMesh.positions, wearer.value.neutral.positions);
    assert.deepEqual(Uint32Array.from(restored.bodyMesh.indices!), wearer.value.neutral.indices);
    assert.deepEqual(encodeHumanSkin(restored, identity, archive.length), archive);
    // A garment is fitted on the same bent person that the archive gives back.
    const fitted = queries.wearer(context, input, stance);
    assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
    const { neutral: bent } = fitted.value;
    const instance = restored.instantiate();
    try {
      assert.ok(instance.applyPose({ root: null, values: stance }).success);
      assert.equal(instance.valueOf(stance[0].coordinate), stance[0].value);
      assert.deepEqual(instance.positions(), bent.positions);
      for (const { bone, worldPosition } of instance.resolvedBones()) assert.deepEqual(bent.joints[bone], worldPosition, bone);
    } finally {
      instance.dispose();
    }
    assert.deepEqual(bent.indices, wearer.value.neutral.indices);
    assert.notDeepEqual(bent.joints.rightHand, landmarks.rightHand);
    // The forearm is one rigid length in both, in metres.
    const span = (at: typeof landmarks): number => V.distance(at.rightHand!, at.rightLowerArm!);
    assert.ok(Math.abs(span(landmarks) - span(bent.joints)) < 1e-12);
    // A posed skin has live joints, and its frames come from the pose.
    assert.equal(bent.frames, undefined);
    const refitted = queries.wearer(context, structuredClone(input), structuredClone(stance));
    assert.ok(refitted.success);
    assert.deepEqual(refitted.value.neutral.positions, bent.positions);
    for (const name of ["human.armSketches", "human.skinSurface", "human.boundSkin", "human.posedWearer", "human.skinArchive"])
      assert.equal(queries.executions(name), 1, name);
    const stripped: Uint8Array = encodeHumanSkin(restored, identity, archive.length, { includeCoordinates: false });
    assert.equal(verifyHumanArchive(input, stripped), false);
    const contact: IPreparation = identify({
      ...input, construction: { ...input.construction, detail: "contact" },
    });
    assert.equal(verifyHumanArchive(contact, encodeHumanSkin(
      { ...restored, revision: contact.identity }, contact.identity, archive.length,
    )), false);
    archive.fill(0);
    const result: ReturnType<typeof queries.skin> = queries.skin(context, input);
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    const { bodyMesh, bind, model, joints, meshes, skeleton, coordinates } = result.value;
    const driven: IAutoMovieMeshMorphTarget[] = bodyMesh.targets!.filter(
      ({ weight }): boolean => weight !== undefined,
    );
    const leftLids: string[] = driven
      .map(({ name }): string => name)
      .filter((name): boolean => /^left(Upper|Lower)Lid_/u.test(name));
    const rightLids: string[] = driven
      .map(({ name }): string => name)
      .filter((name): boolean => /^right(Upper|Lower)Lid_/u.test(name));
    assert.ok(leftLids.length > 0 && rightLids.length > 0);
    const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(model.rig!);
    const restWeights: readonly number[] = RigPose.prepareShapeWeights(driven, poser)(poser.rest);
    assert.deepEqual(
      driven
        .map(({ name }, i): [string, number] => [name, restWeights[i]!])
        .filter(([, weight]): boolean => weight !== 0),
      [],
    );
    assert.deepEqual(wearer.value.neutral.positions, bodyMesh.positions);
    assert.deepEqual(wearer.value.neutral.indices, Uint32Array.from(bodyMesh.indices!));
    assert.equal(bind, identity);
    assert.equal(skeleton, input.skeleton);
    const geometry: IAutoMovieGeometry = model.parts[0]!.geometry;
    assert.ok(geometry.type === "mesh");
    const anatomical: IAutoMovieMeshSkin = bodyMesh.skin!;
    const drawing: IAutoMovieMeshSkin = geometry.mesh.skin!;
    assert.equal(drawing.weights, anatomical.weights);
    assert.deepEqual(joints.map((entry) => entry.joint), anatomical.joints);
    assert.ok(anatomical.joints.includes("leftToe2Proximal"));
    assert.ok(!drawing.joints.includes("leftToe2Proximal"));
    assert.ok(drawing.joints.includes("leftToes"));
    assert.ok(!drawing.joints.includes("upperChest"));
    const correctives: IAutoMovieMeshSkinCorrectives = anatomical.correctives!;
    assert.ok(correctives.folds.length > 0);
    assert.ok(correctives.folds.every(({ swings }) =>
      swings.every(({ bone, parent }) => bone !== "upperChest" && parent !== "upperChest")));
    assert.equal(bodyMesh.positions.length, meshes[0]!.rows.length * 3);
    assert.ok(coordinates);
    const vertex: number = bodyMesh.indices![0]!;
    const point: IAutoMovieHumanMaterialCoordinate = coordinates.coordinate(vertex);
    assert.equal(point.owner, restored.coordinate(vertex).owner);
    assert.ok(coordinates.locate(point).vertices.includes(vertex));
    assert.equal(correctives.folds, drawing.correctives!.folds);
    const share: number = correctives.folds[0]!.share;
    correctives.folds[0]!.share = share / 2;
    const againRead: ReturnType<typeof queries.skin> = queries.skin(context, input);
    assert.ok(againRead.success);
    assert.equal(againRead.value.bodyMesh.skin!.correctives!.folds[0]!.share, share);
    const copy: ReturnType<typeof queries.encode> = queries.encode(context, input);
    assert.ok(copy.success && verifyHumanArchive(input, copy.value.archive));
    const neutral = queries.appearance(context, input, {});
    assert.ok(neutral.success);
    assert.equal(neutral.value.model.id, model.id);
    assert.deepEqual(neutral.value.losses, []);
    const draw = identify({ ...input, construction: { ...input.construction, detail: "draw" } });
    function portrait(melanin: number, size?: number, told: readonly string[] = []): IAutoMovieModelProducts.IAppearance {
      const appearanceResult = queries.appearance(context, draw, {
        pigmentation: { melanin, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
      }, size);
      assert.ok(appearanceResult.success, appearanceResult.success ? "" : JSON.stringify(appearanceResult.errors));
      assert.deepEqual((appearanceResult.warnings ?? []).map(({ segments, value }) => [...segments, value].join(".")), told);
      assert.ok((appearanceResult.warnings ?? []).every(({ severity }) => severity === "warning"));
      return appearanceResult.value;
    }
    const first = portrait(0.1);
    // A pigment beyond its range is drawn at the end of the range and named.
    const second = portrait(5, undefined, ["human.parameters.pigmentation.melanin"]);
    assert.notEqual(first.model.id, second.model.id);
    const a = first.model.parts.find((part) => part.id === "body")!.geometry;
    const b = second.model.parts.find((part) => part.id === "body")!.geometry;
    assert.ok(a.type === "mesh" && b.type === "mesh");
    assert.notDeepEqual(a.mesh.colors, b.mesh.colors);
    assert.deepEqual(first.model.parts.map((part) => part.id), model.parts.map((part) => part.id));
    const positions = a.mesh.positions;
    const initial = positions[0]!;
    const colour = a.mesh.colors![0]!;
    positions[0] = initial + 1;
    a.mesh.colors![0] = colour + 1;
    // An edge that no image has falls back to the one drawn before.
    const repeated = portrait(0.1, 0, ["size.0"]);
    const c = repeated.model.parts.find((part) => part.id === "body")!.geometry;
    assert.ok(c.type === "mesh");
    assert.equal(c.mesh.positions[0], initial);
    assert.equal(c.mesh.colors![0], colour);
    assert.equal(repeated.model.id, first.model.id);
    // A drawing without coordinates is the same binding under its own name.
    const plain: ReturnType<typeof queries.skin> = queries.skin(context, draw);
    assert.ok(plain.success);
    assert.equal(plain.value.coordinates, null);
    assert.deepEqual([plain.value.bind, plain.value.model.id], [draw.identity, `human.skin.${draw.identity}`]);
    assert.deepEqual(plain.value.bodyMesh.positions, bodyMesh.positions);
    assert.equal(queries.executions("human.boundSkin"), 1);
    assert.equal(queries.executions("human.skinArchive"), 1);
    assert.equal(queries.executions("human.appearance"), 2);
    assert.equal(queries.executions("human.armSketches"), 1);
    assert.ok(c.mesh.physicalVertices);
    assert.equal(c.mesh.physicalVertices.vertices.length, meshes[0]!.rows.length);
  });

  // Each edit draws one more person beside the one of the suite, so no case
  // draws a second whole surface only to have something to compare with.
  test.each([
    ["neckBaseCircumference", 1.04],
    ["rectusAbdominisThickness", 14],
    ["abdominalSubcutaneousFatThickness", 28],
  ] as const)("an edited %s draws one new surface, and its undo finds the first one again", (key, edit): void => {
    assert.ok(state);
    const { queries, fresh } = state;
    const { parameters } = fresh;
    const { body } = parameters;
    // The girth grows by a share, and a layer that nobody measured gets a thickness in millimetres.
    const stated = humanBodyAnatomyResolve(parameters)[key];
    const value = key === "neckBaseCircumference" ? stated! * edit : edit;
    assert.notEqual(value, stated);
    const changed = identify({
      ...fresh,
      parameters: { ...parameters, body: { ...body, anatomy: { ...body.anatomy, [key]: value } } },
    });
    const spec = (input: IPreparation): string =>
      digestHumanSkinSpec({ revision: "edit", parameters: input.parameters, contact: true });
    assert.notEqual(changed.identity, fresh.identity);
    assert.notEqual(spec(changed), spec(fresh));
    function read(input: IPreparation) {
      const result = queries.wearer(context, input);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      return result.value.neutral;
    }
    const counts = (): number[] =>
      ["human.skinSurface", "human.boundSkin", "human.skinArchive"].map((name) => queries.executions(name));
    const [surfaces, bound, archives] = counts();
    const original = read(fresh);
    assert.deepEqual(counts(), [surfaces, bound, archives]);
    const drawn = queries.arms.length;
    const edited = read(changed);
    assert.notDeepEqual(edited.positions, original.positions);
    if (key === "neckBaseCircumference") {
      // The arms meet the trunk at its ridge, which the tape of the neck moves.
      assert.equal(queries.arms.length, drawn + 1);
      const ridge = (request: unknown): unknown => {
        assert.ok(request && typeof request === "object" && "ridge" in request && request.ridge);
        return request.ridge;
      };
      assert.notDeepEqual(ridge(queries.arms.at(-1)), ridge(queries.arms[0]));
    }
    assert.deepEqual(read(structuredClone(fresh)), original);
    assert.deepEqual(counts(), [surfaces! + 1, bound, archives]);
  });

  test("a crest adds obstacles without redrawing the surface for contact or undo", (): void => {
    assert.ok(state);
    const { queries, fresh } = state;
    const contact = identify({
      ...fresh, construction: { ...fresh.construction, detail: "contact" },
    });
    const extended = identify({ ...contact, branches: [crest()] });
    const read = (input: IPreparation) => {
      const result = queries.wearer(context, input);
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      return result.value.neutral;
    };
    const start = queries.executions("human.skinSurface");
    const original = read(fresh);
    assert.deepEqual(read(contact), original);
    const added = read(extended);
    assert.ok(added.obstacles?.length);
    assert.deepEqual(added.positions, original.positions);
    assert.deepEqual(added.indices, original.indices);
    assert.deepEqual(added.rings, original.rings);
    assert.deepEqual(read(fresh), original);
    assert.equal(queries.executions("human.skinSurface"), start);
  });
});
