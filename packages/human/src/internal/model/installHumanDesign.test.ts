import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../index";
import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";
import { prepareHumanoidSurfaceRayExit } from "../humanoid-surfaces/prepareHumanoidSurfaceRayExit";
import { prepareHumanoidSurfaceRayTools } from "../humanoid-surfaces/prepareHumanoidSurfaceRayTools";
import { humanRings } from "./humanRings";
import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanBindFindings } from "./humanBindFindings";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

test("Human design drives both registrations and partial reads without observing paint", (): void => {
  const runs: string[] = [];
  let prepared = 0;
  const compiler = new AutoMovieCompiler({
    observe: (event) => {
      if (event.type === "execute") runs.push(event.name);
      if (event.type === "service" && event.name === "human.admittedParameters") ++prepared;
    },
  });
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "female", measures: { stature: 1540 } });
  const subject = {
    type: "human", id: "sketch", parameters, massKg: 55,
    prior: { type: "mass", massKg: 55, ageYears: 34 },
  } as const;
  const read = (human: IAutoMovieHumanInput) => {
    const result = compiler.model.product(
      { type: "skin", id: "skin", human, detail: "draw" }, { type: "skinPreparation" },
    );
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  try {
    const neutral = read(subject);
    assert.deepEqual(compiler.model.product(subject, { type: "skeleton" }).value, neutral.skeleton);
    const human = { ...subject, parameters: { ...parameters, design: { targets: [
      { name: "headHeight", reference: "stature", ratio: 0.16 },
      { name: "forearmLength", side: "right", mm: 270 },
      { name: "footLength", mm: 245 },
      { name: "inseam", mm: 650 },
    ] } } } as const;
    const shape = read(human);
    assert.equal(shape.parameters.head.height, 1540 * 0.16);
    assert.notEqual(shape.identity, neutral.identity);
    assert.notDeepEqual(shape.skeleton, neutral.skeleton);
    assert.deepEqual(shape.skeleton.bones.map(({ bone }) => bone), neutral.skeleton.bones.map(({ bone }) => bone));
    assert.deepEqual(humanBindFindings(shape), []);
    assert.ok(shape.bind);
    const arm = (lines: typeof shape.skeleton.centerlines, side: "left" | "right"): number => {
      const stations = lines.flatMap((line) => line.stations);
      const elbow = stations.find((station) => station.joints.includes(`${side}LowerArm`))!.position;
      const wrist = stations.find((station) => station.joints.includes(`${side}Hand`))!.position;
      return AutoMovieGeometryVector3.distance(elbow, wrist);
    };
    // Same rigid links in two frames. The calibration gate compares metres at 1e-12.
    for (const side of ["left", "right"] as const)
      assert.ok(nclose(arm(shape.skeleton.centerlines, side), arm(shape.bind, side), 1e-12));
    assert.ok(arm(shape.bind, "right") > arm(neutral.bind!, "right"));
    const skeleton = compiler.model.product(human, { type: "skeleton" });
    assert.deepEqual(skeleton.value, shape.skeleton);
    const measure = compiler.model.product(human, { type: "measure" });
    if (!measure.success) assert.fail(JSON.stringify(measure.errors));
    assert.equal(measure.value.mass, subject.massKg);
    assert.equal(measure.value.footLength, 0.245);
    for (const name of ["footLength", "headRadius", "forearm"] as const)
      assert.equal(compiler.model.product(human, { type: "bodyMeasure", name }).value, measure.value[name]);
    assert.equal(compiler.model.product(human, { type: "tailorMeasurements" }).value?.inseam, 0.65);
    assert.deepEqual(compiler.model.product(human, { type: "anthropometry" }),
      compiler.model.product(subject, { type: "anthropometry" }));
    const digest = AutoMovieGeometryPlainContentOperations.digestPlainContent;
    assert.ok(verifyHumanPreparation(structuredClone(shape), digest));
    assert.equal(verifyHumanPreparation({ ...shape, identity: neutral.identity }, digest), false);
    const painted = read({ ...human, parameters: { ...human.parameters,
      pigmentation: { melanin: 0.2, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "brown" } } });
    assert.deepEqual(painted, shape);
    assert.deepEqual(read(subject), neutral);
    assert.equal(runs.filter((name) => name === "human.admittedParameters").length, 2);
    assert.equal(prepared, 4);
  } finally {
    compiler.close();
  }
});

