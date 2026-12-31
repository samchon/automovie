import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeTap } from "./AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";

test("widens only the bathtub sides as the well narrows", () => {
  for (const wellWidth of [0.6, 0.48]) {
    const size = { length: 1.8, width: 0.9, rim: 0.52, wellDepth: 0.36, wellLength: 1.4, wellWidth, mass: 82 };
    const bath = prepareArchetype(AutoMovieArchetypeBathtub.create({
      ...size, id: "tub", source: "specimen", colors: { body: "#216793" }, waterDepth: 0.31,
    }, 3));
    assert.equal(bath.model.id, "tub");
    assert.ok(bath.model.materials.some(({ baseColor }) => baseColor.hex === "#216793"));
    assertNear(Object.values(bath.model.masses).reduce((a, b) => a + b, 0), 82, "empty mass");
    const side = (0.9 - wellWidth) / 2;
    assertNear(bath.affordance("top").depth!, side, "rim depth");
    assertNear(bath.affordance("bottom").width!, 1.4, "inside length");
    assertNear(bath.affordance("bottom").depth!, wellWidth, "inside width");
    assertNear(archetypeExtent(bath.reader, "z", ["back"]).size, side, "back thickness");
    assertNear(archetypeExtent(bath.reader, "z", ["apron"]).size, side, "apron thickness");
    readPart(AutoMovieArchetypeBathtub.part(size), (part) => {
      part.spans([-0.9, 0, 0], [0.9, 0.52, 0.9]);
      for (const [name, expected] of [
        ["top", [0, 0.52, 0.9 - side / 2]], ["edge", [0, 0.52, 0.9]],
        ["bottom", [0, 0.16, 0.45]], ["seat", [0, 0.16, 0.45]], ["backrest", [-0.7, 0.34, 0.45]],
      ] as const) {
        const at = bath.site(name);
        assertTriple([at.x, at.y, at.z], expected, name);
        assertTriple(part.port(name).at, expected, name);
      }
    });
  }
});

