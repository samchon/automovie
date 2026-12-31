import assert from "node:assert/strict";
import { test } from "vitest";

import { partPort } from "../../../internal/part-templates/partPort";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { playOpening } from "../../../internal/test/archetypes/playOpening";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCellFront } from "./AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";
import { AutoMovieArchetypeElevator } from "./AutoMovieArchetypeElevator";
import { AutoMovieArchetypeGate } from "./AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "./AutoMovieArchetypeHatch";
import { AutoMovieArchetypeMovingWalkway } from "./AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeSaloonDoor } from "./AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor } from "./AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeWall } from "./AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "./AutoMovieArchetypeWindow";

test("keeps each stated lane clear of its cabinet as the tripod turns", () => {
  for (const [lane, passage] of [["457", 0.457], ["508", 0.508], ["559", 0.559]] as const) {
    const params = { kind: "turnstile", lane, mass: 60 } as const;
    const classic = prepareArchetype(AutoMovieArchetypeGate.create(params, 6));
    assertNear(classic.affordance("passage").width!, passage, "published lane width");
    assertNear(archetypeExtent(classic.reader, "x", ["cabinet-right"]).high, -passage / 2, "lane edge");
    const gate = AutoMovieArchetypeGate.part({ ...params, passage });
    const fixture = openPartFixture({ gate });
    try {
      const ref = { target: "part-model", id: "gate" } as const;
      const sites = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "affordances" }));
      const opening = sites.find(({ id }) => id === "passage");
      assert.ok(opening);
      assertNear(opening.width!, passage, "lane width");
      const passageFrame = fixture.port("gate", "passage");
      const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      const cabinet = parts.find(({ id }) => id.includes("cabinet-right"));
      const axis = reader.joints.find(({ id }) => id.endsWith("barrierArm"));
      assert.ok(cabinet && axis);
      for (const angle of [0, 60, 120]) {
        const bounds = archetypeExtent(reader, "x", [cabinet.id], { [axis.id]: [angle] });
        assertNear(bounds.high, passageFrame.at[0] - passage / 2, "cabinet at the lane edge");
      }
      const at = (angle: number) => fixture.port("gate", "armBar", { release: 1, barrierArm: angle }).at;
      const start = at(0);
      const next = at(120);
      assert.ok(start[1] > next[1] && next[2] > start[2]);
      assertTriple(fixture.port("gate", "passage", { release: 1, barrierArm: 120 }).at, passageFrame.at, "lane");
    } finally {
      fixture.close();
    }
  }
});

test("preserves lever resistance and the separate latch and deadbolt strokes on both jambs", () => {
  for (const hinge of ["left", "right"] as const) {
    const leaf = AutoMovieArchetypeDoor.part({
      kind: "hinged", hinge, hardware: "lever", width: 1, height: 2.2, thickness: 0.05,
      backset: 0.08, force: 30, mass: 42,
      deadbolt: {
        rise: 0.15, cylinderDiameter: 0.032, cylinderProjection: 0.012,
        thumbturnLength: 0.045, turn: 90,
      },
    });
    const fixture = openPartFixture({ leaf });
    try {
      const ref = { target: "part-model", id: "leaf" } as const;
      const rig = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "statedRig" }));
      const row = rig?.coordinates?.find(({ coordinate }) => coordinate.of.endsWith("hinge"));
      assert.ok(row?.friction !== undefined);
      const arm = 1 - 0.08 - (4 + 9 / 16) * 0.0254 / 2;
      assertNear(row.friction, 30 * arm, "lever torque");
      const joints = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "joints" }));
      const turn = joints.find(({ id }) => id.endsWith("latch"))?.axes[0]?.range?.[1];
      assert.ok(turn);
      readPart(leaf, (door) => {
        for (const share of [0, 0.5, 1]) {
          assertNear(door.follows("latchBolt", "latch", share * turn), share * 0.0127, "latch throw");
          assertNear(door.follows("deadbolt", "deadboltThumbturn", share * 90), share * 0.025, "deadbolt throw");
        }
        door.rejectsDrive({ latchBolt: 0.01 }, { deadbolt: 0.01 });
        // These catches bind only at the jamb. A latch that holds its last angle
        // would also catch an open door when the lever springs back.
        for (const [by, low, high] of [
          ["latch", 0, 0.8 * turn], ["deadboltThumbturn", 18, 90],
        ] as const) {
          const drive = joints.find(({ id }) => id.endsWith(by));
          assert.ok(drive);
          const tie = rig?.couplings?.find((c) => c.type === "sum" &&
            c.while?.some(({ coordinate }) => coordinate.of === drive.id));
          assert.ok(tie?.type === "sum");
          assert.deepEqual(tie.range, { least: 0, most: 0 });
          assert.equal(tie.terms.length, 1);
          assert.equal(tie.terms[0]!.coordinate.of, row.coordinate.of);
          assert.equal(tie.terms[0]!.factor, 1);
          assert.equal(tie.while?.length, 2);
          assert.deepEqual(
            tie.while.find(({ coordinate }) => coordinate.of === row.coordinate.of)?.range,
            { least: 0, most: 0 },
          );
          assert.deepEqual(
            tie.while.find(({ coordinate }) => coordinate.of === drive.id)?.range,
            { least: low, most: high },
          );
        }
        const opened = door.port("pull", { hinge: 60, latch: turn, deadboltThumbturn: 0 });
        assert.ok(Math.abs(opened.at[2]) > 0.5);
      });
    } finally {
      fixture.close();
    }
  }
});

