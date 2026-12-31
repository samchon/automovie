import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { playOpening } from "../../../internal/test/archetypes/playOpening";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

test("keeps the ball centred on a lever of independently varied length and rise", () => {
  for (const [length, rise, radius, out] of [
    [0.16, 30, 0.08 * Math.sqrt(3), 0.1], [0.2, 30, 0.1 * Math.sqrt(3), 0.12],
    [0.2, 60, 0.1, 0.02 + 0.1 * Math.sqrt(3)],
  ] as const) {
    const size = {
      kind: "lever", length, height: 1, bore: 0.04, hub: 0.045, arm: 0.016, knob: 0.035,
      rise, turn: 65, reverse: 20, mass: 0.4,
    } as const;
    const lever = prepareArchetype(AutoMovieArchetypeControl.create({ ...size, source: "specimen" }, 7));
    readPart(AutoMovieArchetypeControl.part(size), (part) => {
      for (const shaft of [-20, 0, 32.5, 65]) {
        const angle = Math.PI * shaft / 180;
        const expected = [-radius * Math.sin(angle), 1 + radius * Math.cos(angle), out] as const;
        const state = { shaft: [shaft] };
        const at = lever.site("knob", state);
        assertNear(Math.hypot(at.x, at.y - 1), radius, "turning radius");
        assertTriple([at.x, at.y, at.z], expected, "centre");
        assertNear(archetypeExtent(lever.reader, "z", ["ball"], state).high, out + 0.0175, "ball tip");
        const grip = part.port("knob", { shaft });
        assertTriple(grip.at, expected, "grip");
        assertTriple(grip.out, [0, 0, 1], "front");
      }
    });
  }
  refusePart(AutoMovieArchetypeControl.part({ kind: "dial", head: 0 }), /positive/);
});

test("holds a loaded overhead door until its specified latch threshold", () => {
  const size = { latchTravel: 0.008, build: { release: 0.5 } };
  const bin = AutoMovieArchetypeOverheadBin.part(size);
  const compiler = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypeOverheadBin.create({ ...AutoMovieArchetypeOverheadBin.REFERENCE, ...size });
    requireArchetypeFixture(compiler.add(model));
    for (const latch of [0.003, 0.005, 0.008]) {
      const key = (stroke: number, angle: number) => [
        { of: "latch", value: stroke }, { of: "doorHinge", value: angle },
      ];
      const { read, errors, message, met } = playOpening(
        compiler, { type: "reference", target: "model", id: model.id },
        [key(0, 0), key(latch, 0), key(latch, 45)], `latch at ${latch} m`,
      );
      const released = latch > 0.004;
      assert.equal(met, released, message);
      assert.deepEqual(errors.map(({ kind }) => kind), released ? [] : ["missed"], message);
      if (!released) assert.match(errors[0]!.reason, /doorHinge/);
      assert.ok(Math.abs(read("doorHinge", 2) - (released ? 45 : 0)) <= 0.1, message);
    }
  } finally {
    compiler.close();
  }
  for (const latch of [0.003, 0.005, 0.008])
    assertPartPlay(bin, [
      { latch: 0, doorHinge: 0 }, { latch, doorHinge: 0 }, { latch, doorHinge: 45 },
    ], latch < 0.004 ? "doorHingeCatch" : undefined);
});

test("keeps the cheval mirror clear of both posts during tilt and a wall mirror flush", () => {
  const size = { kind: "cheval", panel: 0.03, foot: 0.04, mass: 10, tilt: 20, build: { play: 0.007 } } as const;
  const cheval = prepareArchetype(AutoMovieArchetypeMirror.create(size, 12));
  for (const tilt of [-20, -10, 0, 10, 20])
    for (const side of ["left", "right"]) {
      const gap = requireArchetypeFixture(cheval.reader.read({
        type: "gap", from: ["panel", "glass"], state: { tilt: [tilt] },
        to: [`post-${side}`, `foot-${side}`, "rail"],
      }));
      assertNear(gap.metres, 0.007, side);
    }
  const wall = { kind: "wall", size: "18x30", bottom: 1.12, mass: 9 } as const;
  const glass = prepareArchetype(AutoMovieArchetypeMirror.create(wall, 4));
  const at = glass.site("face");
  const face = [0, 1.12 + 14.25 * 0.0254, 0.75 * 0.0254] as const;
  assertTriple([at.x, at.y, at.z], face, "18 by 30 inch mirror");
  assertNear(archetypeExtent(glass.reader, "x").size, 18 * 0.0254, "frame width");
  assertNear(archetypeExtent(glass.reader, "y").size, 30 * 0.0254, "frame height");
  readPart(AutoMovieArchetypeMirror.part(wall), (part) => {
    part.stands("face", face, [0, 0, 1]);
    part.omits("tilt");
  });
});

