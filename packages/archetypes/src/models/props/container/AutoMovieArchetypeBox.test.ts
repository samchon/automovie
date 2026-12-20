import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

test("adds its load to the carton's weight up to the 25 kg lifted close to the body, and refuses a negative load", (): void => {
  const empty: number = requireArchetypeFixture(AutoMovieArchetypeBox.create({}, 3)).body.mass;
  near(requireArchetypeFixture(AutoMovieArchetypeBox.create({ load: 25 }, 3)).body.mass, empty + 25, "full");
  assertArchetypeRefused(AutoMovieArchetypeBox.create({ load: 25.5 }, 3), { axis: "load" });
  assertArchetypeRefused(AutoMovieArchetypeBox.create({ load: -1 }, 3), { axis: "load", value: -1 });
});

test("takes a plain carton two-handed at the middle of each side wall, palms facing in", (): void => {
  const box = requireArchetypeFixture(AutoMovieArchetypeBox.create({ width: 0.44, height: 0.4, depth: 0.4 }, 1));
  const x = archetypeExtent(box, "x", ["box"]);
  const y = archetypeExtent(box, "y", ["box"]);
  const z = archetypeExtent(box, "z", ["box"]);
  for (const [id, sign] of SIDES) {
    const side = box.affordance(id);
    near(side.frame.translation.x, sign > 0 ? x.high : x.low, `${id} on its wall`);
    near(side.frame.translation.y, (y.low + y.high) / 2, `${id} halfway up`);
    near(side.frame.translation.z, (z.low + z.high) / 2, `${id} halfway along`);
    const out = AutoMovieGeometryQuaternion.rotateVector(side.frame.rotation, { x: 0, y: 1, z: 0 });
    near(out.x, sign, `${id} faces out of its wall`);
    assert.equal(side.grip, "two-hand");
    near(side.length!, z.size, `${id} spans the wall`);
  }
  assert.equal(box.parts.some((part) => part.id.includes("handle")), false);
});

test("mounts a round side handle on each wall when asked, held at its bar's middle", (): void => {
  const box = requireArchetypeFixture(
    AutoMovieArchetypeBox.create({ width: 0.44, height: 0.4, depth: 0.4, sideHandles: true }, 1),
  );
  const wall = archetypeExtent(box, "x", ["box"]);
  for (const [id, sign] of SIDES) {
    const side = box.affordance(id);
    assert.equal(side.grip, "power");
    const bar = (axis: "x" | "y" | "z") => archetypeExtent(box, axis, [`${id}-handle`]);
    near(side.frame.translation.x, (bar("x").low + bar("x").high) / 2, `${id} at the bar`);
    near(side.frame.translation.y, (bar("y").low + bar("y").high) / 2, `${id} at the bar's height`);
    near(side.aperture!, bar("y").size, `${id} closes round the bar`);
    // The hand passes between the bar and the wall.
    assert.ok(sign > 0 ? bar("x").low > wall.high : bar("x").high < wall.low, `${id} clear of the wall`);
    const ends: number[] = [];
    for (const end of ["-1", "1"]) {
      const mount = archetypeExtent(box, "x", [`${id}-handle-mount-${end}`]);
      near(sign > 0 ? mount.low : mount.high, sign > 0 ? wall.high : wall.low, `${id} mount ${end} on the wall`);
      const along = archetypeExtent(box, "z", [`${id}-handle-mount-${end}`]);
      ends.push((along.low + along.high) / 2);
    }
    near(side.length!, Math.abs(ends[1]! - ends[0]!), `${id} grips the bar between its mounts`);
  }
});

test("stacks on its whole top and shows its front face", (): void => {
  const box = requireArchetypeFixture(AutoMovieArchetypeBox.create({ width: 0.44, height: 0.4, depth: 0.36 }, 1));
  const x = archetypeExtent(box, "x", ["box"]);
  const y = archetypeExtent(box, "y", ["box"]);
  const z = archetypeExtent(box, "z", ["box"]);
  const top = box.affordance("top");
  near(top.frame.translation.y, y.high, "top on the lid");
  assert.ok(top.extent !== null && top.extent !== undefined, "the top has an extent");
  near(Math.min(...top.extent.map((p) => p.x)), x.low - top.frame.translation.x, "top -X");
  near(Math.max(...top.extent.map((p) => p.x)), x.high - top.frame.translation.x, "top +X");
  near(Math.min(...top.extent.map((p) => p.z)), z.low - top.frame.translation.z, "top -Z");
  near(Math.max(...top.extent.map((p) => p.z)), z.high - top.frame.translation.z, "top +Z");
  const front = box.affordance("front");
  near(front.frame.translation.z, z.high, "front on the face");
  near(front.frame.translation.y, (y.low + y.high) / 2, "front halfway up");
  near(front.depth!, y.size, "front as tall as the box");
});