test("opens the hatch around the outside of the curb and leaves its mouth in place", () => {
  const params = {
    mass: 45, color: "#407050",
    build: { width: 0.8, length: 1.2, curb: 0.25, wall: 0.03, cover: 0.05, swing: 97 },
  };
  const hatch = AutoMovieArchetypeHatch.part(params);
  for (const detail of ["low", "high"] as const) {
    const classic = prepareArchetype(AutoMovieArchetypeHatch.create({ ...params, detail, id: "roof" }, 6));
    assert.equal(classic.model.id, "roof");
    assert.equal(classic.affordance("hinge").travel, 97);
    assertNear(archetypeExtent(classic.reader, "x").size, 1.26, "outside length");
    assertNear(archetypeExtent(classic.reader, "z").size, 0.86, "outside width");
    assertNear(archetypeExtent(classic.reader, "y").high, 0.3, "cover top");
    assertNear(Object.values(classic.model.masses).reduce((sum, kg) => sum + kg, 0), 45, "hatch mass");
    assert.ok(classic.model.materials.some(({ baseColor }) => baseColor.hex === params.color));
    for (const hinge of [0, 30, 60, 90, 97]) {
      const push = classic.site("push", { hinge: [hinge] });
      const angle = hinge * Math.PI / 180;
      assertTriple([push.x, push.y, push.z], [0, 0.25 + 0.43 * Math.sin(angle), 0.43 * (Math.cos(angle) - 1)], detail);
      assert.deepEqual(classic.site("mouth", { hinge: [hinge] }), classic.site("mouth"));
    }
  }
  readPart(hatch, (part) => {
    part.spans([-0.63, 0, -0.43], [0.63, 0.3, 0.43]);
    part.stands("mouth", [0, 0.25, 0.4], [0, 0, -1]);
    part.shifts("push", { hinge: 90 }, [0, 0.43, -0.43]);
    part.shifts("mouth", { hinge: 97 }, [0, 0, 0]);
    part.refuses({ hinge: -1 }, { hinge: 98 });
  });
  const fixture = openPartFixture({ hatch });
  try {
    assert.deepEqual(tallyPartColors(fixture, "hatch"), { "#407050": 5 });
  } finally {
    fixture.close();
  }
});

test("locates the curb, mouth and opening arc on short and wide hatches", () => {
  for (const build of [
    AutoMovieArchetypeHatch.BUILD,
    { width: 0.55, length: 0.7, wall: 0.025, curb: 0.17, cover: 0.036, swing: 65 },
    { width: 1.35, length: 1.6, wall: 0.07, curb: 0.36, cover: 0.08, swing: 110 },
  ]) {
    const { width, length, wall, curb, cover, swing } = build;
    const params = { mass: 65, build };
    const half = length / 2 + wall;
    const radius = width / 2 + wall;
    const model = prepareArchetype(AutoMovieArchetypeHatch.create(params, 8));
    assertNear(archetypeExtent(model.reader, "x").size, 2 * half, "outside length");
    assertNear(archetypeExtent(model.reader, "z").size, 2 * radius, "outside width");
    assertNear(archetypeExtent(model.reader, "y").high, curb + cover, "cover top");
    readPart(AutoMovieArchetypeHatch.part(params), (hatch) => {
      hatch.spans([-half, 0, -radius], [half, curb + cover, radius]);
      for (const hinge of [0, swing / 2, swing]) {
        const angle = hinge * Math.PI / 180;
        const expected = [0, curb + radius * Math.sin(angle), radius * (Math.cos(angle) - 1)] as const;
        const { x, y, z } = model.site("push", { hinge: [hinge] });
        assertTriple([x, y, z], expected, "cover push");
        assertTriple(hatch.port("push", { hinge }).at, expected, "part push");
        assertTriple(hatch.port("mouth", { hinge }).at, [0, curb, width / 2], "clear edge");
      }
      hatch.refuses({ hinge: swing + 0.1 });
    });
  }
});

test("keeps the grip, aperture and glass motion at both drawing details on all three sashes", () => {
  for (const kind of ["casement", "hung", "sliding"] as const) {
    const params = {
      kind, width: 1.2, height: 1.4, mass: 25,
      ...(kind === "casement" ? { swing: 80 } : { travel: 0.45 }),
      colors: { frame: "#915442", glass: "#88aaff", handle: "#333344" },
    };
    const stop = kind === "casement" ? 80 : 0.45;
    assertArchetypeDetail(
      AutoMovieArchetypeWindow.create({ ...params, detail: "low" }, 7),
      AutoMovieArchetypeWindow.create({ ...params, detail: "high" }, 7),
      [{ sash: [stop / 2] }, { sash: [stop] }],
    );
    assertPartDetail(AutoMovieArchetypeWindow.part(params), {
      label: kind, ports: ["grip", "aperture", "sillEdge"], state: { sash: stop },
    });
  }
});

test("puts a seat only on the stated wall form and carries the chosen finish", () => {
  const walls = openPartFixture({
    parapet: AutoMovieArchetypeWall.part({
      form: { name: "parapet", seat: true }, height: 0.55, thickness: 0.4, colors: { wall: "#785244" },
    }),
    partition: AutoMovieArchetypeWall.part({ form: { name: "partition", seat: false }, height: 0.55 }),
  });
  try {
    assertTriple(walls.port("parapet", "seat").at, [0, 0.55, 0.2], "seat");
    assert.ok(!walls.sites("partition").includes("seat"));
    assert.deepEqual(tallyPartColors(walls, "parapet"), { "#785244": 1 });
  } finally {
    walls.close();
  }
});

