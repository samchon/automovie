import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../cases/internal/archetypeFamilyCompiler";
import { listArchetypeFamilies } from "../cases/internal/listArchetypeFamilies";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import { archetypeCaptureDetails } from "./archetypeCaptureDetails";

const catalog = archetypeCaptureCatalog();
const families = listArchetypeFamilies();

test("every family that draws a profile offers its detailed capture", () => {
  const originals = Object.keys(families).map((name) => name.replace("/", "-"));
  assert.deepEqual(Object.keys(catalog).slice(0, originals.length), originals);
  for (const [name, family] of Object.entries(families)) {
    if (!family.create({ detail: "high" }, 1).drawings?.length) continue;
    assert.ok(catalog[`${name.replace("/", "-")}-detail-high`], name);
  }
  assert.equal(catalog["AutoMovieArchetypeLight-candle-detail-high"], undefined);
});

test.each(Object.entries(archetypeCaptureDetails(families)))(
  "%s changes the drawn surface in the same pose",
  (name, specimen) => {
    const high = `${name}-detail-high`;
    assert.ok(specimen.create({ detail: "high" }).drawings?.length);
    const read = (key: string) => {
      const { members, faults } = catalog[key]!(archetypeFamilyCompiler.model);
      assert.deepEqual(faults, []);
      assert.deepEqual(members.map((member) => member.name), [key]);
      const { scene, pose, affordances } = members[0]!;
      const frames = (pose ?? scene).parts.map(({ geometry: _geometry, ...part }) => part);
      return { frames, affordances, drawn: scene.parts.map(({ geometry }) => geometry) };
    };
    const original = read(name);
    const detailed = read(high);
    assert.deepEqual(detailed.frames, original.frames);
    assert.deepEqual(detailed.affordances, original.affordances);
    assert.notDeepEqual(detailed.drawn, original.drawn);
  },
);

test("a case is drawn in the state it poses, and a family at rest", (): void => {
  for (const [name, posed] of [
    ["seat-office-swivel", true],
    ["seat-office-rest", false],
    ["AutoMovieArchetypeDoor-lever", false],
  ] as const) {
    const { members, faults } = catalog[name]!(archetypeFamilyCompiler.model);
    assert.deepEqual(faults, [], name);
    assert.deepEqual(
      members.map((member) => [member.name, member.pose !== undefined]),
      [[name, posed]],
    );
  }
});

test.each(Object.entries(archetypeCaptureBreakage()))(
  "%s stands beside its pieces",
  (_name, create): void => {
    const { members, faults } = create(archetypeFamilyCompiler.model);
    assert.deepEqual(faults, []);
    assert.equal(members[0]!.name, "intact");
    assert.ok(members.some(({ name }) => name.startsWith("fragment-")));
  },
);
