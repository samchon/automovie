import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeBin } from "../../architecture/AutoMovieArchetypeBin";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";

test("each capture member publishes an acoustic class at its first displayed second", (): void => {
  const catalog = archetypeCaptureCatalog();
  const subjects = Object.entries(catalog);
  assert(subjects.length > 0);
  for (const [name, subject] of subjects) {
    assert(subject.members.length > 0, name);
    for (const member of subject.members) {
      const sample = member.at(0);
      assert.notEqual(sample.archetype.acoustic, undefined, `${name}/${member.name}`);
    }
  }
});

test("stock seats sound as their struck surfaces and homogeneous bins as their materials", (): void => {
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "dining" }).acoustic, "wood");
  assert.equal(AutoMovieArchetypeSeat.create({ kind: "sofa" }).acoustic, "soft");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "wheelieBin" }).acoustic, "plastic");
  assert.equal(AutoMovieArchetypeBin.create({ kind: "dumpster" }).acoustic, "metal");
});