test("raises only the wall top and the seat with the wall height", () => {
  for (const height of [0.45, 0.65, 0.9]) {
    const params = { form: { name: "parapet", seat: true }, length: 2.4, thickness: 0.4, mass: 520, height };
    const wall = AutoMovieArchetypeWall.part(params);
    const model = prepareArchetype(AutoMovieArchetypeWall.create(params, 4));
    const extent = archetypeExtent(model.reader, "y");
    assertNear(extent.low, 0, "model foot");
    assertNear(extent.high, height, "model coping");
    const fixture = openPartFixture({ wall });
    try {
      const { min, max } = fixture.extent("wall");
      assertNear(min.y, 0, "wall foot");
      assertNear(max.y, height, "top");
      assertNear(max.z - min.z, 0.4, "thickness");
      assertNear(max.x - min.x, 2.4, "length");
      for (const name of ["face", "top", "seat"] as const) {
        const { x, y, z } = model.site(name);
        assertTriple([x, y, z], [0, name === "face" ? height / 2 : height, 0.2], name);
        assertTriple(fixture.port("wall", name).at, [x, y, z], name);
      }
      const seat = fixture.port("wall", "seat");
      assertTriple(seat.at, [0, height, 0.2], "seat");
      assertTriple(seat.out, [0, 1, 0], "up");
    } finally {
      fixture.close();
    }
  }
});

test("places the frame, sash and grip of a casement in the measured opening", () => {
  const params = {
    kind: "casement", width: 1.2, height: 1.4, sillHeight: 0.7, handleHeight: 1.1,
    build: { frame: 0.05, wall: 0.2, depth: 0.06, handle: {
      radius: 0.01, length: 0.14, inset: 0.08, rise: 0.1, stand: 0.04, mount: 0.01,
    } },
    colors: { frame: "#583522", glass: "#759abc", handle: "#726245" },
  } as const;
  const casement = AutoMovieArchetypeWindow.part(params);
  const classic = prepareArchetype(AutoMovieArchetypeWindow.create({
    ...params, id: "study", mass: 40, swing: 90, fractureEnergy: 73,
  }, 6));
  assert.equal(classic.model.id, "study");
  assert.equal(classic.model.contact?.fracture, 73);
  assert.equal(classic.affordance("sash").travel, 90);
  assertNear(classic.affordance("grip").length!, 0.14, "handle length");
  assertNear(classic.affordance("grip").aperture!, 0.02, "handle diameter");
  assertNear(Object.values(classic.model.masses).reduce((sum, kg) => sum + kg, 0), 40, "window mass");
  for (const color of Object.values(params.colors))
    assert.ok(classic.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  const fixture = openPartFixture({ casement });
  try {
    assertTriple(fixture.port("casement", "grip").at, [-0.52, 1.1, 0.07], "grip");
    for (const angle of [30, 60, 90]) {
      const radians = angle * Math.PI / 180;
      const grip = fixture.port("casement", "grip", { sash: angle });
      const handle = classic.site("grip", { sash: [angle] });
      assertTriple(grip.at, [handle.x, handle.y, handle.z], "handle through the same swing");
      assertTriple(grip.at, [
        0.6 - 1.12 * Math.cos(radians) - 0.07 * Math.sin(radians),
        1.1,
        0.07 * Math.cos(radians) - 1.12 * Math.sin(radians),
      ], "grip rotates with the sash");
      assertTriple(fixture.port("casement", "sillEdge", { sash: angle }).at, [0, 0.7, 0.1], "fixed sill");
    }
    assertTriple(fixture.port("casement", "sillEdge").at, [0, 0.7, 0.1], "sill");
    const { min, max } = fixture.extent("casement");
    assertNear(max.x - min.x, 1.3, "frame width");
    assertNear(max.y, 2.15, "frame head");
    const counts = tallyPartColors(fixture, "casement");
    assert.equal(counts["#759abc"], 1);
    assert.equal(counts["#726245"], 3);
    assert.ok(counts["#583522"]! >= 7);
  } finally {
    fixture.close();
  }
});

test("moves the grip and pane together on a hung or sliding sash without moving the fixed pane", () => {
  for (const kind of ["hung", "sliding"] as const) {
    const params = {
      kind, width: 1.2, height: 1.4, travel: 0.45, mass: 18,
      build: { rail: 0.06, pane: 0.005, depth: 0.04, frame: 0.08 },
    };
    const original = prepareArchetype(AutoMovieArchetypeWindow.create(params, 7));
    const track = kind === "hung" ? "y" : "x";
    const direction = kind === "hung" ? 1 : -1;
    const fixed = archetypeExtent(original.reader, track, ["fixed-pane"]);
    const moving = archetypeExtent(original.reader, track, ["pane"]);
    assertNear(archetypeExtent(original.reader, "z", ["pane"]).size, 0.005, "glass thickness");
    assertNear(moving.size, (kind === "hung" ? 0.7 : 0.6) - 0.09, "clear glass");
    readPart(AutoMovieArchetypeWindow.part(params), (window) => {
      for (const sash of [0, 0.225, 0.45]) {
        const state = { sash: [sash] };
        const at = original.site("grip", state);
        const expected = kind === "hung"
          ? [0, 0.04 + sash, 0.06] as const
          : [0.53 - sash, 0.7, 0.06] as const;
        assertTriple([at.x, at.y, at.z], expected, kind);
        assertTriple(window.port("grip", { sash }).at, expected, kind);
        const glass = archetypeExtent(original.reader, track, ["pane"], state);
        assertNear(glass.low - moving.low, direction * sash, "moving pane");
        assert.deepEqual(archetypeExtent(original.reader, track, ["fixed-pane"], state), fixed);
        window.shifts("sillEdge", { sash }, [0, 0, 0]);
      }
      window.refuses({ sash: -0.001 }, { sash: 0.451 });
    });
  }
});

test("follows the same overhead bend as the finished sectional door through its entire travel", () => {
  for (const [panels, radius] of [[4, 0.28], [5, 0.28], [6, 0.28], [5, 0.19], [5, 0.45]] as const) {
    const params = {
      width: 2.8, height: 2.5, thickness: 0.05, mass: 120,
      build: { panels, joint: 0.005, radius, track: 0.06, side: 0.02,
        handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 } },
    };
    const original = prepareArchetype(AutoMovieArchetypeSectionalDoor.create(params, 1));
    readPart(AutoMovieArchetypeSectionalDoor.part(params), (door) => {
      for (const lift of [0, 0.3, 1.15, 1.8, 2.3]) {
        const state = { lift: [lift] };
        for (let i = 0; i < panels; ++i) {
          const name = `panel${i}` as const;
          const { x, y, z } = original.site(name, state);
          assertTriple(door.port(name, { lift }).at, [x, y, z], name + " on the track at " + lift);
        }
        const grip = original.site("grip0", state);
        assertTriple(door.port("grip0", { lift }).at, [grip.x, grip.y, grip.z], "handle follows panel 0");
        door.shifts("passage", { lift }, [0, 0, 0]);
      }
      const top = door.port(`panel${panels - 1}`, { lift: 2.3 });
      assertTriple(top.out, [0, 1, 0], "outside face looks up under the ceiling");
      assertNear(top.at[1], params.height + radius + params.thickness, "outside face at the track crown");
      assert.ok(top.at[2] < -1.5);
    });
  }
});