test("leaves both refrigerator pulls on their own leaves when shelves are added", () => {
  for (const shelves of [0, 2, 5]) {
    const size = {
      height: 2, width: 0.72, depth: 0.76, mass: 84, pullHeight: 1.15,
      build: { freezer: 0.25, shelves, swing: 104, wall: 0.04, door: 0.05, glass: 0.008 },
    };
    const model = prepareArchetype(AutoMovieArchetypeRefrigerator.create({ ...size, sizes: "specimen" }));
    assert.equal(model.model.affordances.filter(({ id }) => /^shelf\d+$/.test(id)).length, shelves);
    readPart(AutoMovieArchetypeRefrigerator.part(size), (part) => {
      assert.equal(part.sites().filter((id) => /^shelf\d+$/.test(id)).length, shelves);
      for (let index = 1; index <= shelves; ++index) {
        const shelf = `shelf${index}` as const;
        const y = 0.55 + index * 1.41 / (shelves + 1);
        assertNear(part.port(shelf).at[1], y, shelf);
        assertNear(model.site(shelf).y, y, shelf);
      }
      for (const [fridgeDoor, freezerDoor] of [[0, 90], [52, 0], [104, 52]] as const)
        for (const [grip, y, angle] of [
          ["fridgeGrip", 1.15, fridgeDoor], ["freezerGrip", 0.4, freezerDoor],
        ] as const) {
          const theta = angle * Math.PI / 180;
          const c = Math.cos(theta);
          const s = Math.sin(theta);
          const expected = [0.36 - 0.7075 * c + 0.0275 * s, y, 0.72 + 0.7075 * s + 0.0275 * c] as const;
          assertTriple(part.port(grip, { fridgeDoor, freezerDoor }).at, expected, grip);
          const at = model.site(grip, { fridgeDoor: [fridgeDoor], freezerDoor: [freezerDoor] });
          assertTriple([at.x, at.y, at.z], expected, grip);
        }
    });
  }
  readPart(AutoMovieArchetypeRefrigerator.part({ build: { shelves: 0 } }), (part) => {
    assert.ok(!part.sites().some((id) => /^shelf\d+$/.test(id)));
    part.shifts("freezerGrip", { fridgeDoor: 90 }, [0, 0, 0]);
  });
});

test("fits only the selected shelf set without binding inactive levels", () => {
  const size = {
    height: 2, width: 0.72, depth: 0.76, mass: 84, pullHeight: 1.15,
    build: { freezer: 0.25, swing: 104, wall: 0.04, door: 0.05, glass: 0.008 },
  };
  const shelfSet = (shelves: number) => {
    const params = { ...size, build: { ...size.build, shelves } };
    return {
      model: AutoMovieArchetypeRefrigerator.create({ ...params, sizes: "specimen", detail: "high" }),
      assembly: AutoMovieArchetypeRefrigerator.part(params),
    };
  };
  const fitted = shelfSet(2);
  // The unused alternative would divide the height by zero if evaluated.
  const unused = shelfSet(-1);
  for (const enabled of [0, 1] as const) {
    const selected = prepareArchetype({
      ...fitted.model,
      groups: [
        ...unused.model.groups!.map((group) => ({ ...group, when: { axis: "kind", option: "cooker" } })),
        ...fitted.model.groups!.map((group) => ({ ...group, when: { axis: "kind", option: "refrigerator" }, enabled })),
      ],
    });
    const assembly = {
      ...fitted.assembly,
      groups: [
        ...unused.assembly.groups!.map((group) => ({ ...group, enabled: 0 })),
        ...fitted.assembly.groups!.map((group) => ({ ...group, enabled })),
      ],
    };
    const sites = enabled ? ["shelf1", "shelf2"] : [];
    assert.deepEqual(selected.model.affordances.map(({ id }) => id).filter((id) => id.startsWith("shelf")).sort(), sites);
    assert.equal(selected.model.parts.filter(({ id }) => id.startsWith("shelf")).length, sites.length);
    assertNear(Object.values(selected.model.masses).reduce((total, kg) => total + kg, 0), 84, "cabinet mass");
    readPart({ part: assembly, detail: "high" }, (part) => {
      assert.deepEqual(part.sites().filter((id) => id.startsWith("shelf")).sort(), sites);
      assertNear(part.weigh().mass, 84, "assembly mass");
      if (enabled) {
        part.stands("shelf1", [0, 1.02, 0.355], [0, 1, 0]);
        assertNear(selected.site("shelf2").y, 1.49, "upper shelf");
      }
      for (const grip of ["fridgeGrip", "freezerGrip"] as const) {
        const at = selected.site(grip, { fridgeDoor: [52], freezerDoor: [104] });
        assertTriple(part.port(grip, { fridgeDoor: 52, freezerDoor: 104 }).at, [at.x, at.y, at.z], grip);
      }
    });
  }
});

