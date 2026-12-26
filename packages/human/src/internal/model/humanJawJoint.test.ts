import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanToothPlacement, IAutoMovieModelProducts, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { layHumanFace } from "../profile-loft/face/layHumanFace";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanMasterPackedSurface } from "../test/skin-rig/prepareHumanMasterPackedSurface";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanJawJoint } from "./humanJawJoint";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

useHumanTestSharedStore();
const SURVEY: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params: F1_PARAMETERS });

function jointOf(survey: IAutoMovieModelProducts.ISkinPreparation): IHumanJawJoint {
  const result: ReturnType<typeof humanJawJoint> = humanJawJoint({ ...survey, bind: survey.bind! }, "human.rig");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

describe("prepared F1 skin parity", (): void => {
  let surface: ReturnType<typeof prepareHumanMasterPackedSurface>;
  beforeAll((): void => {
    surface = prepareHumanMasterPackedSurface({ params: F1_PARAMETERS });
  }, 900_000);

  test("the jaw found from the measures is the jaw of the prepared skin", (): void => {
    const joint: IHumanJawJoint = jointOf(SURVEY);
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
    const { pivot, axes: { flexion, abduction, twist }, range }: IHumanJawJoint = jointOf(SURVEY);
    const { neck: [forward, up, right], axis, crown }: IAutoMovieHumanToothPlacement = surface.options.mouth.teeth
      .find(({ name }) => name === "lower.left.centralIncisor")!;
    const edge: IAutoMovieVector3 = V.scale({
      x: -(right + axis[2] * crown.height), y: up + axis[1] * crown.height, z: forward + axis[0] * crown.height,
    }, 0.001);
    // The joint stands behind and above the teeth, near the ears.
    assert.ok(edge.z - pivot.z > 0.05 && pivot.y > edge.y, JSON.stringify({ pivot, edge }));
    const half: number = range.flexion.max * Math.PI / 360;
    const opened: IAutoMovieVector3 = V.add(pivot, Q.rotateVector(
      { ...V.scale(flexion, Math.sin(half)), w: Math.cos(half) }, V.subtract(edge, pivot),
    ));
    assert.ok(opened.y < edge.y - 0.03 && opened.z < edge.z, JSON.stringify({ edge, opened }));
    // The three axes stand square to each other.
    assert.ok(V.distance(V.cross(abduction, flexion), twist) < 1e-12);
  });
});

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

test("matches the skin face path on a short neck with nonzero occlusal cant and missing central incisors", (): void => {
  const baseParams = HUMAN_TEST_PEOPLE.child.params;
  for (const dentition of [
    { occlusalCant: 5 },
    {
      occlusalCant: 5,
      teeth: {
        "lower.left.centralIncisor": { missing: true, wear: 0.2 },
        "lower.right.centralIncisor": { missing: true, wear: 0.8 },
      },
    },
  ] as const) {
    const params = {
      ...baseParams,
      head: {
        ...baseParams.head,
        dentition,
      },
    };
    const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params });
    const fast: IHumanJawJoint = jointOf(survey);
    const jointsRead = readHumanSkinJoints(survey.bind!, "human.rig");
    assert.ok(jointsRead.success);
    const measures = humanBodyAnatomyResolve(params);
    const head = humanHeadAnatomyResolve(params, measures);
    const laid = layHumanFace(jointsRead.value, measures, head, []);
    const face = registerHumanSkinFace(
      laid,
      jointsRead.value,
      humanBodyAnatomySexOf(params),
      survey.construction.accuracy,
      head.face.mouth.dentition,
      [],
    );
    const station = survey.bind!.flatMap(({ stations }) => stations).find(({ joints }) => joints.includes("jaw"))!;
    const { x, y, z } = station.position;
    const reference: IHumanJawRig = deriveHumanJawRig(face.mouth, head, [z, y, -x]);
    assert.equal(fast.range.flexion.max, reference.flexionLimit);
    for (const axis of ["abduction", "twist"] as const) {
      assert.equal(fast.range[axis].max, Math.max(...reference.channels.map((c) => Math.abs(c[axis]))));
      assert.equal(fast.range[axis].min, 0 - fast.range[axis].max);
    }
  }
});