for (const target of ["model", "part-model"] as const)
  test(`stages the sectional lift through the bend to its stop and back on the ${target} rig`, () => {
    const params = {
      width: 2.8, height: 2.5, thickness: 0.05, mass: 120,
      build: { panels: 5, joint: 0.005, radius: 0.28, track: 0.06, side: 0.02,
        handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 } },
    };
    const fixture = openPartFixture({ door: AutoMovieArchetypeSectionalDoor.part(params) });
    try {
      const { compiler } = fixture;
      const model = AutoMovieArchetypeSectionalDoor.create(params, 6);
      if (target === "model") requireArchetypeFixture(compiler.add(model));
      const stop = params.height - params.build.handle.above - params.build.handle.height / 2;
      const rig = target === "model"
        ? { type: "reference", target, id: model.id } as const
        : { type: "reference", target, id: "door" } as const;
      const rows = [0, stop, 0].map((value) => [{ of: "lift", value }]);
      const { read, met, errors, message } = playOpening(compiler, rig, rows, rig.target);
      assert.deepEqual(errors, [], message);
      assert.ok(met, message);
      assertNear(read("lift", 0), 0, "shut");
      assertNear(read("lift", 1), stop, "open to the handle");
      assertNear(read("lift", 2), 0, "shut again");
      let previous = 0;
      for (const second of [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]) {
        const lift = read("lift", second);
        assert.ok(second <= 1 ? lift > previous : lift < previous, message);
        assert.ok(lift >= -1e-9 && lift <= stop + 1e-9, message);
        previous = lift;
      }
    } finally {
      fixture.close();
    }
  });

