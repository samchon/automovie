import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { AutoMovieArchetypeShavingRazor } from "../../models/props/tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { FIELD_IMPLEMENTS_ASH } from "../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_ASH";
import { FIELD_IMPLEMENTS_WORM } from "../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import type { IAuthoredCount } from "../../internal/test/archetypes/IAuthoredCount";
import { assertAuthoredCount } from "../../internal/test/archetypes/assertAuthoredCount";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);

const COUNTED: Readonly<Record<string, IAuthoredCount>> = {
  "a ladder without rungs": {
    part: (rungs) => AutoMovieArchetypeLadder.part({ kind: "fixed", spacing: 0.3, mass: 1.4, rungs }),
    input: "rungs",
    least: 1,
    built: (count) => count,
    group: /rung/,
    named: /^rung/,
    // Two rails of one spacing, each half a kilogram.
    kg: 1,
  },
  "a roundabout without bars": {
    part: (bars) => AutoMovieArchetypeRoundabout.part({ bars }),
    input: "bars",
    least: 1,
    built: (count) => count,
    group: /bar/,
    named: /^(bar|foot)\d/,
    kg: 290,
  },
  "stairs without steps": {
    part: (steps) => AutoMovieArchetypeStairs.part({ steps }),
    input: "steps",
    least: 2,
    // The landing is the last step.
    built: (count) => count - 1,
    group: /flight\/step/,
    named: /^step/,
    // The landing stands one riser high.
    kg: 40,
  },
  "a lariat without coils": {
    part: (turns) => AutoMovieArchetypeLariat.part({ turns }),
    input: "turns",
    least: 1,
    built: (count) => count,
    group: /coil\d/,
    named: /^coils$/,
    kg: 0.6,
  },
  "a lariat without rings": {
    part: (lengths) => AutoMovieArchetypeLariat.part({ lengths, turns: 3 }),
    input: "lengths",
    least: 4,
    // Three coils and the loop.
    built: () => 4,
    group: /coil\d|^loop/,
    named: /^(coils|loop)$/,
    kg: 0.6,
  },
};