test("rejects invalid shelf counts while retaining both doors and handles", () => {
  const session = new AutoMovieCompiler();
  try {
    for (const shelves of [-1, 2.5]) {
      const params = { build: { shelves } };
      const result = session.model.compile(AutoMovieArchetypeRefrigerator.create(params, 6));
      assert.ok(!result.success && result.value);
      const finding = [["shelves", shelves]];
      assert.deepEqual(result.errors.map(({ segments, value }) => [segments.at(-1), value]), finding);
      const part = buildPart(session, AutoMovieArchetypeRefrigerator.part(params));
      assert.deepEqual(part.told, finding);
      for (const output of [result.value.model, part.model]) {
        const names = output.affordances.map(({ id }) => id);
        assert.ok(names.every((id) => !id.startsWith("shelf")));
        assert.ok(output.parts.every(({ id }) => !id.includes("shelf")));
        for (const site of ["freezerDoor", "fridgeDoor", "freezerGrip", "fridgeGrip"])
          assert.ok(names.includes(site), site);
      }
    }
  } finally {
    session.close();
  }
});

test("keeps the washer drum behind its lip while the door and dial turn", () => {
  const size = {
    width: 0.64, height: 0.88, depth: 0.62, door: 0.48, drumFlat: 0.22, drumDepth: 0.36,
    lipRadius: 0.16, mass: 74, build: { panel: 0.16, swing: 140 },
  };
  const washer = prepareArchetype(AutoMovieArchetypeWashingMachine.create({ ...size, sizes: "specimen" }, 3));
  assertNear(washer.affordance("drumAperture").width!, 0.32, "lip opening");
  readPart(AutoMovieArchetypeWashingMachine.part(size), (part) => {
    for (const [door, drum, dial] of [[0, 0, 0], [70, 22.5, -90], [140, 360, 90]] as const) {
      const state = { door: [door], drum: [drum], dial: [dial] };
      const gap = requireArchetypeFixture(washer.reader.read({
        type: "gap", state, from: ["drum"], to: ["lip"],
      }));
      assertNear(gap.metres, 0.006, "drum clearance");
      const at = washer.site("drumSeat", state);
      assertTriple([at.x, at.y, at.z], [0, 0.26, 0.534], "seat");
      const controls = { door, drum, dial };
      assertTriple(part.port("drumSeat", controls).at, [0, 0.26, 0.534], "part seat");
      const theta = door * Math.PI / 180;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const expected = [-0.24 + 0.44 * c - 0.01 * s, 0.48, 0.62 + 0.44 * s + 0.01 * c] as const;
      assertTriple(part.port("doorGrip", controls).at, expected, "door bar");
      const mark = part.port("dialFace", controls);
      assertTriple(mark.at, [0.22, 0.8, 0.6], "dial face");
      assertTriple(mark.along, [-Math.sign(dial), dial === 0 ? 1 : 0, 0], "pointer");
    }
  });
});

test("picks up three slats from below while the untouched slats stay at their measured heights", () => {
  const size = { kind: "blinds" as const, ...AutoMovieArchetypeWindowCovering.REFERENCE.blinds, slatCount: 3 };
  const blind = prepareArchetype(AutoMovieArchetypeWindowCovering.create(size));
  const session = new AutoMovieCompiler();
  try {
    const part = buildPart(session, AutoMovieArchetypeWindowCovering.part(size));
    assert.deepEqual(part.told, []);
    const reader = requireArchetypeFixture(session.model.prepare(
      { target: "part-model", id: "thing" }, { tables: ["extent"], sites: [] },
    ));
    // The lowered rail ends at 1.02 m. The slats hang 285 mm apart and stack 5 mm apart.
    for (const [lift, centres] of [
      [0, [1.305, 1.59, 1.875]],
      [0.4, [1.425, 1.59, 1.875]],
      [0.7, [1.725, 1.73, 1.875]],
      [1, [2.025, 2.03, 2.035]],
    ] as const)
      for (const [index, y] of centres.entries()) {
        const id = `slat${index}` as const;
        const pieces = part.model.parts.filter((piece) => piece.id.includes(`${id}-slat`));
        assert.equal(pieces.length, 1, id);
        const state = { lift: [lift] };
        const span = archetypeExtent(reader, "y", [pieces[0]!.id], state);
        assertNear(span.low, y - 0.0015, id);
        assertNear(span.high, y + 0.0015, id);
        assertNear(blind.site(id, state).y, y, id);
      }
  } finally {
    session.close();
  }
});

test("draws curtain hooks in order and lowers the cord as the blind rises", () => {
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "curtain" }), (part) => {
    for (const track of [0.155, 0.31, 0.465])
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        part.shifts(`${side}HemFoot`, { track }, [sign * track, 0, 0]);
        for (const hook of [0, 5, 10])
          part.shifts(`${side}Hook${hook}`, { track }, [sign * track * (1 - hook / 10), 0, 0]);
      }
  });
  readPart(AutoMovieArchetypeWindowCovering.part({ kind: "blinds" }), (part) => {
    for (const lift of [0.25, 0.5, 0.75]) {
      assertTriple(part.port("bottomBar", { lift }).at, [0, 1.01 + lift, 0.025], "raised rail");
      assertTriple(part.port("liftCord", { lift }).at, [-0.56, 1.44 - lift, 0.0375], "cord");
      part.shifts("tiltWand", { lift }, [0, 0, 0]);
    }
  });
});
