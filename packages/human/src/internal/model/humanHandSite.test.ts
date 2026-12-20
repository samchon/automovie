import assert from "node:assert/strict";

import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { handSiteInput, handSiteMesh, humanHandSite } from "./humanHandSite";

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
  const input = handSiteInput("palmRight", observations);
  assert.deepEqual(handSiteInput("gripRight", [...observations, {
    ...observations[0]!, joint: "leftHand",
  }]), input);
  const mesh = handSiteMesh(input);
  assert.ok(mesh.success);
  const palm = humanHandSite("palmRight", mesh);
  const grip = humanHandSite("gripRight", mesh);
  const back = humanHandSite("handBackRight", mesh);
  assert.ok(palm.success && grip.success && back.success);
  assert.equal(palm.value.bone, "rightHand");
  assert.ok(Math.abs(palm.value.point.x + 0.05) < 1e-12);
  assert.ok(Math.abs(grip.value.point.x + 0.1) < 1e-12);
  assert.ok(grip.value.point.y < -0.025);
  assert.ok(palm.value.point.y < 0 && back.value.point.y > 0);
  for (const frame of [palm.value, back.value, grip.value]) {
    assert.ok(Math.abs(V.length(frame.forward) - 1) < 1e-12);
    assert.ok(Math.abs(V.dot(frame.forward, frame.normal)) < 1e-12);
  }
  assert.ok(!handSiteMesh(handSiteInput("palmLeft", observations)).success);
  assert.ok(!handSiteMesh(handSiteInput("palmRight", observations.slice(0, -1))).success);
  assert.ok(!handSiteMesh(handSiteInput("palmRight", [...observations, observations[0]!])).success);
});

test("independent hands retain their own reach and calipers across survey frames", () => {
  const left: Observation[] = (["leftHand", "leftIndexProximal", "leftMiddleProximal",
    "leftRingProximal", "leftLittleProximal"] as const).map((joint, i) => ({
    joint, source: "synthetic", posture: "T", frame: "left-up-forward-m",
    center: { x: i ? 0.72 : 0.6, y: 1.2, z: i ? 0.15 - 0.02 * i : 0.1 },
    radius: i ? 0.009 : 0.024, ...(i ? {} : { wristRadius: 0.026 }),
  }));
  const paired = [...hand(), ...left];
  const a = humanHandSite("palmLeft", handSiteMesh(handSiteInput("palmLeft", paired)));
  const b = humanHandSite("palmRight", handSiteMesh(handSiteInput("palmRight", paired)));
  assert.ok(a.success && b.success);
  assert.ok(Math.abs(a.value.point.x - 0.06) < 1e-12);
  assert.ok(Math.abs(b.value.point.x + 0.05) < 1e-12);
  assert.ok(a.value.point.y < b.value.point.y);
  const unknown = { ...left[0]!, frame: "forward-up-right-mm" as Observation["frame"] };
  assert.ok(!handSiteMesh(handSiteInput("palmLeft", [unknown, ...left.slice(1)])).success);
});

test("pad and tip require the selected distal measurement only", () => {
  const distal: Observation = {
    posture: "T", frame: "left-up-forward-m", source: "synthetic",
    joint: "leftIndexDistal", radius: 0.008,
    center: { x: 0.7, y: 1.3, z: 0.15 },
  };
  assert.ok(!handSiteMesh(handSiteInput("indexPadLeft", [distal])).success);
  const mesh = handSiteMesh(handSiteInput("indexPadLeft", [
    { ...distal, toward: { x: 0.73, y: 1.3, z: 0.15 } },
  ]));
  const pad = humanHandSite("indexPadLeft", mesh);
  const tip = humanHandSite("indexTipLeft", mesh);
  assert.ok(pad.success && tip.success);
  assert.equal(pad.value.bone, distal.joint);
  assert.ok(Math.abs(pad.value.point.x - 0.015) < 1e-12);
  assert.ok(pad.value.point.y < 0);
  assert.ok(tip.value.point.x > pad.value.point.x);
  assert.equal(tip.value.normal.x, 1);
});
