import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OTHER_KIND_REASON } from "../../../executable/cases/internal/OTHER_KIND_REASON";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

const { REFERENCE, create, part } = AutoMovieArchetypeClinicalMedical;

describe("AutoMovieArchetypeClinicalMedical", (): void => {
  test("hangs a measured tube from its yoke with the chestpiece on it", (): void => {
    const tube = { stretch: null, bend: 0.002, twist: 0.001, damping: 0.9, source: "Authored for this test." };
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
      create({ kind: "stethoscope", ...REFERENCE.stethoscope, tube }),
    ));
    const yields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" }));
    const stem = yields.stem;
    assert.ok(stem?.type === "cord");
    // The chest is a turned body, whose bands the tube carries one by one.
    const carried = new Set(stem.carries?.map((id) => id.replace(/^\["(\w+)",\d+\]$/, "$1")));
    assert.deepEqual({ ...stem, carries: [...carried] }, {
      type: "cord",
      matter: tube,
      held: ["tubeRoot"],
      carries: ["diaphragm", "chest", "chestStem"],
    });
  });

  test("keeps a loaded stretcher's canvas off the ground", (): void => {
    assertArchetypeFault(
      create({ kind: "stretcher", ...REFERENCE.stretcher, sag: 0.2 }), "The loaded canvas stays off the ground.",
    );
  });

  test("reports a cap shorter than the needle", (): void => {
    assertArchetypeFault(
      create({ kind: "needleCap", ...REFERENCE.needleCap, capLength: 0.01 }), "The cap covers the needle and its hub.",
    );
  });
});

test("submits only the selected clinical instrument's fit conditions", () => {
  for (const [input, count] of [
    [{ kind: "stethoscope", ...REFERENCE.stethoscope }, 2],
    [{ kind: "syringe", ...REFERENCE.syringe }, 3],
    [{ kind: "needleCap", ...REFERENCE.needleCap }, 2],
    [{ kind: "medicalThermometer", ...REFERENCE.medicalThermometer }, 5],
    [{ kind: "bandageRoll", ...REFERENCE.bandageRoll }, 2],
    [{ kind: "stretcher", ...REFERENCE.stretcher, sag: 0.04 }, 3],
  ] as const) {
    const assembly = part(input);
    const fits = create(input).draw?.constraints;
    assert.equal(fits?.length, count, input.kind);
    assert.deepEqual(assembly.uses[assembly.base]?.draw?.constraints, fits, input.kind);
    for (const { terms } of fits!)
      for (const dimension of Object.keys(terms))
        assert.ok(Object.hasOwn(input, dimension), input.kind + " " + dimension);
  }
});

const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "measured canvas" };

test("binds the loose bandage to the roll and the stretcher canvas to all four grips", () => {
  for (const [input, member, held] of [
    [{ kind: "bandageRoll", ...REFERENCE.bandageRoll }, "tail", ["rollCore"]],
    [{ kind: "stretcher", ...REFERENCE.stretcher }, "canvas",
      ["leftHeadGrip", "leftFootGrip", "rightHeadGrip", "rightFootGrip"]],
  ] as const) {
    const model = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(create({ ...input, sheet })));
    const yields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(model, { type: "yields" }));
    assert.deepEqual(yields, { [member]: { type: "sheet", along: "z", ...sheet, held } });
    const rigid = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(create(input)));
    assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(rigid, { type: "yields" })), {});
  }
});

test("rejects a prescribed drop for a measured stretcher sheet", () => {
  const input = { kind: "stretcher", ...REFERENCE.stretcher, sheet } satisfies AutoMovieArchetypeClinicalMedical.IParams;
  Object.assign(input, { sag: 0.04 });
  assertArchetypeFault(create(input), OTHER_KIND_REASON);
});

test("lowers the patient with the canvas and leaves the pole grips level", () => {
  const model = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
    create({ kind: "stretcher", ...REFERENCE.stretcher, sag: 0.04 }),
  ));
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(model, {
    tables: ["site"], sites: ["top", "leftHeadGrip"],
  }));
  const placement = {
    translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
  for (const load of [0, 0.5, 1, 0]) {
    const state = { load: [load] };
    for (const id of ["top", "leftHeadGrip"]) {
      const pose = requireArchetypeFixture(reader.read({ type: "site", id, state, placement }));
      assertNear(pose.frame.translation.y, id === "top" ? 0.121 - 0.04 * load : 0.0975, id);
    }
  }
});

