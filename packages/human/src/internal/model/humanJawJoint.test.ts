import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanToothPlacement, IAutoMovieModelProducts, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { prepareHumanMasterPackedSurface } from "../test/skin-rig/prepareHumanMasterPackedSurface";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanJawJoint } from "./humanJawJoint";

useHumanTestSharedStore();
const SURVEY: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params: F1_PARAMETERS });
let surface: ReturnType<typeof prepareHumanMasterPackedSurface>;
beforeAll((): void => {
  surface = prepareHumanMasterPackedSurface({ params: F1_PARAMETERS });
}, 900_000);

function jointOf(survey: IAutoMovieModelProducts.ISkinPreparation): IHumanJawJoint {
  const result: ReturnType<typeof humanJawJoint> = humanJawJoint({ ...survey, bind: survey.bind! }, "human.rig");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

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
