import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanToothPlacement, IAutoMovieModelProducts, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { placeHumanJaw } from "../skin-rig/placeHumanJaw";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanJawJoint } from "./humanJawJoint";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

const SURVEY: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey({ params: F1_PARAMETERS });

function jointOf(survey: IAutoMovieModelProducts.ISkinPreparation): IHumanJawJoint {
  const result: ReturnType<typeof humanJawJoint> = humanJawJoint({ ...survey, bind: survey.bind! }, "human.rig");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
}

test("the jaw found from the measures is the jaw of the prepared skin", (): void => {
  const joint: IHumanJawJoint = jointOf(SURVEY);
  const surface: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(SURVEY);
  assert.ok(surface.success, surface.success ? "" : JSON.stringify(surface.errors));
  const { frames, options } = surface.value;
  const station = SURVEY.bind!.flatMap(({ stations }) => stations).find(({ joints }) => joints.includes("jaw"))!;
  const { x, y, z } = station.position;
  const jaw: IHumanJawRig = placeHumanJaw(
    options.mouth, frames.get("eye")!.origin, options.leftFrames!.get("eye")!.origin, undefined, [z, y, -x], [],
  );
  assert.deepEqual(joint.pivot, { x, y, z });
  assert.equal(joint.range.flexion.max, jaw.flexionLimit);
  for (const axis of ["abduction", "twist"] as const) {
    assert.equal(joint.range[axis].max, Math.max(...jaw.channels.map((channel) => Math.abs(channel[axis]))));
    assert.equal(joint.range[axis].min, -joint.range[axis].max);
    assert.ok(joint.range[axis].max > 0);
  }
});

test("a positive flexion takes the lower incisors down and back about the joint", (): void => {
  const { pivot, axes: { flexion, abduction, twist }, range }: IHumanJawJoint = jointOf(SURVEY);
  const surface: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(SURVEY);
  assert.ok(surface.success);
  const { neck: [forward, up, right], axis, crown }: IAutoMovieHumanToothPlacement = surface.value.options.mouth.teeth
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
