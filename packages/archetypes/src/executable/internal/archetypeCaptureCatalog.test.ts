import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeBin } from "../../architecture/AutoMovieArchetypeBin";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import type { IArchetypeCaptureMember } from "./capture-subjects/IArchetypeCaptureMember";

for (const [name, create] of Object.entries(archetypeCaptureCatalog()))
  test(`${name} members publish an acoustic class at their first displayed second`, (): void => {
    const subject = create();
    assert(subject.members.length > 0, name);
    for (const member of subject.members) {
      const sample = member.at(0);
      assert.notEqual(sample.archetype.acoustic, undefined, `${name}/${member.name}`);
    }
  });

test("stock seats sound as their struck surfaces and homogeneous bins as their materials", (): void => {
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "dining" }).acoustic, "wood");
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "sofa" }).acoustic, "soft");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "wheelieBin" }).acoustic, "plastic");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "dumpster" }).acoustic, "metal");
});

test("frames the full ship deck on its own rather than at the vehicles' scale", (): void => {
  const catalog: ReturnType<typeof archetypeCaptureCatalog> =
    archetypeCaptureCatalog();
  assert.deepEqual(
    catalog.deck!().members.map(
      (member: IArchetypeCaptureMember): string => member.name,
    ),
    ["deck"],
  );
  assert.ok(
    catalog.vehicles!().members.every(
      (member: IArchetypeCaptureMember): boolean => member.name !== "deck",
    ),
  );
});