test("keeps adjacent sectional panels clear through the overhead turn", () => {
  for (const radius of [0.19, 0.28, 0.45]) {
    const params = {
      width: 2.8, height: 2.5, thickness: 0.05, mass: 120,
      build: { panels: 5, joint: 0.005, radius, track: 0.06, side: 0.02 },
    };
    const model = prepareArchetype(AutoMovieArchetypeSectionalDoor.create(params, 6));
    const fixture = openPartFixture({ door: AutoMovieArchetypeSectionalDoor.part(params) });
    try {
      const ref = { target: "part-model", id: "door" } as const;
      const part = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["gap", "extent"], sites: [] }));
      const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const rig = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "statedRig" }));
      const channel = rig?.channels?.find(({ id }) => id.endsWith("lift"));
      assert.ok(channel);
      const lifts = [0, 0.15, 0.3, 0.5, 0.6, 0.75, 0.9, 1.15, 1.8, 2.3];
      const contacts: string[] = [];
      for (const [kind, reader, solids, control] of [
        ["model", model.reader, model.model.parts, "lift"], ["part", part, parts, channel.id],
      ] as const) {
        const faces = solids.filter(({ id }) => id.includes("panel")).map(({ id }) => id);
        faces.sort((a, b) => archetypeExtent(reader, "y", [a]).low - archetypeExtent(reader, "y", [b]).low);
        assert.equal(faces.length, 5, JSON.stringify(solids.map(({ id }) => id)));
        for (const lift of lifts)
          for (let i = 1; i < faces.length; ++i) {
            const { metres } = requireArchetypeFixture(reader.read({
              type: "gap", state: { [control]: [lift] }, from: [faces[i - 1]!], to: [faces[i]!],
            }));
            if (lift === 0) assertNear(metres, 0.005, "straight joint");
            // On the inner faces each edge stops half a joint short of the shared hinge.
            // The included angle between the two setbacks is at least a right angle.
            if (metres < params.build.joint * Math.SQRT1_2 - 1e-6 || metres > params.build.joint + 1e-6)
              contacts.push(`${kind} panels ${i - 1} and ${i} at ${lift} m, radius ${radius}: ${metres} m`);
          }
      }
      assert.deepEqual(contacts, [], "every joint has clearance");
      for (const lift of lifts) {
        const hinge = (i: number, end: -1 | 1) => {
          const { at, out } = fixture.port("door", `panel${i}`, { lift });
          const offset = end * params.height / (2 * params.build.panels);
          return [
            at[0],
            at[1] - params.thickness * out[1] + offset * out[2],
            at[2] - params.thickness * out[2] - offset * out[1],
          ] as const;
        };
        for (let i = 1; i < params.build.panels; ++i)
          assertTriple(hinge(i - 1, 1), hinge(i, -1), `hinge ${i} at ${lift} m, radius ${radius}`);
      }
    } finally {
      fixture.close();
    }
  }
});

test("folds five sectional panels under the ceiling and stops at the handle", () => {
  const colors = { handle: "#301966", track: "#eae2ef", panel: "#de3296" };
  const part = AutoMovieArchetypeSectionalDoor.part({
    width: 2.8, height: 2.5, thickness: 0.05, mass: 120, colors,
    build: { panels: 5, joint: 0.005, radius: 0.28, track: 0.06, side: 0.02,
      handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 } },
  });
  readPart(part, (door) => {
    assertNear(door.weigh().mass, 120, "door mass");
    door.stands("passage", [0, 0, 0]);
    assert.equal(door.sites().filter((name) => name.startsWith("panel")).length, 5);
    for (let i = 0; i < 5; ++i) {
      door.stands(`panel${i}`, [0, 0.25 + 0.5 * i, 0], [0, 0, 1]);
      const straight = (4 - i) * 0.5;
      door.shifts(`panel${i}`, { lift: straight }, [0, straight, 0]);
      const raised = door.port(`panel${i}`, { lift: 2.3 });
      assert.ok(raised.at[2] < 0);
      assert.ok(raised.at[1] <= 2.5 + 0.28 + 0.05 + 1e-9);
      if (i >= 2) {
        assertNear(raised.at[1], 2.83, "horizontal panel below the ceiling");
        assertTriple(raised.out, [0, 1, 0], "horizontal panel normal");
      }
    }
    door.refuses({ lift: 2.301 }, { lift: -0.001 });
  });
  const fixture = openPartFixture({ door: part });
  try {
    const counts = tallyPartColors(fixture, "door");
    assert.equal(counts[colors.panel], 5);
    assert.equal(counts[colors.handle], 1);
    assert.equal(counts[colors.track], 2);
    const { min, max } = fixture.extent("door");
    assertNear(max.x - min.x, 2.96, "outside of the two tracks");
  } finally {
    fixture.close();
  }
});

test("keeps the hatch push on the same arc at either drawing detail", () => {
  const hatch = AutoMovieArchetypeHatch.part({
    mass: 45, build: { width: 0.8, length: 1.2, curb: 0.25, wall: 0.03, cover: 0.05, swing: 97 },
  });
  for (const use of [hatch, { part: hatch, detail: "high" }] as const) {
    readPart(use, (door) => {
      for (const hinge of [0, 35, 60, 97]) {
        const radians = hinge * Math.PI / 180;
        const face = door.port("push", { hinge });
        assertTriple(face.at, [0, 0.25 + 0.43 * Math.sin(radians), 0.43 * (Math.cos(radians) - 1)], "hinge arc");
        assertTriple(face.out, [0, -Math.cos(radians), Math.sin(radians)], "underside");
        door.shifts("mouth", { hinge }, [0, 0, 0]);
      }
    });
  }
});

test("carries the handle rigidly on the lowest sectional panel up to its travel stop", () => {
  for (const count of [4, 6]) {
    const params = {
      width: 2.8, height: 2.4, thickness: 0.05, mass: 120,
      build: { panels: count, joint: 0.005, radius: 0.28, track: 0.06, side: 0.02,
        handle: { above: 0.18, height: 0.04, width: 0.2, depth: 0.05 } },
    };
    const part = AutoMovieArchetypeSectionalDoor.part(params);
    const original = prepareArchetype(AutoMovieArchetypeSectionalDoor.create(params, 1));
    readPart(part, (door) => {
      assert.equal(door.sites().filter((name) => name.startsWith("panel")).length, count);
      const stop = 2.4 - (0.18 + 0.04 / 2);
      for (const lift of [stop / 2, stop]) {
        for (let i = 0; i < count; ++i) {
          const at = door.port(`panel${i}`, { lift }).at;
          const expected = original.site(`panel${i}`, { lift: [lift] });
          assertTriple(at, [expected.x, expected.y, expected.z], "panel centre");
        }
        const handle = door.port("grip0", { lift });
        const grip = handle.at;
        const expected = original.site("grip0", { lift: [lift] });
        assertTriple(grip, [expected.x, expected.y, expected.z], "handle centre");
        const face = door.port("panel0", { lift });
        const [, sine, cosine] = face.out;
        const offset = 0.18 - 2.4 / count / 2;
        assertTriple(handle.out, face.out, "handle normal");
        assertTriple(handle.along, [1, 0, 0], "horizontal bar");
        assertTriple(grip, [
          0,
          face.at[1] + 0.025 * sine + offset * cosine,
          face.at[2] + 0.025 * cosine - offset * sine,
        ], "handle placement on the panel");
        if (lift < stop) assertNear(grip[1], lift + 0.18, "vertical run");
      }
      door.refuses({ lift: 2.201 });
    });
  }
});

