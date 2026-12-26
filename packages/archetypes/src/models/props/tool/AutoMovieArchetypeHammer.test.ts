import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** The reference hammer, and an engineer's hammer of authored sizes. */
const HAMMERS: readonly AutoMovieArchetypeHammer.IParams[] = [
  { ...TOOL_INPUTS.hammer },
  {
    length: 0.36,
    gripDiameter: 0.032,
    mass: 0.95,
    headMass: 0.68,
    headHeight: 0.036,
    headWidth: 0.034,
    headSpan: 0.125,
    peenLength: 0.055,
    gripLength: 0.14,
  },
];

/** Every part of each head. */
const HEADS = {
  claw: ["head", "clawLeft", "clawRight"],
  ball: ["head", "neck", "ball"],
  plain: ["head"],
} as const;

describe("AutoMovieArchetypeHammer", (): void => {
  test("spans the head from its face to the end of its claw, its ball or its block", (): void => {
    for (const hammer of HAMMERS)
      for (const peen of ["claw", "ball", "plain"] as const) {
        const { peenLength, ...rest } = hammer;
        const params = peen === "plain" ? rest : hammer;
        const { publication, model, reader } = prepareStationery(
          AutoMovieArchetypeHammer.create({ ...params, peen }),
        );
        const { length, headSpan, headHeight, headMass, mass } = model.dimensions;
        const span = archetypeExtent(reader, "z", HEADS[peen]);
        assert.ok(Math.abs(span.size - headSpan!) <= 1e-9, `${peen} span`);
        assert.ok(Math.abs(span.high + span.low) <= 1e-9, `${peen} across the shaft`);
        assert.ok(
          Math.abs(archetypeExtent(reader, "y", ["head"]).size - headHeight!) <= 1e-9,
        );
        assert.ok(Math.abs(archetypeExtent(reader, "y").high - length!) <= 1e-9);
        const parts = HEADS[peen].reduce((sum, id) => sum + partMass(publication, id), 0);
        assert.ok(Math.abs(parts - headMass!) <= 1e-9, `${peen} head's mass`);
        assert.ok(Math.abs(model.properties!.mass - mass!) <= 1e-9);
        assert.ok(
          Math.abs(stationerySite(model, "face").frame.translation.z - span.high) <= 1e-9,
          `${peen} strikes with its front`,
        );
        const grip = stationerySite(model, "grip");
        assert.ok(Math.abs(grip.length! - (hammer.gripLength ?? 0.12)) <= 1e-9);
      }
  });

  test("splits the claw round a nail and leaves the ball whole", (): void => {
    for (const hammer of HAMMERS) {
      const claw = AutoMovieArchetypeHammer.create(hammer);
      const { model } = prepareStationery(claw);
      const { length, headHeight, headWidth, headSpan, peenLength } = model.dimensions;
      const middle: number = length! - 0.5 * headHeight!;
      // Straight down through the arms near their ends, and between them.
      const z: number = -0.5 * headSpan! + 0.1 * peenLength!;
      const down = (x: number, parts: readonly string[], create = claw): number =>
        crossedFaces(create)(
          parts,
          { x, y: middle + headHeight!, z },
          { x, y: middle - 2 * headHeight!, z },
        );
      assert.equal(down(0, HEADS.claw), 0, "a nail stands between the arms");
      assert.ok(down(0.36 * headWidth!, HEADS.claw) >= 2, "the left arm");
      assert.ok(down(-0.36 * headWidth!, HEADS.claw) >= 2, "the right arm");
      assert.equal(
        down(0, HEADS.ball, AutoMovieArchetypeHammer.create({ ...hammer, peen: "ball" })),
        2,
        "the ball",
      );
    }
  });

  test("reports a head heavier than the hammer, a claw as long as the head and a ball longer than its share", (): void => {
    const [, own] = HAMMERS;
    for (const [change, reason] of [
      [{ headMass: 0.95 }, "without its handle"],
      [{ peenLength: 0.125 }, "striking block is a part"],
      [{ peen: "ball", peenLength: 0.03 }, "whole ball stands behind"],
      [{ peen: "plain" }, "Unknown"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeHammer.create({ ...own!, ...change }),
      );
      const faults = requireDrawnFaults(faulty, reason);
      if (reason !== "Unknown")
        assert.ok(
          faults.some((error) => error.reason.includes(reason)),
          `${reason}: ${faults.map((error) => error.reason).join("; ")}`,
        );
    }
  });
});

for (const peen of ["claw", "ball", "plain"] as const)
  test(`high detail keeps the ${peen} hammer's face and grip aligned`, () => {
    const create = AutoMovieArchetypeHammer.create;
    const builds = [...HAMMERS, { ...HAMMERS[0]!, gripLength: 0.4 }];
    for (const [i, hammer] of builds.entries()) {
      const { peenLength, ...rest } = hammer;
      const params = peen === "plain" ? { ...rest, peen } : { ...hammer, peen };
      const low = create({ ...params, detail: "low" }, i + 3);
      const high = create({ ...params, detail: "high" }, i + 3);
      assert.deepEqual(create(params, i + 3), low);
      assertArchetypeDetail(low, high);
      const { model, site, affordance } = prepareArchetype(high);
      const head = model.parts.find(({ id }) => id === "head")!;
      assert.ok(head.geometry.type === "mesh");
      const p = head.geometry.mesh.positions;
      let face = 0;
      for (let j = 2; j < p.length; j += 3) face = Math.max(face, p[j]!);
      assert.ok(Math.abs(face + head.transform!.translation.z - site("face").z) <= 1e-12);
      const grip = affordance("grip");
      const handle = model.parts.find(({ id }) => id === "handle")!;
      assert.ok(handle.geometry.type === "mesh");
      const end = site("grip").y + grip.length! / 2;
      const q = handle.geometry.mesh.positions;
      const sections = new Map<number, number>();
      for (let j = 0; j < q.length; j += 3) {
        const y = q[j + 1]! + handle.transform!.translation.y;
        sections.set(y, Math.max(sections.get(y) ?? 0, q[j + 2]!));
      }
      assert.ok([...sections.keys()].some((y) => Math.abs(y - end) <= 1e-12));
      for (const [y, radius] of sections)
        if (y <= end + 1e-12)
          assert.ok(Math.abs(2 * radius - grip.aperture!) <= 1e-12, "full grip diameter");
        else assert.ok(2 * radius < grip.aperture!, "taper above the grip");
    }
  });