/** A shaped piece may compile to several cells. Read the surface of every one. */
function cells(parts: readonly IAutoMovieModelPart[], member: string): IAutoMovieModelPart[] {
  const found = parts.filter(({ id, name }) => name === member || id === member ||
    id === `${member}:${member}` || id.startsWith(`["${member}",`) || id.startsWith(`["${member}:${member}",`));
  assert.ok(found.length > 0, member);
  return found;
}

for (const mode of ["model", "part"] as const) {
  const compile = (input: AutoMovieArchetypeClinicalMedical.IParams) => {
    const declaration = mode === "model"
      ? create(input)
      : AutoMovieArchetypePart.model("instrument", AutoMovieArchetypePart.use(part({ ...input, kg: input.mass })));
    return requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
  };

  for (const [name, build, reason] of [
    ["thick end", { end: 0.3 }, /cap covers the needle and its hub/],
    ["narrow bore", { bore: 0.29 }, /cap admits the hub/],
    ["long hub", { hub: { length: 0.75, width: 0.3 } }, /cap covers the needle and its hub/],
    ["wide hub", { hub: { length: 0.5, width: 0.35 } }, /cap admits the hub/],
  ] as const) {
    test(`rejects the ${mode} needle cap with a ${name}`, () => {
      const input = { kind: "needleCap", ...REFERENCE.needleCap, build } as const;
      if (mode === "model") assertArchetypeFault(create(input), reason);
      else refusePart(part(input), reason);
    });
  }

  test(`seats the ${mode} needle cap over a lengthened hub with tip and wall clearance`, () => {
    const hub = { length: 0.75, width: 0.35 };
    const syringe = compile({ kind: "syringe", ...REFERENCE.syringe, build: { hub } });
    const cap = compile({
      kind: "needleCap", ...REFERENCE.needleCap, capLength: 0.039,
      build: { hub, end: 0.08, bore: 0.42, width: 0.55 },
    });
    const grip = cap.model.affordances.find(({ id }) => id === "grip");
    assert.ok(grip);
    assertNear(grip.frame.translation.x, 0, "grip at the centre of the complete cap");
    const placement = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    const surface = (model: typeof syringe, seat: string, member: string) => {
      const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(model, {
        tables: ["mesh", "site"], sites: [seat],
      }));
      const { frame } = requireArchetypeFixture(reader.read({ type: "site", id: seat, state: {}, placement }));
      const { x, y, z } = frame.translation;
      let start = Infinity;
      let end = -Infinity;
      let inner = Infinity;
      let outer = 0;
      for (const { id } of cells(model.model.parts, member)) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
        for (let i = 0; i < mesh.positions.length; i += 3) {
          const along = mesh.positions[i]! - x;
          const dy = mesh.positions[i + 1]! - y;
          const dz = mesh.positions[i + 2]! - z;
          const radial = Math.sqrt(dy * dy + dz * dz);
          start = Math.min(start, along);
          end = Math.max(end, along);
          inner = Math.min(inner, radial);
          outer = Math.max(outer, radial);
        }
      }
      return { start, end, inner, outer };
    };
    const tip = surface(syringe, "capSeat", "needle");
    const closed = surface(cap, "seat", "end");
    const mount = surface(syringe, "capSeat", "hub");
    const wall = surface(cap, "seat", "wall");
    assertNear(closed.start - tip.end, 0.00192, "axial clearance");
    assertNear(wall.inner - mount.outer, 0.00056, "radial clearance");
    assertNear(mount.end - wall.start, 0.0108, "seated hub length");
  });

  test(`starts each ${mode} syringe graduation at the stated barrel position`, () => {
    for (const line of [0.008, 0.02]) {
      const model = compile({
        kind: "syringe", ...REFERENCE.syringe, build: { marks: [-0.2, 0.3], line },
      });
      const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
      for (const [member, start] of [["mark0", -0.014], ["mark1", 0.021]] as const) {
        let low = Infinity;
        let high = -Infinity;
        for (const { id } of cells(model.model.parts, member)) {
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
          for (let i = 0; i < mesh.positions.length; i += 3) {
            low = Math.min(low, mesh.positions[i]!);
            high = Math.max(high, mesh.positions[i]!);
          }
        }
        assertNear(low, start, member);
        assertNear(high, start + line * 0.07, member);
      }
    }
  });

  test(`applies the ${mode} clinical colors and measured masses to every instrument`, () => {
    const instruments = [
      { kind: "stethoscope", ...REFERENCE.stethoscope,
        colors: { tube: "#172433", metal: "#234155", diaphragm: "#445632", tips: "#442211" } },
      { kind: "syringe", ...REFERENCE.syringe,
        colors: { barrel: "#543543", plunger: "#716161", marks: "#776611", hub: "#feeded", needle: "#a34567", seal: "#111213" } },
      { kind: "needleCap", ...REFERENCE.needleCap, colors: { cap: "#313244" } },
      { kind: "medicalThermometer", ...REFERENCE.medicalThermometer,
        colors: { case: "#819122", cover: "#a54323", probe: "#921211", screen: "#435612", key: "#873646" } },
      { kind: "bandageRoll", ...REFERENCE.bandageRoll, colors: { cloth: "#123456" } },
      { kind: "stretcher", ...REFERENCE.stretcher,
        colors: { canvas: "#abcdef", poles: "#121234", spreaders: "#454545", grips: "#323744" } },
    ] as const;
    for (const input of instruments) {
      const mass = input.mass * 1.2;
      const model = compile({ ...input, mass });
      const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(model, { type: "scene" }));
      assert.deepEqual(new Set(scene.materials.map(({ baseColor }) => baseColor.hex)),
        new Set(Object.values(input.colors)), input.kind);
      const paint = new Map(scene.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
      const painted = (color: string, ...members: string[]): void => {
        for (const member of members)
          for (const { id } of cells(model.model.parts, member)) {
            const piece = scene.parts.find((item) => item.id === id);
            assert.ok(piece && piece.material !== null, id);
            assert.equal(paint.get(piece.material), color, id);
          }
      };
      switch (input.kind) {
        case "stethoscope":
          painted(input.colors.tube, "stem", "yoke", "leftArm", "rightArm");
          painted(input.colors.metal, "chest", "chestStem", "leftEarTube", "rightEarTube", "headSpring");
          painted(input.colors.diaphragm, "diaphragm");
          painted(input.colors.tips, "leftEarpiece", "rightEarpiece");
          break;
        case "syringe":
          painted(input.colors.barrel, "barrel", "flange", "shoulder");
          painted(input.colors.plunger, "rod", "rodRib", "thumbRest");
          painted(input.colors.marks, "mark0", "mark1", "mark2", "mark3", "mark4");
          painted(input.colors.hub, "hub");
          painted(input.colors.needle, "needle");
          painted(input.colors.seal, "seal");
          break;
        case "needleCap":
          painted(input.colors.cap, "wall", "end");
          break;
        case "medicalThermometer":
          painted(input.colors.case, "body", "nose");
          painted(input.colors.cover, "cover");
          painted(input.colors.probe, "probe");
          painted(input.colors.screen, "screen");
          painted(input.colors.key, "key");
          break;
        case "bandageRoll":
          painted(input.colors.cloth, "roll", "tail");
          break;
        case "stretcher":
          painted(input.colors.canvas, "canvas", "leftSleeve", "rightSleeve");
          painted(input.colors.poles, "leftPole", "rightPole");
          painted(input.colors.spreaders, "spreaderHead", "spreaderFoot");
          for (const corner of ["leftHead", "rightHead", "leftFoot", "rightFoot"]) {
            painted(input.colors.grips, corner + "HandleGrip");
            painted(input.colors.spreaders, corner + "HandleFoot");
          }
          break;
      }
      assert.ok(model.model.properties);
      assertNear(model.model.properties.mass, mass, input.kind);
    }
  });

  test(`measures the ${mode} bandage bore and outside at full, half and last turn`, () => {
    const model = compile({
      kind: "bandageRoll", diameter: 0.045, coreDiameter: 0.01,
      width: 0.05, tailLength: 0.05, tailThickness: 0.0008, mass: 0.03,
    });
    const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
    const roll = cells(model.model.parts, "roll");
    for (const unwound of [0, 0.5, 1, 0]) {
      // Half the cloth occupies half the annulus. The last turn retains 5% of its radial depth.
      const radius = unwound === 0 ? 0.0225 : unwound === 1 ? 0.005875 : Math.sqrt(0.000265625);
      let inner = Infinity;
      let outer = 0;
      let edge = 0;
      for (const { id } of roll) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: { unwound: [unwound] } }));
        for (let i = 0; i < mesh.positions.length; i += 3) {
          const dy = mesh.positions[i + 1]! - radius - 0.0008;
          const dz = mesh.positions[i + 2]!;
          const r = Math.sqrt(dy * dy + dz * dz);
          inner = Math.min(inner, r);
          outer = Math.max(outer, r);
          edge = Math.max(edge, Math.abs(mesh.positions[i]!));
        }
      }
      assertTriple([inner, outer, edge], [0.005, radius, 0.025], `wound at ${unwound}`);
    }
  });

  test(`measures the ${mode} needle, probe, thermometer case and key`, () => {
    const syringe = compile({
      kind: "syringe", barrelLength: 0.06, barrelDiameter: 0.01, flangeDiameter: 0.02,
      needleLength: 0.013, needleDiameter: 0.0004, stroke: 0.045, mass: 0.01,
    });
    const meter = compile({
      kind: "medicalThermometer", length: 0.13, width: 0.02, thickness: 0.012,
      probeLength: 0.02, probeDiameter: 0.004, buttonSize: 0.009, travel: 0.001, mass: 0.02,
    });
    for (const [model, member, width] of [
      [syringe, "needle", 0.0004], [meter, "probe", 0.004], [meter, "body", 0.02], [meter, "key", 0.009],
    ] as const) {
      const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
      const pieces = cells(model.model.parts, member);
      let low = Infinity;
      let high = -Infinity;
      for (const { id } of pieces) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
        for (let i = 2; i < mesh.positions.length; i += 3) {
          low = Math.min(low, mesh.positions[i]!);
          high = Math.max(high, mesh.positions[i]!);
        }
      }
      assertNear(high - low, width, member);
    }
  });
}