test("keeps the gaps and the return spring on each saloon leaf", () => {
  const spring = { stiffness: 9, damping: 1.2, friction: 0.25 };
  const doors = AutoMovieArchetypeSaloonDoor.part({
    opening: 1.5, gap: 0.3, mass: 14, color: "#ab8433",
    build: { swing: 70, jamb: 0.02, meeting: 0.06, spring },
  });
  const fixture = openPartFixture({ doors });
  try {
    const { min, max } = fixture.extent("doors");
    assertNear(min.x, -0.73, "right jamb");
    assertNear(max.x, 0.73, "left jamb");
    assertNear(min.y, 0.3, "floor gap");
    assertNear(fixture.weigh("doors").mass, 14, "paired leaves");
    assert.equal(tallyPartColors(fixture, "doors")["#ab8433"], 2);
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "doors" }, { type: "statedRig" },
    ));
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const leaf = side + "Leaf";
      const push = side + "Push";
      const row = rig?.coordinates?.find((c) => c.coordinate.of.endsWith(leaf));
      assert.ok(row);
      assert.equal(row.stiffness, spring.stiffness);
      assert.equal(row.damping, spring.damping);
      assert.equal(row.friction, spring.friction);
      assertNear(fixture.port("doors", push).at[0], sign * 0.38, "push centre");
      for (const angle of [-70, 70]) {
        const face = fixture.port("doors", push, { [leaf]: angle });
        assertNear(face.out[2], Math.cos(70 * Math.PI / 180), "leaf turn");
      }
    }
  } finally {
    fixture.close();
  }
  readPart(doors, (part) => part.refuses({ leftLeaf: -71 }, { rightLeaf: 71 }));
});

