import { AutoMovieCoreConstruction } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { humanBodyPreparationTrunkSource } from "../../body-anatomy/body-preparation/humanBodyPreparationTrunkSource";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanHeadEarPartsOf } from "../head-ear-parts/humanHeadEarPartsOf";
import { humanHeadFeaturesPrepare } from "../head-features/humanHeadFeaturesPrepare";
import { humanHeadTreeLeaf } from "./humanHeadTreeLeaf";
import { humanHeadTreeOf } from "./humanHeadTreeOf";

test.each([M_AVERAGE, F_AVERAGE])("projecting the facial groove anchors onto the original skin leaves them fixed", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const names = ["philtrum", "sulcus.mentolabial"];
  const originals = head.value.originals(names);
  for (const name of names) {
    const attempt = originals.attachments.find((entry) => entry.name === name);
    assert.ok(attempt?.attachment);
    assert.ok(Math.hypot(...attempt.attachment.point.map((v, i) => v - attempt.point[i]!)) < 1e-8, name);
  }
});

test.each([M_AVERAGE, F_AVERAGE, null])("the alae and nostrils retain their original parents", (person) => {
  const params = structuredClone((person ?? M_AVERAGE).params);
  if (person === null) {
    assert.ok(params.body.anatomy.stature !== undefined);
    assert.ok(params.extremities?.hands);
    params.body.anatomy.stature *= 1.02;
    params.extremities.hands.left.handBreadth *= 1.01;
  }
  const head = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
  assert.ok(head.success);
  const names = ["nose.ala.left", "nose.ala.right", "nose.nostril.left", "nose.nostril.right"];
  const originals = head.value.originals(names);
  for (const name of names) {
    const contact = originals.attachments.find((entry) => entry.name === name);
    assert.ok(contact);
    assert.equal(contact.error, null);
    assert.ok(contact.attachment);
  }
});

test.each([M_AVERAGE, F_AVERAGE])("the auricles and orbit cutters join the original guide mass", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const { plan, part } = head.value.source.tapeInvariant;
  const features = [
    ...humanHeadFeaturesPrepare(plan, part).read(["orbit.left", "orbit.right"]),
    ...humanHeadEarPartsOf(plan, part, person.params.head.earPair, head.value.places.ears),
  ];
  const sources = new Map([[part.name, part]]);
  for (const f of features) sources.set(f.part.name, f.part);
  const tree = humanHeadTreeOf({
    massView: humanHeadTreeLeaf(part),
    parts: features.map((feature) => ({
      feature, view: humanHeadTreeLeaf(feature.part), get loft(): never { throw new Error("Unexpected raw loft request"); },
    })),
  });
  const result = AutoMovieCoreConstruction.realize(tree, {
    chord: 0.00005, skin: false, sources,
  });
  assert.deepEqual(result.diagnostics.map((d) => [d.node, d.contract, d.detail.slice(0, 130)]), []);
});

test("the closed brow tape supports independent, reusable ear originals", () => {
  const head = AutoMovieHumanBodyLaw.prepareSources(F_AVERAGE.params).headSource();
  assert.ok(head.success);
  const { tape } = head.value.source.closed();
  assert.ok(Math.abs(tape.path.lengthMm - tape.targetMm) <= 1e-8);
  const left = head.value.originals(["auricle.left"]);
  assert.deepEqual([...left.sources.keys()], [tape.part.name, "auricle.left"]);
  assert.equal(left.sources.get(tape.part.name), tape.part);
  assert.equal(left.lofts.size, 0);
  const both = head.value.originals(["auricle.right", "auricle.left"]);
  assert.equal(both.sources.get("auricle.left"), left.sources.get("auricle.left"));
  assert.ok(both.sources.has("auricle.right"));
  assert.equal(both.sources.size, 3);
  const complete = head.value.originals();
  for (const [name, part] of both.sources) assert.equal(complete.sources.get(name), part);
});

test.each([M_AVERAGE, F_AVERAGE])("the head and neck seat share physical origin derivatives", (person) => {
  const sources = AutoMovieHumanBodyLaw.prepareSources(person.params);
  const head = sources.headSource();
  const neck = sources.neckBoundary();
  assert.ok(head.success && neck.success);
  const seat = neck.value.connection.boundary;
  const jet = head.value.source.guides.axis.jet!(seat.y);
  assert.ok(jet);
  const trunk = humanBodyPreparationTrunkSource(sources);
  assert.ok(trunk.success);
  const body = trunk.value.sources.find((entry) => entry.name === "trunk")!.result.part!;
  const axis = body.axis;
  const mass = head.value.originals(["nose"]).sources.get("head.mass")!;
  const result = AutoMovieCoreConstruction.realize({
    name: "neck",
    root: {
      type: "continue", name: "continue.head.mass.trunk",
      host: humanHeadTreeLeaf(body), hostFace: body.name, hostEnd: "top",
      part: humanHeadTreeLeaf(mass), partFace: mass.name, partEnd: "bottom",
    },
  }, {
    chord: 0.00005, skin: false,
    sources: new Map([[mass.name, mass], [body.name, body]]),
  });
  assert.deepEqual(result.diagnostics, []);
  const other = axis.jet!(seat.y);
  assert.ok(other);
  for (const [a, b] of [
    [jet.value.origin, other.value.origin],
    [jet.first.origin, other.first.origin],
    [jet.second.origin, other.second.origin],
  ] as const)
    for (const [i, x] of a.entries())
      assert.ok(Math.abs(x - b[i]!) <= 32 * Number.EPSILON, `neck origin component ${i}: ${x} vs ${b[i]}`);
});

test.each([M_AVERAGE, F_AVERAGE])("the nasal tip and lips trace closed joins on their material parents", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const names = [
    "nose", "nose.lobule", "nose.ala.left", "nose.ala.right",
    "nose.nostril.left", "nose.nostril.right", "lip.upper", "lip.lower",
  ];
  const originals = head.value.originals(names);
  const tree = humanHeadTreeOf({
    massView: humanHeadTreeLeaf(originals.sources.get("head.mass")!),
    parts: originals.parts.map((feature) => ({
      feature, view: humanHeadTreeLeaf(feature.part), get loft() { return originals.loft(feature.part.name); },
    })),
  });
  const result = AutoMovieCoreConstruction.realize(tree, {
    chord: 0.00005, skin: true, sources: originals.sources,
  });
  assert.deepEqual(result.diagnostics.map((d) => [d.node, d.contract, d.detail.slice(0, 150)]), []);
  for (const name of names)
    assert.ok(result.joins.some((join) => join.name === "blend." + name), name);
});