test("draws the stethoscope bell around the stated waist in both high detail assemblies", () => {
  const chest = AutoMovieArchetypeClinicalMedical.BUILDS.stethoscope.chest;
  const settings = {
    kind: "stethoscope",
    ...REFERENCE.stethoscope,
    chestDiameter: 0.04,
    chestThickness: 0.02,
    build: { chest: { ...chest, neck: 0.5, heights: { ...chest.heights, waist: [0.4, 0.6] as const } } },
  } as const;
  for (const instrument of [
    create({ ...settings, detail: "high" }),
    AutoMovieArchetypePart.model("scope", AutoMovieArchetypePart.use(part(settings), { detail: "high" })),
  ]) {
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(instrument));
    const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
    const visible = publication.model.materials.filter(({ opacity }) => opacity !== 0);
    const waist = new Set<number>();
    for (const member of cells(publication.model.parts, "chest")) {
      if (!visible.some(({ id }) => id === member.material)) continue;
      const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: member.id, state: {} }));
      for (let i = 0; i < mesh.positions.length; i += 3) {
        const x = mesh.positions[i]!;
        const y = mesh.positions[i + 1]!;
        const z = mesh.positions[i + 2]! - settings.stemLength;
        for (const height of [0.008, 0.012])
          if (Math.abs(y - height) <= 1e-9 && Math.abs(Math.sqrt(x * x + z * z) - 0.01) <= 1e-9)
            waist.add(height);
      }
    }
    assert.deepEqual(waist, new Set([0.008, 0.012]));
  }
});