test("retains five independent finishes on a moving walkway", () => {
  const colors = {
    landings: "#221111", pallets: "#114488", rails: "#338866", skirts: "#872247", panels: "#927752",
  };
  // Each semicircle takes two pitches, so both apices are exact travel stations.
  const pitch = 0.4;
  const turn = 2 * pitch / Math.PI;
  const params = {
    width: 1, length: 12, handrail: 1, railOffset: 0.1,
    plate: 0.05, mass: 7500, landing: 1, railDiameter: 0.08,
    pallets: { pitch, turn }, colors,
  };
  const walkway = AutoMovieArchetypeMovingWalkway.part(params);
  const model = prepareArchetype(AutoMovieArchetypeMovingWalkway.create(params, 6));
  for (const color of Object.values(colors))
    assert.ok(model.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  const fixture = openPartFixture({ walkway });
  try {
    const seen = tallyPartColors(fixture, "walkway");
    assert.equal(seen[colors.landings], 2);
    assert.equal(seen[colors.panels], 2);
    assert.equal(seen[colors.rails], 2);
    assert.ok(seen[colors.pallets]! > 2);
    assert.ok(seen[colors.skirts]! >= 2);
    const halfLap = 12 + Math.PI * turn;
    for (const [run, end, sign] of [
      [12 + pitch, 12, 1],
      [halfLap + 12 + pitch, 0, -1],
    ] as const) {
      const pallet = fixture.port("walkway", "pallet0", { run });
      // A rigid pallet spans the chord between its two contacts with the return bend.
      const z = end + sign * Math.sqrt(turn ** 2 - (pitch / 2) ** 2);
      assertTriple(pallet.at, [0, -turn, z], "pallet on the bend");
      assertTriple(pallet.out, [0, 0, sign], "pallet normal");
      const tread = model.site("pallet0", { run: [run] });
      assertTriple([tread.x, tread.y, tread.z], pallet.at, "pallet against its course");
      for (const [grip, x] of [["leftGrip0", 0.6], ["rightGrip0", -0.6]] as const) {
        assertTriple(fixture.port("walkway", grip, { run }).at, [x, -turn, z + sign], grip);
        const handle = model.site(grip, { run: [run] });
        assertTriple([handle.x, handle.y, handle.z], [x, -turn, z + sign], grip);
      }
      for (const place of ["entryLanding", "exitLanding"])
        assert.deepEqual(fixture.port("walkway", place, { run }), fixture.port("walkway", place));
    }
  } finally {
    fixture.close();
  }
});

test("fits every brace below the ceiling and centres the listed and specimen bars", () => {
  for (const [params, height, bars, spacing, pitch, count, kg] of [
    [AutoMovieArchetypeCellFront.REFERENCE, 2.4384, 7, 0.1016, 0.3048, 7, 7.5],
    [{ source: "specimen", width: 0.9, height: 2, diameter: 0.04, spacing: 0.2,
      brace: 0.5, flat: 0.012, flatWidth: 0.08, mass: 10 }, 2, 5, 0.2, 0.5, 3, 10],
    [{ source: "specimen", width: 0.9, height: 2.015, diameter: 0.04, spacing: 0.2,
      brace: 0.5, flat: 0.012, flatWidth: 0.08, mass: 10 }, 2.015, 5, 0.2, 0.5, 3, 10],
  ] as const) {
    const grille = AutoMovieArchetypeCellFront.part(params);
    const fixture = openPartFixture({ grille });
    try {
      const ref = { target: "part-model", id: "grille" } as const;
      const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      const original = prepareArchetype(AutoMovieArchetypeCellFront.create({
        ...params, id: "cell", colors: { bars: "#554422" },
      }, 3));
      assert.equal(original.model.id, "cell");
      assert.ok(original.model.materials.some(({ baseColor }) => baseColor.hex === "#554422"));
      assert.equal(params.mass, kg);
      assertNear(Object.values(original.model.masses).reduce((sum, value) => sum + value, 0),
        bars * kg, "grille mass");
      assertNear(fixture.weigh("grille").mass, bars * kg, "assembled grille mass");
      for (const [source, model, solids] of [
        ["part", reader, parts], ["create", original.reader, original.model.parts],
      ] as const) {
        const bounds = archetypeExtent(model, "y");
        assertNear(bounds.low, 0, source + " footing");
        assertNear(bounds.high, height, source + " ceiling");
        const braces = solids.filter(({ id }) => id.includes("flat"));
        assert.equal(braces.length, count, source);
        const centres = braces.map(({ id }) => {
          const y = archetypeExtent(model, "y", [id]);
          return (y.low + y.high) / 2;
        }).sort((a, b) => a - b);
        centres.forEach((y, i) => assertNear(y, pitch * (i + 1), source + " brace spacing"));
      }
      for (let i = 1; i <= bars; ++i) {
        const site = `bar${i}` as const;
        const x = (i - (bars + 1) / 2) * spacing;
        assertTriple(fixture.port("grille", site).at, [x, height / 2, 0], "bar grip");
        assertNear(original.site(site).x, x, "listed bar centre");
      }
    } finally {
      fixture.close();
    }
  }
});

test("spaces specimen flat braces behind the five bars of a cell front", () => {
  const grille = AutoMovieArchetypeCellFront.part({
    source: "specimen", width: 0.9, height: 2.1, diameter: 0.04, spacing: 0.2,
    brace: 0.6, flat: 0.012, flatWidth: 0.08, mass: 10, colors: { bars: "#554422" },
  });
  const fixture = openPartFixture({ grille });
  try {
    const ref = { target: "part-model", id: "grille" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const braces = scene.parts.filter(({ id }) => id.includes("flat"));
    assert.equal(braces.length, 3);
    assert.equal(tallyPartColors(fixture, "grille")["#554422"], 8);
    assertNear(fixture.weigh("grille").mass, 50, "bar mass");
    const lows = braces.map(({ id }) => {
      const z = archetypeExtent(reader, "z", [id]);
      assertNear(z.low, -0.032, "back of brace");
      assertNear(z.high, -0.02, "against the bars");
      assertNear(archetypeExtent(reader, "x", [id]).size, 0.84, "brace span");
      const y = archetypeExtent(reader, "y", [id]);
      assertNear(y.size, 0.08, "flat width");
      return y.low;
    }).sort((a, b) => a - b);
    for (const [i, expected] of [0.56, 1.16, 1.76].entries())
      assertNear(lows[i]!, expected, "edge of each brace");
  } finally {
    fixture.close();
  }
});

test("stacks unequal elevator leaves on separate tracks beside an offset doorway", () => {
  const car = AutoMovieArchetypeElevator.part({
    width: 2.6, depth: 1.8, door: 1.06, aside: 0.1, returnDepth: 1.65, leafGap: 0.02,
    leaves: [{ width: 0.4, to: "left" }, { width: 0.6, to: "left" }],
    colors: { walls: "#411122", doors: "#de1466", buttons: "#648096" },
  });
  const fixture = openPartFixture({ car });
  try {
    assertTriple(fixture.port("car", "entrance").at, [0.1, 0, 0], "entrance");
    const ref = { target: "part-model", id: "car" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const piece = (name: string) => {
      const part = scene.parts.find(({ id }) => id.includes(name));
      assert.ok(part, name);
      return [part.id];
    };
    const near = piece("leftDoor-leaf");
    const far = piece("leftDoor2-leaf");
    assertNear(archetypeExtent(reader, "x", near).size, 0.636, "near leaf");
    assertNear(archetypeExtent(reader, "x", far).size, 0.424, "overtaking leaf");
    assertNear(archetypeExtent(reader, "z", far).low - archetypeExtent(reader, "z", near).high, 0.02, "gap");
    assertNear(archetypeExtent(reader, "z", piece("return-left")).low, -0.15, "front return");
    const counts = tallyPartColors(fixture, "car");
    for (const color of ["#411122", "#de1466", "#648096"]) assert.ok(counts[color]! > 0);
  } finally {
    fixture.close();
  }
  readPart(car, (part) => {
    part.shifts("entrance", { leftDoor: 0.636, leftDoor2: 1.06 }, [0, 0, 0]);
    part.refuses({ leftDoor: 0.637 }, { leftDoor2: 1.061 });
  });
  const lift = AutoMovieArchetypePart.assemble({
    base: "shaft",
    uses: {
      shaft: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ guide: partPort([1.5, 0, -2], "support") })),
      car: AutoMovieArchetypePart.use(car),
    },
    joins: { rise: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("shaft", "guide"), AutoMovieArchetypePart.ref("car", "mount"), [0, 4]) },
    ports: { entrance: AutoMovieArchetypePart.ref("car", "entrance") },
    sites: { entrance: AutoMovieArchetypePart.ref("car", "entrance") },
    controls: {
      rise: { joint: "rise" }, near: AutoMovieArchetypePart.ref("car", "leftDoor"), far: AutoMovieArchetypePart.ref("car", "leftDoor2"),
    },
  });
  const placed = openPartFixture({ lift });
  try {
    const ref = { target: "part-model", id: "lift" } as const;
    const { parts } = requireArchetypeFixture(placed.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(placed.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const axis = (name: string) => {
      const row = reader.joints.find(({ id }) => id.endsWith(name));
      assert.ok(row, name);
      return row.id;
    };
    for (const progress of [0, 0.5, 1]) {
      const rise = 4 * progress;
      const near = 0.636 * progress;
      const far = 1.06 * progress;
      const state = { [axis("rise")]: [rise], [axis("leftDoor")]: [near], [axis("leftDoor2")]: [far] };
      assertTriple(placed.port("lift", "entrance", { rise, near, far }).at, [1.6, rise, -2], "raised entrance");
      for (const [name, slide] of [["leftDoor-leaf", near], ["leftDoor2-leaf", far]] as const) {
        const leaf = parts.find(({ id }) => id.includes(name));
        assert.ok(leaf);
        for (const [along, travel] of [["x", slide], ["y", rise], ["z", 0]] as const) {
          const before = archetypeExtent(reader, along, [leaf.id]);
          const after = archetypeExtent(reader, along, [leaf.id], state);
          assertNear(after.low - before.low, travel, name + " low " + along);
          assertNear(after.high - before.high, travel, name + " high " + along);
        }
      }
    }
  } finally {
    placed.close();
  }
});

test("fits the hatch cover to the outside of the curb while its mouth stays in the opening", () => {
  const size = {
    mass: 45, build: { width: 0.9, length: 1.15, curb: 0.3, wall: 0.04, cover: 0.06, swing: 100 },
  };
  const model = prepareArchetype(AutoMovieArchetypeHatch.create(size));
  for (const name of ["curb-ladder", "curb-hinge", "cover"])
    assertNear(archetypeExtent(model.reader, "x", [name]).size, 1.23, name);
  for (const name of ["curb-left", "curb-right"])
    assertNear(archetypeExtent(model.reader, "z", [name]).size, 0.9, name);
  readPart(AutoMovieArchetypeHatch.part(size), (door) => {
    door.spans([-0.615, 0, -0.49], [0.615, 0.36, 0.49]);
    door.stands("mouth", [0, 0.3, 0.45], [0, 0, -1]);
    for (const hinge of [0, 50, 100]) {
      const push = model.site("push", { hinge: [hinge] });
      assertTriple(door.port("push", { hinge }).at, [push.x, push.y, push.z], "hinge axis");
      door.shifts("mouth", { hinge }, [0, 0, 0]);
    }
    door.refuses({ hinge: 100.01 });
  });
});

test("gives every floor its own button and rejects a fractional panel or a missing return", () => {
  const size = { width: 2.54, depth: 1.8, door: 1.06, returnDepth: 1.65, aside: 0.1 };
  const panel = { lowest: 0.82, pitch: 0.08, button: 0.04, travel: 0.003, floors: 4 };
  readPart(AutoMovieArchetypeElevator.part({ ...size, rear: true, panel, panelPlate: 0.012 }), (car) => {
    for (const [floor, y] of [0.82, 0.9, 0.98, 1.06].entries()) {
      const name = `floorButton${floor + 1}`;
      car.stands(name, [0.95, y, -0.165], [0, 0, -1]);
      for (const depth of [0.0015, 0.003])
        car.shifts(name, { [name]: depth }, [0, 0, depth]);
      car.shifts(name, { call: 0.003, rearLeftDoor: 0.5 }, [0, 0, 0]);
      car.refuses({ [name]: 0.0031 });
    }
    car.shifts("floorButton4", { floorButton1: 0.003 }, [0, 0, 0]);
    car.omits("floorButton0", "floorButton5");
  });
  readPart(AutoMovieArchetypeElevator.part(size), (car) => car.omits("floorButton1", "rearLeftDoor"));
  refusePart(AutoMovieArchetypeElevator.part({ ...size, panel: { ...panel, floors: 2.5 } }), /floors/);
  for (const aside of [-0.81, 0.81]) refusePart(AutoMovieArchetypeElevator.part({ ...size, aside }), /return/);
});

test("reports a handle taller than its sectional panel and refuses fractional panels", () => {
  const size = { width: 2.5, height: 2.4, thickness: 0.04, mass: 85 };
  refusePart(AutoMovieArchetypeSectionalDoor.part({ ...size, build: { panels: 4.5 } }), /panels/);
  refusePart(AutoMovieArchetypeSectionalDoor.part({ ...size, build: {
    panels: 6, handle: { width: 0.2, height: 0.08, depth: 0.05, above: 0.39 },
  } }), /handle/);
});
