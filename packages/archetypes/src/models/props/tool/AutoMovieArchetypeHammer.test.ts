import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OTHER_KIND_REASON } from "../../../executable/cases/internal/OTHER_KIND_REASON";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";

/** An engineer's hammer of authored sizes, but its peen. */
const OWN = {
  length: 0.36,
  gripDiameter: 0.032,
  mass: 0.95,
  headMass: 0.68,
  headHeight: 0.036,
  headWidth: 0.034,
  headSpan: 0.125,
  gripLength: 0.14,
} as const;
const PEEN = 0.055;

/** Every part of each head. */
const HEADS = {
  claw: ["head", "clawLeft", "clawRight"],
  ball: ["head", "neck", "ball"],
  plain: ["head"],
} as const;

describe("AutoMovieArchetypeHammer", (): void => {
  test("spans the head from its face to the end of its claw, its ball or its block", (): void => {
    for (const peen of ["claw", "ball", "plain"] as const) {
      const { publication, model, reader } = prepareStationery(
        AutoMovieArchetypeHammer.create({ ...OWN, peen, ...(peen === "plain" ? {} : { peenLength: PEEN }) }),
      );
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${peen} ${label}: ${actual}, not ${expected}`);
      const span = archetypeExtent(reader, "z", HEADS[peen]);
      same(span.high, 0.5 * OWN.headSpan, "face");
      same(span.low, -0.5 * OWN.headSpan, "back");
      same(archetypeExtent(reader, "y", ["head"]).size, OWN.headHeight, "head's height");
      same(HEADS[peen].reduce((sum, id) => sum + partMass(publication, id), 0), OWN.headMass, "head's mass");
      same(stationerySite(model, "face").frame.translation.z, span.high, "strikes with its front");
      same(stationerySite(model, "grip").length!, OWN.gripLength, "held run");
    }
  });

  test("splits the claw round a nail", (): void => {
    const crossed = crossedFaces(AutoMovieArchetypeHammer.create({ ...OWN, peenLength: PEEN }));
    // Straight down through the arms near their ends, and between them.
    const down = (x: number): number => {
      const at = { x, z: -0.5 * OWN.headSpan + 0.1 * PEEN };
      return crossed(HEADS.claw, { ...at, y: 1.1 * OWN.length }, { ...at, y: 0.7 * OWN.length });
    };
    assert.equal(down(0), 0, "a nail stands between the arms");
    assert.ok(down(0.36 * OWN.headWidth) >= 2, "the left arm");
    assert.ok(down(-0.36 * OWN.headWidth) >= 2, "the right arm");
  });

  test("reports a head as heavy as the hammer, a ball longer than its share and a peen on a plain block", (): void => {
    for (const [change, reason] of [
      [{ headMass: 0.95 }, "Weigh the head without its handle."],
      [{ peen: "ball", peenLength: 0.03 }, "The whole ball stands behind the head."],
      [{ peen: "plain" }, OTHER_KIND_REASON],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeHammer.create({ ...OWN, peenLength: PEEN, ...change }),
        reason,
      );
  });

  test("keeps a cylindrical grip when a draw edit removes the remaining shaft", () => {
    const original = AutoMovieArchetypeHammer.create({
      ...OWN, length: 0.375, headHeight: 0.03125, peenLength: PEEN, detail: "high",
    });
    for (const gripLength of [0.34375, 0.375]) {
      const { model, site, affordance } = prepareArchetype({
        ...original,
        draw: { ...original.draw, fixed: { ...original.draw.fixed, gripLength } },
      });
      assert.equal(affordance("grip").length, 0.34375);
      assert.equal(site("grip").y, 0.171875);
      const handle = model.parts.find(({ id }) => id === "handle");
      assert.ok(handle?.geometry.type === "mesh");
      const { positions } = handle.geometry.mesh;
      const sections = new Map<number, number>();
      for (let index = 0; index < positions.length; index += 3) {
        const y = positions[index + 1]!;
        sections.set(y, Math.max(sections.get(y) ?? 0, positions[index + 2]!));
      }
      assert.ok(sections.size >= 2);
      for (const radius of sections.values()) assert.ok(Math.abs(radius - 0.016) <= 1e-12);
    }
  });

  test("keeps the face and the full grip in high detail and tapers the handle above the grip", (): void => {
    const params = { ...OWN, peenLength: PEEN };
    const high = AutoMovieArchetypeHammer.create({ ...params, detail: "high" });
    assertArchetypeDetail(AutoMovieArchetypeHammer.create({ ...params, detail: "low" }), high);
    const { model, site, affordance } = prepareArchetype(high);
    const mesh = (id: string) => {
      const part = model.parts.find((drawn) => drawn.id === id)!;
      assert.ok(part.geometry.type === "mesh");
      const { positions } = part.geometry.mesh;
      const { translation } = part.transform!;
      return Array.from({ length: positions.length / 3 }, (_, i) => ({
        y: positions[3 * i + 1]! + translation.y,
        z: positions[3 * i + 2]! + translation.z,
      }));
    };
    const face: number = mesh("head").reduce((front, { z }) => Math.max(front, z), 0);
    assert.ok(Math.abs(face - site("face").z) <= 1e-12, "face");
    const grip = affordance("grip");
    const end: number = site("grip").y + grip.length! / 2;
    const sections = new Map<number, number>();
    for (const { y, z } of mesh("handle")) sections.set(y, Math.max(sections.get(y) ?? 0, z));
    assert.ok([...sections.keys()].some((y) => Math.abs(y - end) <= 1e-12), "a section at the grip's end");
    for (const [y, radius] of sections)
      if (y <= end + 1e-12) assert.ok(Math.abs(2 * radius - grip.aperture!) <= 1e-12, "full grip diameter");
      else assert.ok(2 * radius < grip.aperture!, "taper above the grip");
  });
});
