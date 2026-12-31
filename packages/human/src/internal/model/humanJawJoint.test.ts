import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanToothPlacement,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { layHumanFace } from "../profile-loft/face/layHumanFace";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { humanJawConstraint } from "../skin-rig/humanJawConstraint";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { layHumanTestNeck } from "../test/skin-rig/layHumanTestNeck";
import { prepareHumanMasterPackedSurface } from "../test/skin-rig/prepareHumanMasterPackedSurface";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanJawJoint } from "./humanJawJoint";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

useHumanTestSharedStore();
const SURVEY: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params: F1_PARAMETERS });

const ADULTS: [string, IAutoMovieHumanParameters][] = [["f1", F1_PARAMETERS]];
for (const [name, { parameters }] of Object.entries(HUMAN_CAST))
  if ((parameters.body.ageYears ?? 0) >= 18) ADULTS.push([name, parameters]);

test.each(ADULTS)("the jaw and measured facial chords of %s agree after parameter resolution", (_, parameters) => {
  const body = humanBodyAnatomyResolve(parameters);
  const head = humanHeadAnatomyResolve(parameters, body);
  const joints = humanHeadJointsOf(body, head);
  const m = humanHeadLandmarksOf(body, head, joints);
  const chord = (a: readonly [number, number], b: readonly [number, number]): number =>
    AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1]);
  const near = (actual: number, expected: number, label: string): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} vs ${expected}`);
  near(joints.chin[0], m.menton[0], "jaw reach");
  near(joints.chin[1], m.menton[1], "jaw height");
  near(chord(m.nasion, m.menton), head.faceHeight, "n-gn");
  const { upperLipHeight, upperFacialHeight } = parameters.head;
  if (upperLipHeight !== undefined) near(chord(m.subnasale, m.stomion), upperLipHeight, "sn-sto");
  if (upperFacialHeight !== undefined) near(chord(m.nasion, m.stomion), upperFacialHeight, "n-sto");
  near(chord(m.labraleSuperius, m.stomion), head.face.mouth.upperVermilionHeight, "ls-sto");
  near(chord(m.labraleInferius, m.stomion), head.face.mouth.lowerVermilionHeight, "li-sto");
});

function jointOf(survey: IAutoMovieModelProducts.ISkinPreparation): IHumanJawJoint {
  const result: ReturnType<typeof humanJawJoint> = humanJawJoint({ ...survey, bind: survey.bind! }, "human.rig");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

test("placing the hinge asks only for the sections of the trunk supporting the head", () => {
  const calls: string[] = [];
  let warn: boolean = false;
  const factories: IAutoMovieHumanPartFactories = { sections: {
    measured: { revision: "one", prepare: ({ selection, stations }) => {
      calls.push(selection.region);
      return { stations, ...(warn && { notes: [{ node: "neck", contract: "neck profile", detail: "Measured at the upper neck." }] }) };
    } },
  } };
  const read = (regions: readonly ("neck" | "pinky" | "littletoe")[]) => {
    const parameters: IAutoMovieHumanParameters = {
      ...SURVEY.parameters,
      design: { parts: { sections: regions.map((region) => ({ region, factory: "measured", revision: "one" })) } },
    };
    return humanJawJoint({ ...SURVEY, parameters, bind: SURVEY.bind! }, "human.rig", factories);
  };
  const neck = read(["neck"]);
  assert.ok(neck.success);
  assert.deepEqual(calls, ["neck"]);
  calls.length = 0;
  assert.deepEqual(read(["pinky", "neck", "littletoe"]), neck);
  assert.deepEqual(calls, ["neck"]);
  warn = true;
  const warned = read(["pinky", "neck", "littletoe"]);
  assert.ok(warned.success);
  assert.deepEqual(warned.value, neck.value);
  assert.deepEqual(warned.warnings?.filter((warning) => warning.expected === "neck profile")
    .map((warning) => warning.segments.slice(-2)), [["sections", 1]]);
});

describe("prepared F1 skin parity", (): void => {
  let surface: ReturnType<typeof prepareHumanMasterPackedSurface>;
  let joint: IHumanJawJoint;
  beforeAll((): void => {
    surface = prepareHumanMasterPackedSurface({ params: F1_PARAMETERS });
    joint = jointOf(SURVEY);
  }, 900_000);

  test("the jaw found from the measures is the jaw of the prepared skin", (): void => {
    const { options } = surface;
    const station = SURVEY.bind!.flatMap(({ stations }) => stations).find(({ joints }) => joints.includes("jaw"))!;
    const { x, y, z } = station.position;
    const jaw: IHumanJawRig = deriveHumanJawRig(options.mouth, options.jaw, [z, y, -x]);
    assert.deepEqual(joint.pivot, { x, y, z });
    assert.equal(joint.range.flexion.max, jaw.flexionLimit);
    for (const axis of ["abduction", "twist"] as const) {
      assert.equal(joint.range[axis].max, Math.max(...jaw.channels.map((channel) => Math.abs(channel[axis]))));
      assert.equal(joint.range[axis].min, 0 - joint.range[axis].max);
    }
    assert.ok(joint.range.abduction.max > 0);
  });

  test("a positive flexion takes the lower incisors down and back about the joint", (): void => {
    const { pivot, axes: { flexion, abduction, twist }, range }: IHumanJawJoint = joint;
    const { neck: [forward, up, right], axis, crown }: IAutoMovieHumanToothPlacement = surface.options.mouth.teeth
      .find(({ name }) => name === "lower.left.centralIncisor")!;
    const edge: IAutoMovieVector3 = AutoMovieGeometryVector3.scale({
      x: -(right + axis[2] * crown.height), y: up + axis[1] * crown.height, z: forward + axis[0] * crown.height,
    }, 0.001);
    // The joint stands behind and above the teeth, near the ears.
    assert.ok(edge.z - pivot.z > 0.05 && pivot.y > edge.y, JSON.stringify({ pivot, edge }));
    const half: number = range.flexion.max * Math.PI / 360;
    const opened: IAutoMovieVector3 = AutoMovieGeometryVector3.add(pivot, AutoMovieGeometryQuaternion.rotateVector(
      { ...AutoMovieGeometryVector3.scale(flexion, AutoMovieGeometryMath.sin(half)), w: AutoMovieGeometryMath.cos(half) }, AutoMovieGeometryVector3.subtract(edge, pivot),
    ));
    assert.ok(opened.y < edge.y - 0.03 && opened.z < edge.z, JSON.stringify({ edge, opened }));
    // The three axes stand square to each other.
    assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.cross(abduction, flexion), twist) < 1e-12);
  });
});

test.each(["smallWoman", "largeMan", "heavyMan", "unequalWoman"] as const)(
  "the light jaw read follows the carried lip and neck landmarks on %s",
  (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const differences: unknown[] = [];
    for (const missing of [false, true]) {
      // A missing lower edge makes the lip contact, rather than the crown,
      // the moving end of the lever. Both use the same measured cranium.
      const person: IAutoMovieHumanParameters = structuredClone(params);
      const incisors: string[] = ["lower.left.centralIncisor", "lower.right.centralIncisor"];
      if (missing) person.head.face.mouth.dentition = { occlusalCant: 5, missing: incisors };
      const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params: person });
      const read: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(survey.bind!, "human.rig");
      assert.ok(read.success);
      const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(survey.parameters);
      const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(survey.parameters, measures);
      const face: ReturnType<typeof layHumanFace> = layHumanFace(read.value, measures, head, layHumanTestNeck(read.value, measures, head), []);
      const { mouth } = registerHumanSkinFace(
        face, read.value, humanBodyAnatomySexOf(survey.parameters), survey.construction.accuracy,
        head.face.mouth.dentition,
      );
      for (const name of incisors)
        assert.equal(mouth.teeth.some((tooth) => tooth.name === name && !tooth.crown.missing), !missing);
      const station: IAutoMovieHumanSharedSkeleton.IStation = survey.bind!.flatMap(({ stations }) => stations)
        .find(({ joints }) => joints.includes("jaw"))!;
      const { x, y, z } = station.position;
      const expected: IHumanJawJoint["range"] = humanJawConstraint(deriveHumanJawRig(mouth, head, [z, y, -x]));
      const joint: IHumanJawJoint = jointOf(survey);
      assert.deepEqual(joint.pivot, station.position);
      assert.deepEqual(jointOf({ ...survey, bind: [...survey.bind!].reverse() }), joint);
      for (const axis of ["flexion", "abduction", "twist"] as const)
        if (!Object.is(joint.range[axis].max, expected[axis].max) ||
          !Object.is(joint.range[axis].min, expected[axis].min))
          differences.push({ missing, axis, got: joint.range[axis], expected: expected[axis] });
    }
    assert.deepEqual(differences, []);
  },
);

test.each(["child", "averageWoman", "largeMan"] as const)(
  "cervical displacement preserves the jaw of the registered face on %s",
  (name): void => {
    const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE[name]);
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(input.parameters);
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(input.parameters, measures);
    const native: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(input.bind!, "human.rig");
    assert.ok(native.success);
    const original: ReturnType<typeof layHumanFace> = layHumanFace(native.value, measures, head, layHumanTestNeck(native.value, measures, head), []);
    const chin: number = original.landmarks.menton[1];
    const changes: unknown[] = [];
    // All teeth are present. Only the height of the cervical station changes.
    for (const share of [0.15, 0.05, 0.025]) {
      const y: number = (chin - share * head.height) / 1000;
      const bind: IAutoMovieHumanSharedSkeleton.ILine[] = input.bind!.map((line) => ({
        ...line,
        stations: line.stations.map((station) => station.joints.includes("neck")
          ? { ...station, position: { ...station.position, y } } : station),
      }));
      const read: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(bind, "human.rig");
      assert.ok(read.success);
      const face: ReturnType<typeof layHumanFace> = layHumanFace(read.value, measures, head, layHumanTestNeck(read.value, measures, head), []);
      const { mouth } = registerHumanSkinFace(
        face, read.value, humanBodyAnatomySexOf(input.parameters), input.construction.accuracy,
        head.face.mouth.dentition,
      );
      const station: IAutoMovieHumanSharedSkeleton.IStation = bind.flatMap(({ stations }) => stations)
        .find(({ joints }) => joints.includes("jaw"))!;
      const p: IAutoMovieVector3 = station.position;
      const expected: IHumanJawJoint["range"] = humanJawConstraint(deriveHumanJawRig(mouth, head, [p.z, p.y, -p.x]));
      const joint: IHumanJawJoint = jointOf({ ...input, bind });
      assert.deepEqual(joint.pivot, p);
      for (const axis of ["flexion", "abduction", "twist"] as const)
        if (!Object.is(joint.range[axis].max, expected[axis].max))
          changes.push({ share, axis, got: joint.range[axis].max, expected: expected[axis].max });
    }
    assert.deepEqual(changes, []);
  },
);

test("a person without a station of the jaw is answered with its name", (): void => {
  const bind: NonNullable<IAutoMovieModelProducts.ISkinPreparation["bind"]> = SURVEY.bind!.map((line) => ({
    ...line,
    stations: line.stations.map((station) => ({ ...station, joints: station.joints.filter((name) => name !== "jaw") })),
  }));
  const result: ReturnType<typeof humanJawJoint> = humanJawJoint({ ...SURVEY, bind }, "human.rig");
  assert.deepEqual(
    result.success ? [] : result.errors.map(({ producer, kind, value }) => [producer, kind, value]),
    [["human.rig", "reference", "jaw"]],
  );
});

test("measured cant and loss of the upper or lower edges survive a failed jaw read", (): void => {
  const baseParams: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE.child.params;
  const lower = ["lower.left.centralIncisor", "lower.right.centralIncisor"] as const;
  const upper = ["upper.left.centralIncisor", "upper.right.centralIncisor"] as const;
  const comparisons: unknown[] = [];
  const references: unknown[] = [];
  for (const dentition of [
    { occlusalCant: 5 },
    {
      occlusalCant: 5,
      missing: lower,
      left: { lower: { centralIncisor: { wear: 0.2 } } },
      right: { lower: { centralIncisor: { wear: 0.8 } } },
    },
    { occlusalCant: 5, missing: upper },
    { occlusalCant: 5, missing: [...lower, ...upper] },
    { occlusalCant: 5, missing: [lower[1]] },
  ] as const) {
    const params: IAutoMovieHumanParameters = structuredClone(baseParams);
    params.head.face.mouth.dentition = dentition;
    const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params });
    // One remaining central edge on each jaw is enough. If neither jaw
    // has one, they both use the same contact profile.
    let profiles = 0;
    const factories: IAutoMovieHumanPartFactories = { features: {
      lips: { region: "lips", revision: "one", prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lips">) => {
        ++profiles;
        return anatomical();
      } },
    } };
    const selected: IAutoMovieHumanParameters = {
      ...survey.parameters,
      design: { parts: { features: [{ region: "lips", factory: "lips", revision: "one" }] } },
    };
    const measured = humanJawJoint({ ...survey, parameters: selected, bind: survey.bind! }, "human.rig", factories);
    assert.ok(measured.success);
    const fast: IHumanJawJoint = measured.value;
    const jointsRead: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(survey.bind!, "human.rig");
    assert.ok(jointsRead.success);
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params, measures);
    assert.deepEqual(head.face.mouth.dentition, dentition);
    const laid: ReturnType<typeof layHumanFace> = layHumanFace(
      jointsRead.value, measures, head, layHumanTestNeck(jointsRead.value, measures, head), []);
    const face: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(
      laid,
      jointsRead.value,
      humanBodyAnatomySexOf(params),
      survey.construction.accuracy,
      head.face.mouth.dentition,
      [],
    );
    const station: IAutoMovieHumanSharedSkeleton.IStation = survey.bind!.flatMap(({ stations }) => stations).find(({ joints }) => joints.includes("jaw"))!;
    const { x, y, z } = station.position;
    const absent: Set<string> = new Set<string>(head.face.mouth.dentition?.missing);
    if (absent.size === lower.length + upper.length) {
      // Without incisor edges the opening is the displacement of Sto.
      // Check the actual station in metres against the skin in mm.
      const radius = AutoMovieGeometryMath.hypot(
        face.mouth.front - 1000 * z, face.mouth.stomion - 1000 * y,
      );
      const angle = fast.range.flexion.max * Math.PI / 180;
      const opened = 2 * radius * AutoMovieGeometryMath.sin(angle / 2);
      assert.ok(Math.abs(opened - head.mouthOpening) <= 1e-9, String(opened));
    }
    for (const name of [...lower, ...upper])
      assert.equal(face.mouth.teeth.some((tooth) => tooth.name === name && !tooth.crown.missing), !absent.has(name));
    const reference: IHumanJawRig = deriveHumanJawRig(face.mouth, head, [z, y, -x]);
    const expected = {
      flexion: { min: 0, max: reference.flexionLimit },
      ...Object.fromEntries((["abduction", "twist"] as const).map((axis) => {
        const max: number = Math.max(...reference.channels.map((c) => Math.abs(c[axis])));
        return [axis, { min: 0 - max, max }];
      })),
    };
    const requested = Number([lower, upper].some((pair) => pair.every((name) => absent.has(name))));
    assert.equal(profiles, requested);
    const result = humanJawJoint({ ...survey, parameters: selected, bind: [] }, "human.rig", factories);
    assert.equal(profiles, requested);
    assert.ok(!result.success && result.errors.some((item) => item.value === "jaw"));
    assert.deepEqual(jointOf(survey), fast);
    comparisons.push({ absent: [...absent], range: fast.range });
    references.push({ absent: [...absent], range: expected });
  }
  assert.deepEqual(comparisons, references);
});
