import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../cases/internal/archetypeFamilyCompiler";
import { subjects } from "../../subjects";
import { archetypeCaptureCatalog } from "../archetypeCaptureCatalog";
import { prepareCaptureLines } from "./prepareCaptureLines";
import { sameCaptureGeometry } from "./sameCaptureGeometry";

for (const name of ["AutoMovieArchetypeEquid-raised", "AutoMovieArchetypeEquid-lowered-detail-high"])
  test(`${name} draws the posed lines without moving the rest bindings`, async () => {
    const { members, faults } = archetypeCaptureCatalog()[name]!(archetypeFamilyCompiler.model);
    assert.deepEqual(faults, []);
    const { scene, pose, publication } = members[0]!;
    assert.ok(pose && publication);
    const lines = new Set(publication.model.spans.map((span) => span.id));
    const changes = scene.parts.filter((part, i) => !sameCaptureGeometry([part], [pose.parts[i]!]));
    const changed = changes.map(({ id }) => id).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
    assert.deepEqual(changed, ["lead", "rein-left", "rein-right"]);
    for (const part of changes) assert.ok(lines.has(part.id));
    const placed = prepareCaptureLines(members[0]!);
    assert.ok(sameCaptureGeometry(placed.parts, pose.parts));
    assert.ok(!sameCaptureGeometry(scene.parts, pose.parts));
    for (const [i, part] of placed.parts.entries()) {
      assert.equal(part.transform, scene.parts[i]!.transform);
      if (!lines.has(part.id)) assert.equal(part, scene.parts[i]);
    }
    const frame = await subjects()[name]!.create();
    try {
      assert.ok(frame.scene.getObjectByName(name));
      assert.ok(frame.inspectPlaced);
    } finally {
      frame.dispose();
    }
  });

test("the posed line exception refuses rigid edits, physical cords and incomplete bindings", () => {
  const { members } = archetypeCaptureCatalog()["AutoMovieArchetypeEquid-raised"]!(archetypeFamilyCompiler.model);
  const member = members[0]!;
  const { scene, pose, publication } = member;
  assert.ok(pose && publication);
  const error = /requires fixed geometry/;
  assert.equal(prepareCaptureLines({ ...member, pose: undefined }), scene);
  assert.throws(() => prepareCaptureLines({ ...member, publication: undefined }), error);
  const matter = { stretch: null, bend: 0, twist: 0, damping: 0, source: "Inextensible test cord" };
  const spans = publication.model.spans.map((span) => span.id === "rein-left" ? { ...span, matter } : span);
  assert.throws(() => prepareCaptureLines({
    ...member,
    publication: { ...publication, model: { ...publication.model, spans } },
  }), error);
  const geometry = pose.parts.find(({ id }) => id === "rein-left")!.geometry;
  for (const parts of [
    pose.parts.slice(1),
    [...pose.parts].reverse(),
    pose.parts.map((part) => part.id === "neck" ? { ...part, geometry } : part),
    pose.parts.map((part) => part.id === "rein-left" ? { ...part, id: "new" } : part),
  ]) assert.throws(() => prepareCaptureLines({ ...member, pose: { ...pose, parts } }), error);
});