test.each([
  ["female", 1540, 55],
  ["male", 1860, 85],
] as const)("Human design resolves a sparse %s observation once for both sides", (sex, stature, massKg) => {
  const compiler = new AutoMovieCompiler();
  const { head } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } }).parameters;
  const prior = { type: "mass", ageYears: 34, massKg } as const;
  const parameters = {
    head, body: { anatomy: { sex, stature } },
    extremities: { arms: { left: { upperArmLength: 310 }, right: {} } },
    design: { targets: [
      { name: "forearmLength", side: "right", reference: "upperArmLength", ratio: 0.78 },
    ] },
  } as const;
  try {
    const publicResult = AutoMovieHumanParameters.resolve(parameters, prior);
    assert.ok(publicResult.success);
    const { value } = publicResult;
    assert.equal(value.estimate.observed.upperArmLength, undefined);
    assert.deepEqual(value.author.parameters.extremities, parameters.extremities);
    assert.equal(value.parameters.extremities?.arms?.right.forearmLength, 310 * 0.78);
    const result = compiler.model.product({
      type: "skin", id: "skin", detail: "draw",
      human: { type: "human", id: "actor", parameters, prior, massKg },
    }, { type: "skinPreparation" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.deepEqual(result.value.parameters.extremities, value.parameters.extremities);
    const replay = AutoMovieHumanParameters.replay(value.author.identity, value.estimate.identity);
    assert.deepEqual(replay.value, value);
  } finally {
    compiler.close();
  }
});

const head = { name: "headHeight", reference: "stature", ratio: 0.24 } as const;
const designs = [
  [head],
  [head, { name: "inseam", reference: "neutral", ratio: 0.8 },
    { name: "forearmLength", reference: "neutral", ratio: 0.78 }],
  [{ name: "trunkLength", reference: "neutral", ratio: 0.78 }],
] as const;

test.each([
  ["female", 1540, 55],
  ["male", 1860, 85],
] as const)("The yoke ray leaves the chest ahead of its station on every %s frame", (sex, stature, massKg) => {
  const compiler = new AutoMovieCompiler();
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } });
  const prior = { type: "mass", ageYears: 34, massKg } as const;
  const { station, direction } = HUMAN_SURFACE_REGION_TABLE.yoke!;
  const unit = AutoMovieGeometryVector3.normalize(direction);
  try {
    const rows = [undefined, ...designs].map((targets) => {
      const person = {
        type: "human", id: "person", prior, massKg,
        parameters: targets ? { ...parameters, design: { targets } } : parameters,
      } as const;
      const body = compiler.model.product(person, { type: "humanoid" });
      const drawing = compiler.model.product(person, { type: "polygonBind" });
      assert.ok(drawing.success);
      const modules = humanRings(drawing.value);
      const rig = compiler.model.product(person, { type: "rig" });
      assert.ok(body.success && drawing.success && modules.success && rig.success);
      const layout = humanSegmentLayout(body.value);
      const geometry = humanSegmentGeometry({
        layout, joints: body.value.joints, bones: drawing.value, modules: modules.value.modules,
      });
      assert.ok(geometry.success);
      const segments = geometry.value.map(({ carrier, shapes }) => ({
        bone: carrier.bone,
        neutral: { position: carrier.origin, rotation: AutoMovieGeometryQuaternion.identity() },
        shapes,
      }));
      const rest = new Map(segments.map(({ bone, neutral }) => [bone, neutral]));
      const tools = prepareHumanoidSurfaceRayTools(rest, { segments });
      const start = tools.station(station);
      const from = rest.get("chest")!.position;
      const to = rest.get("neck")!.position;
      const nominal = AutoMovieGeometryVector3.prepareLerp(from, to)(0.95);
      const cap = modules.value.modules.find((part) => part.bone === "chest")!.rings.at(-1)!;
      const rear = Math.min(...cap.points.map((point) => point.z));
      assert.equal(start.y, nominal.y);
      assert.equal(start.x, nominal.x);
      assert.ok(Math.abs(start.z - Math.max(rear, nominal.z)) < 1e-12);
      const exits = (bone: string, origin = start) => {
        const part = segments.find((item) => item.bone === bone)!;
        return part.shapes.map((shape) =>
          prepareHumanoidSurfaceRayExit(part.neutral, shape)(origin, unit));
      };
      const primary = exits("chest");
      const nominalExit = Math.max(...exits("chest", nominal));
      if (!targets) {
        assert.ok(nominalExit > 0);
        assert.deepEqual(primary, exits("chest", nominal));
      }
      const neighbors = tools.neighbors("chest").map((bone) => [bone, exits(bone)]);
      const site = rig.value.sites?.find(({ id }) => id === "yoke");
      const frame = site?.on.type === "link" && site.on.id === "chest" ? site.on.frame : undefined;
      const normal = frame && AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
      const hit = frame && AutoMovieGeometryVector3.add(frame.position, rest.get("chest")!.position);
      const far = Math.max(...primary);
      const valid = far > 0 && hit && normal && AutoMovieGeometryVector3.dot(normal, unit) > 0 &&
        AutoMovieGeometryVector3.distance(hit, AutoMovieGeometryVector3.addScaled(start, unit, far)) < 1e-12;
      return { start, nominal, nominalExit, primary, neighbors, hit, normal, valid,
        missing: rig.warnings?.filter(({ value }) => value === "yoke").map(({ reason }) => reason) };
    });
    assert.ok(rows.every((row) => row.valid), JSON.stringify(rows));
  } finally {
    compiler.close();
  }
});

