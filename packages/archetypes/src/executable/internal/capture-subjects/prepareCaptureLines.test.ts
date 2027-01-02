import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeResistanceBand } from "../../../templates/gym/AutoMovieArchetypeResistanceBand";
import { archetypeFamilyCompiler } from "../../cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../cases/internal/GYM_INPUTS";
import { subjects } from "../../subjects";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import { prepareCaptureLines } from "./prepareCaptureLines";
import { sameCaptureGeometry } from "./sameCaptureGeometry";

/** A band drawn out by 0.3 m: two lines run between two rigid bends. */
function drawnBand(): Required<IArchetypeCaptureMember> {
  const { publication, reader } = prepareArchetype(
    AutoMovieArchetypeResistanceBand.part({ ...GYM_INPUTS.resistanceBand.loop }),
  );
  const pose = requireArchetypeFixture(reader.read({ type: "pose", state: { "drawn:stretch": [0.3] } }));
  const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "scene" }));
  return { name: "band", scene, publication, pose, affordances: pose.affordances };
}

test("draws the posed lines without moving the rest bindings", () => {
  const member = drawnBand();
  const { scene, pose } = member;
  const changed = scene.parts.filter((part, i) => !sameCaptureGeometry([part], [pose.parts[i]!]));
  assert.deepEqual(new Set(changed.map(({ id }) => id)), new Set(["drawn:runLower", "drawn:runUpper"]));
  const placed = prepareCaptureLines(member);
  assert.ok(sameCaptureGeometry(placed.parts, pose.parts));
  for (const [i, part] of placed.parts.entries()) {
    assert.equal(part.transform, scene.parts[i]!.transform);
    if (!changed.includes(scene.parts[i]!)) assert.equal(part, scene.parts[i]);
  }
});

test("a posed subject binds its detached rest geometry before moving the parts", async () => {
  const name = "hairTie-stretched";
  const frame = await subjects()[name]!.create();
  try {
    assert.ok(frame.scene.getObjectByName(name));
    assert.ok(frame.inspectPlaced);
  } finally {
    frame.dispose();
  }
});

test("the posed line exception refuses rigid edits, physical cords and incomplete bindings", () => {
  const member = drawnBand();
  const { scene, pose, publication } = member;
  const error = /requires fixed geometry/;
  assert.equal(prepareCaptureLines({ ...member, pose: undefined }), scene);
  assert.throws(() => prepareCaptureLines({ ...member, publication: undefined }), error);
  const matter = { stretch: null, bend: 0, twist: 0, damping: 0, source: "Inextensible test cord" };
  const spans = publication.model.spans.map((span) => span.id === "drawn:runLower" ? { ...span, matter } : span);
  assert.throws(() => prepareCaptureLines({
    ...member,
    publication: { ...publication, model: { ...publication.model, spans } },
  }), error);
  const geometry = pose.parts.find(({ id }) => id === "drawn:runLower")!.geometry;
  // A bend is published as several convex cells, each a part of its own.
  const rigid = pose.parts.find(({ id }) => !publication.model.spans.some((span) => span.id === id))!;
  const edits = {
    "a missing part": pose.parts.slice(1),
    "parts in another order": [...pose.parts].reverse(),
    "a rigid part of another form": pose.parts.map((part) => part === rigid ? { ...part, geometry } : part),
    "a line under another name": pose.parts.map((part) => part.id === "drawn:runLower" ? { ...part, id: "new" } : part),
  };
  for (const [name, parts] of Object.entries(edits))
    assert.throws(() => prepareCaptureLines({ ...member, pose: { ...pose, parts } }), error, name);
});
