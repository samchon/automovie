import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { humanF1JointsAxisFloor } from "../../kinematics/f1-joints/humanF1JointsAxisFloor";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";

test("the registered vermilion rounds each crest while preserving the seal and chin", () => {
  const centre = humanF1PlacementPoint("stomion")[1] - humanF1JointsAxisFloor[1];
  const measure = (sculpted: boolean) => {
    const wall = AutoMovieHumanConicLoft.source({
      ...HUMAN_F1_TRUNK,
      reliefs: HUMAN_F1_TRUNK.reliefs!.filter((r) => sculpted || r.name !== "trunk.vermilion"),
    });
    const surface = AutoMovieGeometryViewLoft.create(wall).surface!;
    return (height: number, phase: number): number => {
      const sample = surface.jet(centre + height, phase);
      assert.ok(sample.success);
      return sample.value.p[0];
    };
  };
  const face = measure(true);
  const base = measure(false);
  for (const phase of [0, 0.04, 0.08, 0.12, 0.16, 0.2]) {
    for (const h of [-18, 0, 18]) assert.equal(face(h, phase), base(h, phase));
    for (const h of [-8, 7])
      assert.ok(Math.abs(face(h, phase) - face(h, -phase)) < 1e-8);
  }
  for (const [from, to] of [[-9, -7], [6, 8]] as const) {
    const crest = face((from + to) / 2, 0);
    assert.ok(crest > face(from - 1, 0) && crest > face(to + 1, 0));
  }
  assert.ok(face(7, 0) > face(-8, 0));
  for (const phase of [0, 0.04, 0.08])
    for (let h = 9; h <= 14; ++h)
      assert.ok(face(h, phase) < face(h - 1, phase));
});