test.each([
  ["female", 1540, 55],
  ["male", 1860, 85],
] as const)("Human design keeps contact stations on the drawn %s frame", (sex, stature, massKg) => {
  const compiler = new AutoMovieCompiler();
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } });
  const prior = { type: "mass", ageYears: 34, massKg } as const;
  const neutral = { type: "human", id: "person", parameters, prior, massKg } as const;
  try {
    const plain = compiler.model.product(neutral, { type: "rig" });
    assert.ok(plain.success && plain.value.sites);
    for (const targets of designs) {
      const person = { ...neutral, parameters: { ...parameters, design: { targets } } };
      const rig = compiler.model.product(person, { type: "rig" });
      if (!rig.success) assert.fail(JSON.stringify(rig.errors));
      const sites = rig.value.sites!;
      assert.deepEqual(sites.map(({ id }) => id), plain.value.sites.map(({ id }) => id));
      for (const [name, id, bone, axis, sign] of [
        ["throat", "throat", "neck", "z", 1], ["nape", "nape", "neck", "z", -1],
        ["neckLeft", "leftNeck", "neck", "x", 1], ["neckRight", "rightNeck", "neck", "x", -1],
        ["liver", "liver", "spine", "x", -1], ["spleen", "spleen", "spine", "x", 1],
        ["ribsLeft", "leftRibs", "spine", "x", 1], ["ribsRight", "rightRibs", "spine", "x", -1],
        ["kidneyLeft", "leftKidney", "spine", "z", -1], ["kidneyRight", "rightKidney", "spine", "z", -1],
      ] as const) {
        const site = sites.find((item) => item.id === id);
        assert.ok(site?.on.type === "link" && site.surface.type === "patch", id);
        assert.equal(site.on.id, bone);
        assert.ok(site.surface.outline.every(({ x, z }) => x * x + z * z > 0));
        const { rotation } = site.on.frame;
        const normal = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
        const up = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
        assert.ok(normal[axis] * sign > 0 && up.y > 0, id);
        const skin = compiler.model.product(person, { type: "site", site: name });
        if (!skin.success) assert.fail(JSON.stringify(skin.errors));
        assert.equal(skin.value.bone, bone);
        assert.ok(skin.value.normal[axis] * sign > 0, id);
        assert.ok(Math.abs(AutoMovieGeometryVector3.dot(skin.value.normal, skin.value.forward)) < 1e-12, id);
      }
      const saved = AutoMovieHumanParameters.admit(person.parameters);
      assert.ok(saved.success);
      const restored = AutoMovieHumanParameters.restore(saved.value.identity);
      assert.ok(restored.success);
      const replay = { ...person, parameters: restored.value.parameters };
      assert.deepEqual(compiler.model.product(replay, { type: "rig" }), rig);
    }
    assert.deepEqual(compiler.model.product(neutral, { type: "rig" }), plain);
  } finally {
    compiler.close();
  }
});
