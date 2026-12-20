import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanProp as Prop, IAutoMovieMotionMateSocket } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stageSheath } from "./stageSheath";

test("a sideways carrier withdraws the blade by its length and clearance", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const site = { translation: frame.position, rotation: frame.rotation, scale: { x: 1, y: 1, z: 1 } };
  const carrier: Prop = { frame, subject: "case", points: {}, affordances: [
    { id: "mouth", kind: "socket", extent: null, frame: { ...site,
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } } },
  ] };
  const blade: Prop = { frame, subject: "knife", points: {}, affordances: [
    { id: "tip", kind: "socket", extent: null, frame: { ...site, translation: { x: 0, y: 0.2, z: 0 } } },
    { id: "handle", kind: "handle", extent: null, frame: site },
  ] };
  const seat: IAutoMovieMotionMateSocket = { type: "socket", carrier: "case", blade: "knife",
    mouth: "mouth", tip: "tip", handle: "handle", clearance: 0.01 };
  const staged = stageSheath(carrier, blade, seat)!;
  assert.ok(nclose(staged.carrier.points[staged.sheath.entry]!.point.x, -0.21));
  for (const travel of [1, 0, 0.1]) {
    const result = staged.carrier.articulate!({ [staged.sheath.slider]: travel });
    assert.ok("affordances" in result);
    const guide = result.affordances.find((row) => row.id === staged.sheath.slide)!;
    assert.ok(nclose(guide.frame.translation.x, travel === 1 ? -0.21 : -travel));
  }
  assert.equal(stageSheath(carrier, blade, { ...seat, tip: "handle" }), null);
  assert.equal(stageSheath(carrier, blade, { ...seat, clearance: 0 }), null);
});