describe("authored counts", () => {
  for (const [name, row] of Object.entries(COUNTED))
    test(`reports ${name}`, () => assertAuthoredCount(row));

  const fittings: readonly [
    string, (count: number) => IAutoMoviePartAssembly, RegExp, boolean,
  ][] = [
    ["shelves", (shelves) => AutoMovieArchetypeSafe.part({ shelves }), /shelf/i, true],
    ["slots", (slots) => AutoMovieArchetypeHolster.part({ kind: "quiver", slots }), /slot\d/, false],
    ["slots", (slots) => AutoMovieArchetypeHolster.part({ kind: "pouch", slots }), /slot\d/, false],
    ["branches", (branches) => AutoMovieArchetypeTree.part({ branches }), /branch\d/i, true],
    ["teeth", (teeth) => AutoMovieArchetypeComb.part({ teeth }), /teeth/, false],
    ["blades", (blades) => AutoMovieArchetypeShavingRazor.part({ blades }), /blade\d/i, false],
    ["keyCount", (keyCount) => AutoMovieArchetypeKeyRing.part({ keyCount }), /key\d/i, true],
    ["panels", (panels) => AutoMovieArchetypeDeskMonitor.part({ panels }), /panel/i, false],
    ["springs", (springs) => AutoMovieArchetypeSpringboard.part({ springs }), /spring\d/, false],
    ["pins", (pins) => AutoMovieArchetypeRack.part({ pins }), /hook-|rest/, false],
  ];
  for (const [index, [name, make, group, optional]] of fittings.entries())
    test(`checks the count of ${name} on fitting ${index + 1}`, () => {
      const compiler = new AutoMovieCompiler();
      try {
        const read = (count: number): readonly string[] => {
          const built = buildPart(compiler, make(count));
          const valid = count === 2 || (optional && count === 0);
          assert.deepEqual(built.told, valid ? [] : [[name, count]]);
          const names = [...built.parts, ...built.sites];
          assert.equal(names.some((id) => group.test(id)), count === 2, names.join());
          assert.ok(built.parts.length > 0);
          return names;
        };
        read(2);
        const omitted = read(-1);
        for (const count of [0, 2.5, 0x1_0000_0000]) assert.deepEqual(read(count), omitted);
      } finally {
        compiler.close();
      }
    });

  const groups: readonly [
    string, number, (count: number) => IAutoMoviePartAssembly, RegExp, (count: number) => number,
  ][] = [
    ["wingPairs", 0, (wingPairs) => AutoMovieArchetypeInsect.part({ wingPairs }), /Wing/, (n) => 2 * n],
    ["legPairs", 1, (legPairs) => AutoMovieArchetypeInsect.part({ legPairs }), /Leg/, (n) => 6 * n],
    ["legPairs", 1, (legPairs) => AutoMovieArchetypeSpider.part({ legPairs }), /Leg/, (n) => 6 * n],
    ["arms", 0, (arms) => AutoMovieArchetypeSquid.part({ arms }), /arm\d/, (n) => n],
    ["tentacles", 0, (tentacles) => AutoMovieArchetypeJellyfish.part({ tentacles }), /tentacle\d/, (n) => 3 * n],
    ["tentacleLinks", 1, (tentacleLinks) => AutoMovieArchetypeJellyfish.part({ tentacleLinks }), /tentacle\d/, (n) => 8 * n],
    ["arms", 0, (arms) => AutoMovieArchetypeJellyfish.part({ arms }), /arm\d/, (n) => 2 * n],
    ["armLinks", 1, (armLinks) => AutoMovieArchetypeJellyfish.part({ armLinks }), /arm\d/, (n) => 4 * n],
    ["segments", 2, (segments) => AutoMovieArchetypeMyriapod.part({ segments }), /./, (n) => 3 + 7 * (n - 1)],
    ["lengths", 1, (lengths) => AutoMovieArchetypeFootballFlag.part({ lengths }), /cloth/, (n) => n],
  ];
  for (const [i, [name, least, make, group, expected]] of groups.entries())
    test(`keeps independent pieces when counting ${name} in group ${i + 1}`, () => {
      const compiler = new AutoMovieCompiler();
      try {
        const compile = (count: number) => {
          const part = make(count);
          requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("counted", AutoMovieArchetypePart.use(part))]));
          const result = compiler.model.compile({ target: "part-model", id: "counted" });
          const valid = Number.isInteger(count) && count >= least && count <= 0xffff_ffff;
          assert.deepEqual(
            (result.success ? [] : result.errors).map(({ kind, path, value }) =>
              [kind, path.split(".").at(-1), value]),
            valid ? [] : [["range", name, count]],
            `${name} = ${count}`,
          );
          const parts = result.value?.model.parts.map(({ id }) => id) ?? [];
          assert.equal(parts.filter((id) => group.test(id)).length, valid ? expected(count) : 0,
            `${name} = ${count}: ${parts.join()}`);
          if (name === "lengths") {
            const appearance = compiler.parts.appearance("counted");
            assert.deepEqual(appearance.success ? [] : appearance.errors.map((error) => error.value),
              valid ? [] : [count]);
            if (valid) {
              const folds = Array.from({ length: count - 1 }, (_, index) => `fold${index + 1}`);
              const reader = requireArchetypeFixture(compiler.parts.prepare("counted", {
                controls: folds, ports: ["tip"],
              }));
              try {
                const pose = requireArchetypeFixture(reader.pose({}));
                near(pose.ports.tip!.xyz[1], -15.5 * 0.0254, "flag length");
                assert.deepEqual(Object.keys(pose.values).sort(), folds);
              } finally {
                reader.close();
              }
            }
          }
          return parts.filter((id) => !group.test(id));
        };
        const independent = compile(4);
        for (const count of [-1, 0, 0.5, 1, 1.5, 2, 2.5, 3.5, 0x1_0000_0000])
          assert.deepEqual(compile(count), independent, `${name} = ${count}`);
      } finally {
        compiler.close();
      }
    });

  test("accepts eight separate bars and reports overlaps, floating feet and overhang after turning", () => {
    for (const [bars, inboard, lift, number, miss] of [
      [8, 0.05, 0, 0, 0],
      [12, 0.05, 0, 1, 0.004118095],
      [8, 0.05, 0.02, 8, 0.02],
      [8, 0.01, 0, 8, 0.005],
    ] as const) {
      const part = AutoMovieArchetypeRoundabout.part({ radius: 0.1, spindleRadius: 0.02, bars, inboard });
      if (lift > 0) {
        const inner = part.uses.drawn!.part;
        assert.ok(inner.type === "assembly");
        const disc = inner.uses.disc!.part;
        assert.ok(disc.type === "frame");
        const mount = disc.ports["mount/bars"]!;
        Object.assign(mount, { frame: { ...mount.frame, xyz: [0, 0.2 + lift, 0] } });
      }
      const fixture = openPartFixture({ roundabout: part });
      try {
        assert.equal(fixture.sites("roundabout").filter((id) => /^bar\d/.test(id)).length, bars);
        const stage = (turned: boolean) => {
          const compiled = fixture.compiler.staging.compile({
            staging: {
              type: "staging",
              id: turned ? "turned" : "upright",
              tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
              gravity: { x: 0, y: -9.81, z: 0 },
              clearance: null,
              bodies: [{
                id: "disc",
                rig: { type: "reference", target: "part-model", id: "roundabout" },
                fixed: true,
                start: {
                  in: { type: "world" },
                  place: {
                    position: { x: 0, y: 0, z: 0 },
                    rotation: turned
                      ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
                      : { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              }],
              statements: [{ type: "instant", id: "done", at: { type: "second", second: 1 } }],
              end: { type: "instant", id: "done" },
            },
          });
          assert.equal(compiled.success, number === 0);
          if (!compiled.success) {
            assert.ok(compiled.errors.length > 0);
            for (const error of compiled.errors) {
              assert.equal(error.kind, "missed");
              assert.equal(error.path, "$.bodies[0]");
              assert.ok(typeof error.value === "number" && Math.abs(error.value - miss) < 0.0001);
            }
          }
          assert.ok(compiled.value !== null);
          assert.equal(compiled.value.motion.bodies.length, 1);
          return {
            pairs: compiled.value.report.pairs,
            findings: compiled.success ? [] : compiled.errors,
          };
        };
        const upright = stage(false);
        assert.deepEqual(stage(true), upright);
        assert.equal(upright.pairs.length, number, JSON.stringify(upright));
        for (const { answer } of upright.pairs) {
          assert.ok(answer.part !== null);
          assert.match(answer.part, bars === 12 ? /barsApart/ : /barsStand/);
          assert.equal(answer.outcome.type, "nearest");
          assert.ok(Math.abs(answer.outcome.remains.value - miss) < 0.0001);
        }
      } finally {
        fixture.close();
      }
    }
  });

  test("bends every ring of a lariat in as many straight lengths as stated", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [lengths, each] of [[undefined, 16], [4, 4], [9, 9]] as const) {
        const { model } = buildPart(compiler, AutoMovieArchetypeLariat.part({ lengths, turns: 3 }));
        const rings = model.parts.filter(({ id }) => /coil\d|^loop/.test(id));
        assert.equal(rings.length, 4 * each, `${lengths}`);
      }
    } finally {
      compiler.close();
    }
  });

  test("stands every bar of a roundabout on its platform at an equal distance from the next", () => {
    const small = { radius: 0.1, inboard: 0.05, spindleRadius: 0.02, height: 0.2 };
    const fixture = openPartFixture({
      eight: AutoMovieArchetypeRoundabout.part({ ...small, bars: 8 }),
      twelve: AutoMovieArchetypeRoundabout.part({ ...small, bars: 12 }),
    });
    try {
      for (const [id, bars, chord] of [
        ["eight", 8, 0.0382683432],
        ["twelve", 12, 0.0258819045],
      ] as const)
        for (let bar = 0; bar < bars; ++bar) {
          const [x, y, z] = fixture.port(id, `foot${bar}`).at;
          const [nextX, , nextZ] = fixture.port(id, `foot${(bar + 1) % bars}`).at;
          near(y, small.height, `foot ${bar} of ${id}`);
          near(Math.hypot(nextX - x, nextZ - z), chord, `bars ${bar} of ${id}`);
        }
    } finally {
      fixture.close();
    }
  });

  test("breaks the pane of a window at its stated energy", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const whole = buildPart(compiler, AutoMovieArchetypeWindow.part());
      assert.equal(whole.model.fractures.length, 0);
      const { model, told } = buildPart(compiler, AutoMovieArchetypeWindow.part({ fractureEnergy: 50 }));
      assert.deepEqual(told, []);
      assert.equal(model.contact?.fracture, 50);
      assert.deepEqual(model.fractures.map(({ parts }) => parts.length), [1]);
      assert.match(model.fractures[0]!.parts[0]!, /pane$/);
      for (const energy of [0, -1]) {
        const refused = buildPart(compiler, AutoMovieArchetypeWindow.part({ fractureEnergy: energy }));
        assert.deepEqual(refused.told, [["fracture", energy]]);
        assert.deepEqual(refused.parts, whole.parts);
      }
    } finally {
      compiler.close();
    }
  });

  test("leans a ladder as far as it is long and reports what goes beyond", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [lean, told] of [
        [0, []],
        [0.9999, []],
        [1, [["lean", 1]]],
        [1.5, [["lean", 1.5]]],
        [-0.25, [["lean", -0.25]]],
      ] as const) {
        const ladder = buildPart(compiler, AutoMovieArchetypeLadder.part({ kind: "leaning", rungs: 3, spacing: 0.3, lean }));
        assert.deepEqual(ladder.told, told, `${lean}`);
        assert.equal(ladder.parts.filter((id) => /rung/.test(id)).length, 3, `${lean}`);
      }
    } finally {
      compiler.close();
    }
  });

  test("weighs the iron of a stage worm by its stated mass", () => {
    const { length, iron, mass, wormMass } = FIELD_IMPLEMENTS_WORM;
    const own = { length: 2, shaftDiameter: 0.04, ironLength: 0.25 };
    const cases = {
      published: AutoMovieArchetypeStageWorm.part(),
      heavy: AutoMovieArchetypeStageWorm.part({ ironMass: 2 * wormMass }),
      whole: AutoMovieArchetypeStageWorm.part({ kg: 3, ironMass: 1 }),
      own: AutoMovieArchetypeStageWorm.part({ ...own, ironMass: 1 }),
      ownHeavy: AutoMovieArchetypeStageWorm.part({ ...own, ironMass: 2 }),
    };
    const fixture = openPartFixture(cases);
    try {
      const masses = (id: string) => {
        const parts = Object.entries(requireArchetypeFixture(fixture.compiler.model.product(
          { type: "reference", target: "part-model", id },
          { type: "masses" },
        )));
        const sum = (rows: typeof parts) => rows.reduce((total, [, kg]) => total + kg, 0);
        const forged = parts.filter(([part]) => part.startsWith("iron:"));
        return { iron: sum(forged), staff: sum(parts) - sum(forged) };
      };
      const ash = FIELD_IMPLEMENTS_ASH * Math.PI * (own.shaftDiameter / 2) ** 2 *
        (own.length - own.ironLength);
      for (const [id, ironKg, staffKg] of [
        ["published", wormMass, mass - wormMass],
        ["heavy", 2 * wormMass, mass - wormMass],
        ["whole", 1, 2],
      ] as const) {
        near(masses(id).iron, ironKg, `${id} iron`);
        near(masses(id).staff, staffKg, `${id} staff`);
        near(fixture.weigh(id).mass, ironKg + staffKg, `${id} total`);
      }
      // A drawn staff has flat sides, so its own mass is a little below that of a round one.
      const turned = masses("own");
      near(turned.iron, 1, "own iron");
      assert.ok(turned.staff <= ash * (1 + 1e-9) && turned.staff > 0.9 * ash, `${turned.staff} of ${ash}`);
      near(masses("ownHeavy").iron, 2, "own heavy iron");
      near(masses("ownHeavy").staff, turned.staff, "the staff keeps its ash");

      // The iron keeps its own centre, so more of it draws the whole down by the lever of the two.
      const height = (id: string): number => fixture.weigh(id).centre[1];
      const staffY = iron + 0.5 * (length - iron);
      const ironY = (id: keyof typeof cases, ironKg: number, staffKg: number): number =>
        ((ironKg + staffKg) * height(id) - staffKg * staffY) / ironKg;
      const light = ironY("published", wormMass, mass - wormMass);
      near(ironY("heavy", 2 * wormMass, mass - wormMass), light, "the centre of the iron");
      assert.ok(light > 0 && light < iron, `${light}`);
      assert.ok(height("heavy") < height("published"));
    } finally {
      fixture.close();
    }
  });
});
