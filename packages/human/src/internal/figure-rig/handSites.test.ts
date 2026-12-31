import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigSurfacePatch, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanoidSurfaceExtents } from "../humanoid-surfaces/humanoidSurfaceExtents";
import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import type { IHumanFigure } from "./IHumanFigure";
import { handSites } from "./handSites";

/** Signed area in the bearing plane, square metres. */
function area(points: IAutoMovieRigSurfacePatch["outline"]): number {
  let twice: number = 0;
  points.forEach(({ x, z }, i) => {
    const next = points[(i + 1) % points.length]!;
    twice += x * next.z - z * next.x;
  });
  return twice / 2;
}

test("a measured palm bears on its own patch, and the unmeasured hand on its resting face", (): void => {
  // A rectangular hand 80 by 100 mm, 30 mm thick. The middle finger points along Z.
  const points: IAutoMovieVector3[] = [-0.04, 0.04].flatMap((x) =>
    [-0.015, 0.015].flatMap((y) => [0, 0.1].map((z) => ({ x, y, z }))));
  const origin = { x: 0, y: 0, z: 0 };
  const hull = AutoMovieGeometryPhysicalHullFaces.build(points, false);
  const shape = AutoMovieGeometryPhysicalHull.createShapeFactory().shape("hand", "skin", origin, points, hull);
  const joints: IHumanFigure["joints"] = FIGURE_DIGITS.map((digit, i): IHumanFigure["joints"][number] => ({
    bone: `right${digit}Distal`, carrier: `right${digit}Distal`, parent: null,
    position: [0.01 * i, 0, 0.15], tip: [0.01 * i, 0, 0.17],
  }));
  const solids: IHumanFigure["solids"] = [
    { carrier: { bone: "rightHand", origin, parent: null }, shapes: [shape] },
    { carrier: { bone: "rightMiddleProximal", origin: { ...origin, z: 0.1 }, parent: "rightHand" }, shapes: [] },
    ...joints.map(({ bone, position: [x, y, z] }) => ({
      carrier: { bone, origin: { x, y, z }, parent: "rightHand" }, shapes: [],
    })),
  ];
  const palm = (palms: IHumanFigure["palms"]) => {
    const sites = handSites({ solids, joints, palms }, "right");
    const site = sites.find(({ id }) => id === "rightPalm");
    assert.ok(site?.surface.type === "patch" && site.on.type === "link");
    assert.equal(site.on.id, "rightHand");
    assert.equal(sites.filter(({ surface }) => surface.type === "point").length, 5);
    return { outline: site.surface.outline, frame: site.on.frame };
  };
  for (const count of [16, 32]) {
    const expected = handSites({ solids, joints, palms: null }, "right");
    let parts = 0;
    let bones = 0;
    const items = solids.slice();
    const links = joints.slice();
    solids.forEach((item, i) => Object.defineProperty(items, i, { get() { ++parts; return item; } }));
    joints.forEach((joint, i) => Object.defineProperty(links, i, { get() { ++bones; return joint; } }));
    for (let i = 0; i < count; ++i)
      assert.deepEqual(handSites({ solids: items, joints: links, palms: null }, "right"), expected);
    assert.deepEqual([parts, bones], [count * solids.length, count * joints.length]);
  }
  const missing = { ...joints[0]!, tip: null };
  assert.throws(() => handSites({ solids, joints: [missing, ...joints], palms: null }, "right"),
    /no measured tip of rightThumbDistal/);
  assert.deepEqual(handSites({ solids, joints: [...joints, missing], palms: null }, "right"),
    handSites({ solids, joints, palms: null }, "right"));
  const resting = palm(null);
  assert.equal(resting.outline.length, 4);
  assert.ok(Math.abs(area(resting.outline) - 0.008) < 1e-15);

  const point = { x: 0, y: -0.015, z: 0.05 };
  const normal = { x: 0, y: -1, z: 0 };
  const contact = { bone: "rightHand", point, normal };
  for (const [gap, expected] of [[0.05, 0.015], [0.024, 0.012]] as const) {
    const { palmRight: radius } = humanoidSurfaceExtents({
      palmRight: contact, beside: { ...contact, point: { ...point, z: point.z + gap } },
    }, () => ({ position: origin, rotation: AutoMovieGeometryQuaternion.identity() }), () => ({ min: points[0]!, max: points[7]! }));
    assert.ok(radius && Math.abs(radius - expected) < 1e-15);
    const { outline, frame } = palm({ palmRight: { ...contact, radius } });
    assert.deepEqual(frame.position, point);
    // Sixteen triangles of half-angle pi/16 about the centre.
    const full: number = 4 * Math.sqrt(2 - Math.SQRT2) * (expected * expected);
    assert.ok(Math.abs(area(outline) - full) < 1e-15);
    const tilt = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(60);
    const projected = outline.map(({ x, z }) =>
      AutoMovieGeometryQuaternion.rotateVector(tilt, AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x, y: 0, z })));
    assert.ok(Math.abs(Math.abs(area(projected)) - full / 2) < 1e-15);
  }
});
