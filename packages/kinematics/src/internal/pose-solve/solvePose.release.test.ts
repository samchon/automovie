import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { bendSeatedLeg } from "../test/trial/bendSeatedLeg";
import { createPersonRig } from "../test/trial/createPersonRig";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { readWalkFigures } from "../test/trial/readWalkFigures";
import { spanOf } from "../test/trial/spanOf";
import { sweepTree } from "../tree-sweep/sweepTree";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";

type Point = Pick<IAutoMovieVector3, "x" | "z">;

/** Distance to the union of all triangles with corners on the three soles. */
function overhang(p: Point, points: readonly Point[]): number {
  let least = Infinity;
  const side = (a: Point, b: Point, c: Point): number =>
    (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  for (const a of points) for (const b of points) {
    const x = b.x - a.x;
    const z = b.z - a.z;
    if (x === 0 && z === 0) continue;
    const share = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z)));
    least = Math.min(least, AutoMovieGeometryMath.hypot(p.x - a.x - share * x, p.z - a.z - share * z));
    if (side(a, b, p) >= 0 && points.some((c) =>
      side(a, b, c) > 0 && side(b, c, p) >= 0 && side(c, a, p) >= 0)) return 0;
  }
  return least;
}

test("the side of the support triangle can be nearer than either end", (): void => {
  const points = [{ x: -0.125, z: 0 }, { x: -0.125, z: 0.375 }, { x: 0.175, z: 0.375 }];
  const expected = (0.375 * 0.275 - 0.3 * 0.01) / AutoMovieGeometryMath.hypot(0.375, 0.3);
  assert.ok(Math.abs(overhang({ x: 0.15, z: 0.01 }, points) - expected) < 1e-12);
  assert.equal(overhang({ x: 0, z: 0.25 }, points), 0);
  assert.ok(Math.abs(overhang({ x: 0.205, z: 0.415 }, points) - 0.05) < 1e-12);
});

for (const [h, mass] of [[1.75, 70], [1.55, 52]] as const) for (const lift of [25, 60])
  test(`three contacts at toe release leave the ${h} m body with the heel lifted ${lift} degrees`, (): void => {
    const rig = createPersonRig(h, mass);
    const { period, speed } = readWalkFigures(h);
    const stride = period * speed;
    const root = { x: 0, y: 0.48 * h, z: 0.12 * stride };
    const foot = 0.152 * h;
    const x = 0.0955 * h;
    const z = 0.31 * stride - 0.25 * foot;
    const contacts = [
      ["leftHeel", { x, y: 0, z }],
      ["leftToes", { x, y: 0, z: z + 0.73 * foot }],
      ["rightToes", { x: -x, y: 0, z: z + 0.73 * foot - 0.5 * stride }],
    ] as const;
    const front = bendSeatedLeg(h, root.y - 0.039 * h, z + 0.25 * foot - root.z);
    const cos = AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(lift));
    const sin = AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(lift));
    const back = bendSeatedLeg(h,
      root.y - 0.012 * h - 0.027 * h * cos - 0.48 * foot * sin,
      contacts[2][1].z - root.z + 0.027 * h * sin - 0.48 * foot * cos);
    const values = [
      { of: "leftHip", axis: "x", value: front.hip },
      { of: "leftKnee", axis: "bend", value: front.knee },
      { of: "leftAnkle", axis: "lift", value: front.ankle },
      { of: "rightHip", axis: "x", value: back.hip },
      { of: "rightKnee", axis: "bend", value: back.knee },
      { of: "rightAnkle", axis: "lift", value: back.ankle - lift },
      { of: "rightBall", axis: "lift", value: lift },
    ];
    for (const fixed of [true, false]) {
      const stated = stateBodies({
        bodies: [{ rig, fixed, values, place: { ...TRIAL_ORIGIN, position: root } }],
        statements: fixed ? [] : contacts.map(([id, mark]) =>
          meetAt(id, spanOf(atMoment("start")), offsetFrom(TRIAL_WORLD, mark), onBody("person", id),
            id === "leftHeel" ? { hold: { turnX: { type: "open" }, turnY: { type: "bounded", least: -15, most: 15 } } } : {})),
      });
      const props = askPose(stated);
      const problem = stateProblem(props);
      assert.equal(problem.statements.length, fixed ? 0 : 3);
      const solved = fixed ? null : acceptStaged(solvePose(props));
      if (solved) {
        assert.ok(solved.answers.every(({ outcome }) => outcome.type === "met"));
        assert.equal(solved.rounds, 0);
      }
      const pose = solved?.pose ?? stated.pose;
      const body = pose.bodies[0]!;
      assert.ok(AutoMovieGeometryVector3.distance(body.root.position, root) < 1e-8);
      const resolved = stated.staging.bodies[0]!.rig;
      for (const { of, axis, value } of values) {
        const i = resolved.coordinates.findIndex((one) => one.of === of && one.axis === axis);
        assert.ok(Math.abs(body.values[i]! - value) < 1e-8, `${of}.${axis} at ${body.values[i]}`);
      }
      // The mass needs every link, even when no statement asks for a frame.
      const { frames } = acceptStaged(sweepTree({ rig: resolved, pose: body, want: {} }));
      const point = (id: string) => AutoMovieGeometryRigidTransform.preparePoint(frameOfLink(frames, resolved.links.findIndex((link) => link.id === id)));
      const support: Point[] = [];
      for (const [id, mark] of contacts) {
        const site = rig.sites!.find((one) => one.id === id)!;
        assert.equal(site.on.type, "link");
        const place = point(site.on.id)(site.on.frame.position);
        assert.ok(AutoMovieGeometryVector3.distance(place, mark) < 1e-8, `${id} at ${JSON.stringify(place)}`);
        for (const sign of [-1, 1]) {
          const edge = place.x + sign * 0.0275 * h;
          support.push({ x: edge, z: place.z });
          if (id !== "leftHeel") support.push({ x: edge, z: place.z + 0.27 * foot });
        }
      }
      let total = 0;
      let across = 0;
      let ahead = 0;
      for (const link of rig.links) {
        const centre = point(link.id)(link.mass!.centre);
        total += link.mass!.mass;
        across += centre.x * link.mass!.mass;
        ahead += centre.z * link.mass!.mass;
      }
      assert.ok(Math.abs(total - mass) < 1e-8);
      assert.ok(overhang({ x: across / total, z: ahead / total }, support) <= 0.02);
    }
  });