test("turns each measured beer handle over its own fixed outlet", () => {
  const size = {
    height: 0.55, columnDiameter: 0.065, baseDiameter: 0.14, spacing: 0.18, headDiameter: 0.1,
    headWidth: 0.36, faucetOut: 0.08, faucetDrop: 0.06, faucetLength: 0.1, studRise: 0.13,
    pull: 32, mass: 8, plate: 0.014, bodyWidth: 0.026, studWidth: 0.012,
  };
  const colors = { tower: "#744844", faucets: "#524845" };
  const tower = prepareArchetype(AutoMovieArchetypeBeerTap.create({ ...size, source: "specimen", id: "tower", colors }, 4));
  assert.equal(tower.model.id, "tower");
  for (const color of Object.values(colors))
    assert.ok(tower.model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(Object.values(tower.model.masses).reduce((a, b) => a + b, 0), 8, "mass");
  for (const [id, axis, span] of [
    ["base", "x", 0.14], ["base", "y", 0.014], ["column", "x", 0.065],
    ["head", "x", 0.36], ["head", "y", 0.1], ["left-body", "z", 0.1],
    ["right-body", "x", 0.026], ["left-stud", "x", 0.012],
  ] as const)
    assertNear(archetypeExtent(tower.reader, axis, [id]).size, span, id);
  readPart(AutoMovieArchetypeBeerTap.part(size), (part) => {
    for (const [side, sign, other] of [["left", 1, "right"], ["right", -1, "left"]] as const) {
      const pull = `${side}Pull` as const;
      const mouth = `${side}Mouth` as const;
      const handle = `${side}Tap` as const;
      assertNear(tower.affordance(pull).travel!, 32, "lever stop");
      assertNear(archetypeExtent(tower.reader, "z", [`${side}-body`]).low,
        archetypeExtent(tower.reader, "z", ["head"]).high, "shank on the front face");
      for (const angle of [0, 16, 32]) {
        const state = { [pull]: [angle] };
        const radians = angle * Math.PI / 180;
        const expected = [sign * 0.09, 0.5 + 0.07 * Math.cos(radians), 0.13 + 0.07 * Math.sin(radians)] as const;
        const at = tower.site(handle, state);
        assertTriple([at.x, at.y, at.z], expected, handle);
        assertTriple(part.port(handle, { [pull]: angle }).at, expected, handle);
        const outlet = tower.site(mouth, state);
        assertTriple([outlet.x, outlet.y, outlet.z], [sign * 0.09, 0.44, 0.13], mouth);
        const fixed = part.port(mouth, { [pull]: angle });
        assertTriple(fixed.at, [sign * 0.09, 0.44, 0.13], mouth);
        assertTriple(fixed.out, [0, -1, 0], "downward outlet");
        assert.deepEqual(tower.site(`${other}Tap`, state), tower.site(`${other}Tap`));
      }
    }
  });
});

test("holds the tap mouth still as the lever turns and lifts and the stream opens", () => {
  const size = {
    height: 0.18, diameter: 0.06, outlet: 0.12, reach: 0.16, spoutDiameter: 0.03,
    leverWidth: 0.025, leverHeight: 0.02, leverDepth: 0.12, turn: 100, lift: 30, mass: 2,
  };
  const colors = { body: "#238940", lever: "#614772" };
  const tap = prepareArchetype(AutoMovieArchetypeTap.create({ ...size, source: "specimen", id: "faucet", colors }, 7));
  assert.equal(tap.model.id, "faucet");
  for (const color of Object.values(colors))
    assert.ok(tap.model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(archetypeExtent(tap.reader, "x", ["body"]).size, 0.06, "body");
  assertNear(archetypeExtent(tap.reader, "x", ["spout"]).size, 0.03, "spout");
  assertNear(archetypeExtent(tap.reader, "z", ["spout"]).high, 0.175, "front lip");
  assertNear(archetypeExtent(tap.reader, "x", ["lever"]).size, 0.025, "lever width");
  assertNear(tap.affordance("lever").travel!, 100, "turn");
  assertNear(tap.affordance("lift").travel!, 30, "lift");
  readPart(AutoMovieArchetypeTap.part({ ...size, stream: { flow: 0.0001, speed: 1, falls: 0.2 } }), (part) => {
    for (const [lever, lift, pouring] of [[0, 0, 0], [50, 15, 0.5], [100, 30, 1]] as const) {
      const state = { lever: [lever], lift: [lift] };
      const at = tap.site("mouth", state);
      assertTriple([at.x, at.y, at.z], [0, 0.12, 0.16], "fixed spout");
      const mouth = part.port("mouth", { lever, lift, pouring });
      assertTriple(mouth.at, [0, 0.12, 0.16], "stream origin");
      assertTriple(mouth.out, [0, -1, 0], "stream direction");
      const angle = lift * Math.PI / 180;
      const turn = lever * Math.PI / 180;
      const radial = 0.09 * Math.cos(angle) - 0.02 * Math.sin(angle) - 0.03;
      assertTriple(part.port("leverGrip", { lever, lift, pouring }).at, [
        radial * Math.sin(turn), 0.18 + 0.02 * Math.cos(angle) + 0.09 * Math.sin(angle), radial * Math.cos(turn),
      ], "raised grip");
      assertNear(archetypeExtent(tap.reader, "y", ["lever"], state).high,
        0.18 + 0.02 * Math.cos(angle) + 0.12 * Math.sin(angle), "free end");
    }
  });
});

test("swings the toilet seat about its rear edge while the flush lever turns on the tank", () => {
  const size = {
    ...AutoMovieArchetypeToilet.REFERENCE, width: 0.4, length: 0.8, seatDepth: 0.45, seat: 0.48, wallGap: 0.04,
    tankWidth: 0.5, tankDepth: 0.19, tankTop: 0.88, open: 82, mass: 44,
    flush: { aside: 0.06, below: 0.09, stand: 0.04, length: 0.1, thick: 0.012, turn: 36 },
  };
  const colors = { body: "#345216", ring: "#736925", lid: "#737730", flush: "#617934" };
  const toilet = prepareArchetype(AutoMovieArchetypeToilet.create({ ...size, id: "suite", source: "specimen", colors }, 3));
  assert.equal(toilet.model.id, "suite");
  for (const color of Object.values(colors))
    assert.ok(toilet.model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(toilet.affordance("flushGrip").aperture!, 0.012, "handle thickness");
  assertNear(toilet.affordance("flushGrip").length!, 0.1, "handle length");
  assertNear(toilet.affordance("flush").travel!, 36, "handle stop");
  assertNear(toilet.affordance("lid").travel!, 82, "lid stop");
  assertNear(toilet.affordance("ring").travel!, 82, "seat stop");
  readPart(AutoMovieArchetypeToilet.part(size), (part) => {
    for (const [ring, flush] of [[0, 0], [41, 18], [82, 36]] as const) {
      const state = { flush: [flush], ring: [ring], lid: [0] };
      const seat = toilet.site("seat", state);
      const theta = ring * Math.PI / 180;
      const expected = [0, 0.48 + 0.45 * Math.sin(theta), 0.35 + 0.45 * Math.cos(theta)] as const;
      assertTriple([seat.x, seat.y, seat.z], expected, "seat");
      assertTriple(part.port("seat", { ring, lid: ring, flush }).at, expected, "part seat");
      const grip = toilet.site("flushGrip", state);
      const angle = flush * Math.PI / 180;
      const lever = [-0.19 + 0.05 * Math.cos(angle), 0.79 - 0.05 * Math.sin(angle), 0.27] as const;
      assertTriple([grip.x, grip.y, grip.z], lever, "handle");
      assertTriple(part.port("flushGrip", { flush }).at, lever, "part handle");
    }
  });
});
