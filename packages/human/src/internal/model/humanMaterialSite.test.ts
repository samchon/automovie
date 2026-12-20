import assert from "node:assert/strict";

import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { humanMaterialSite } from "./humanMaterialSite";
import { materialSiteInput } from "./materialSiteInput";
import { materialSiteMesh } from "./materialSiteMesh";

type Observation = IAutoMovieHumanInput.IObservation;

/** A rectangular row of four knuckles on one side only, in millimetres. */
function hand(): Observation[] {
  const wrist: Observation = {
    posture: "T", frame: "forward-up-left-mm", source: "synthetic",
    joint: "rightHand", radius: 18, wristRadius: 20,
    center: { x: 100, y: 1200, z: -600 },
  };
  const roots: Observation[] = (["Index", "Middle", "Ring", "Little"] as const).map(
    (name, i) => ({
      posture: "T", frame: wrist.frame, source: wrist.source,
      joint: `right${name}Proximal`, radius: 9,
      center: { x: 130 - 20 * i, y: 1200, z: -700 },
    }),
  );
  return [wrist, ...roots];
}

test("one hand supplies distinct local palm, back and grip frames without drives", () => {
  const observations = hand();
  const input = materialSiteInput("palmRight", observations);
  assert.deepEqual(materialSiteInput("gripRight", [...observations, {
    ...observations[0]!, joint: "leftHand",
  }]), input);
  const mesh = materialSiteMesh(input);
  assert.ok(mesh.success);
  const palm = humanMaterialSite("palmRight", mesh);
  const grip = humanMaterialSite("gripRight", mesh);
  const back = humanMaterialSite("handBackRight", mesh);
  assert.ok(palm.success && grip.success && back.success);
  assert.equal(palm.value.bone, "rightHand");
  assert.ok(Math.abs(palm.value.point.x + 0.05) < 1e-12);
  assert.ok(Math.abs(grip.value.point.x + 0.1) < 1e-12);
  assert.ok(grip.value.point.y < -0.025);
  assert.ok(palm.value.point.y < 0 && back.value.point.y > 0);
  assert.ok(palm.value.normal.y < 0 && palm.value.forward.x < 0);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [
    { ...observations[0]!, wristRadius: 0 }, ...observations.slice(1),
  ])).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [
    { ...observations[0]!, source: " " }, ...observations.slice(1),
  ])).success);
  for (const frame of [palm.value, back.value, grip.value]) {
    assert.ok(Math.abs(V.length(frame.forward) - 1) < 1e-12);
    assert.ok(Math.abs(V.dot(frame.forward, frame.normal)) < 1e-12);
  }
  assert.ok(!materialSiteMesh(materialSiteInput("palmLeft", observations)).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", observations.slice(0, -1))).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [...observations, observations[0]!])).success);
});

test("independent hands retain their own reach and calipers across survey frames", () => {
  const left: Observation[] = (["leftHand", "leftIndexProximal", "leftMiddleProximal",
    "leftRingProximal", "leftLittleProximal"] as const).map((joint, i) => ({
    joint, source: "synthetic", posture: "T", frame: "left-up-forward-m",
    center: { x: i ? 0.72 : 0.6, y: 1.2, z: i ? 0.15 - 0.02 * i : 0.1 },
    radius: i ? 0.009 : 0.024, ...(i ? {} : { wristRadius: 0.026 }),
  }));
  const paired = [...hand(), ...left];
  const a = humanMaterialSite("palmLeft", materialSiteMesh(materialSiteInput("palmLeft", paired)));
  const b = humanMaterialSite("palmRight", materialSiteMesh(materialSiteInput("palmRight", paired)));
  assert.ok(a.success && b.success);
  assert.ok(Math.abs(a.value.point.x - 0.06) < 1e-12);
  assert.ok(Math.abs(b.value.point.x + 0.05) < 1e-12);
  assert.ok(a.value.point.y < b.value.point.y);
  const unknown = { ...left[0]!, frame: "forward-up-right-mm" as Observation["frame"] };
  assert.ok(!materialSiteMesh(materialSiteInput("palmLeft", [unknown, ...left.slice(1)])).success);
});

test("pad and tip require the selected distal measurement only", () => {
  const distal: Observation = {
    posture: "T", frame: "left-up-forward-m", source: "synthetic",
    joint: "leftIndexDistal", radius: 0.008,
    center: { x: 0.7, y: 1.3, z: 0.15 },
  };
  assert.ok(!materialSiteMesh(materialSiteInput("indexPadLeft", [distal])).success);
  const mesh = materialSiteMesh(materialSiteInput("indexPadLeft", [
    { ...distal, toward: { x: 0.73, y: 1.3, z: 0.15 } },
  ]));
  const pad = humanMaterialSite("indexPadLeft", mesh);
  const tip = humanMaterialSite("indexTipLeft", mesh);
  assert.ok(pad.success && tip.success);
  assert.equal(pad.value.bone, distal.joint);
  assert.ok(Math.abs(pad.value.point.x - 0.015) < 1e-12);
  assert.ok(pad.value.point.y < 0);
  assert.ok(tip.value.point.x > pad.value.point.x);
  assert.equal(tip.value.normal.x, 1);
});

test("sternum uses the anterior chest exit in the carrier frame with mixed survey units", () => {
  const base = { posture: "T", frame: "left-up-forward-m", source: "synthetic" } as const;
  const chest: Observation = {
    ...base, joint: "chest", frame: "forward-up-left-mm",
    center: { x: 0, y: 1210, z: 0 }, radius: 120,
    section: { breadth: 300, depth: 200, height: 1230 },
  };
  const rest: Observation[] = [
    { ...base, joint: "neck", center: { x: 0, y: 1.42, z: -0.06 }, radius: 0.05 },
    { ...base, joint: "head", center: { x: 0, y: 1.52, z: 0 }, radius: 0.087 },
    { ...base, joint: "leftUpperArm", center: { x: 0.19, y: 1.37, z: 0 }, radius: 0.05 },
    { ...base, joint: "rightUpperArm", center: { x: -0.19, y: 1.37, z: 0 }, radius: 0.05 },
  ];
  const read = (rows: Observation[]) =>
    humanMaterialSite("sternum", materialSiteMesh(materialSiteInput("sternum", rows)));
  const result = read([...rest, chest]);
  assert.ok(result.success);
  const { bone, point, normal, forward } = result.value;
  assert.equal(bone, "chest");
  // Midway to the neck at y=1.315. The anterior edge joins depths 0.10
  // and 0.06 (0.12 squared / 0.24) at heights 1.23 and 1.37.
  assert.ok(Math.abs(point.y - 0.105) < 1e-12);
  assert.ok(Math.abs(point.z - (0.10 - 0.04 * 0.085 / 0.14)) < 1e-12);
  assert.ok(normal.z > 0 && forward.y > 0);
  assert.ok(Math.abs(V.dot(normal, forward)) < 1e-12);
  assert.ok(!read([chest, ...rest.slice(1)]).success);
  assert.ok(!read([chest, ...rest, chest]).success);
  assert.ok(!read([{ ...chest, posture: "bind" }, ...rest]).success);
  const { section, ...bare } = chest;
  assert.ok(section && !read([bare, ...rest]).success);
});
