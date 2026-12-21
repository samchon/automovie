import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanEyelid } from "../../../generation/head/eye/AutoMovieHumanEyelid";
import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { humanBodyPreparationTrunkSource } from "../../body-anatomy/body-preparation/humanBodyPreparationTrunkSource";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanEyelidRule } from "../eyelid/humanEyelidRule";
import { humanHeadEarPartsOf } from "../head-ear-parts/humanHeadEarPartsOf";
import { humanHeadFeaturesPrepare } from "../head-features/humanHeadFeaturesPrepare";
import { HUMAN_HEAD_INNER_PARTS_INSET } from "../head-inner-parts/HUMAN_HEAD_INNER_PARTS_INSET";
import { humanHeadMassPartFrontAt } from "../head-mass-part/humanHeadMassPartFrontAt";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadTreeLeaf } from "./humanHeadTreeLeaf";
import { humanHeadTreeOf } from "./humanHeadTreeOf";

test("the dorsal section reaches the tip overlap and the chin fold is wider than its depth", () => {
  const head = AutoMovieHumanBodyLaw.prepareSources(M_AVERAGE.params).headSource();
  assert.ok(head.success);
  const named = head.value.originals(["nose", "sulcus.mentolabial"]);
  const { plan } = head.value.source.tapeInvariant;
  const nose = named.sources.get("nose")!;
  const tip = nose.front.positive.knots.find((k) => k.station === plan.tip)!;
  const difference: number = plan.landmarks.pronasale[0] - nose.axis.at(plan.tip).origin[0] - tip.value;
  const fold = named.parts.find((p) => p.part.name === "sulcus.mentolabial")!;
  assert.ok(difference > 0 && difference <= HUMAN_HEAD_INNER_PARTS_INSET &&
    fold.size.height < fold.size.halfExtent, JSON.stringify({ difference, fold: fold.size }));
});

test.each([M_AVERAGE, F_AVERAGE])("the fold apex lies at the prescribed normal depth from the lower lip crest to the chin", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const originals = head.value.originals(["lip.lower", "sulcus.mentolabial"]);
  const { plan } = head.value.source.tapeInvariant;
  const lip = originals.sources.get("lip.lower")!;
  const frame = lip.axis.at(0);
  const relief: number = lip.side.positive.knots.find((k) => k.station === 0)!.value;
  const fold = originals.sources.get("sulcus.mentolabial")!;
  const apex = fold.axis.at(fold.stations.at(-1)!).origin;
  const [x, y] = plan.landmarks.pogonion;
  const dx: number = frame.origin[0] + relief * frame.v[0] - x;
  const dy: number = frame.origin[1] + relief * frame.v[1] - y;
  const depth: number = (dx * (apex[1] - y) - dy * (apex[0] - x)) / Math.hypot(dx, dy);
  const prior = HUMAN_HEAD_PRIOR_PRIOR.profile;
  // The source coordinates are in millimetres, before tessellation.
  assert.ok(Math.abs(depth - prior.sulcus * plan.faceHeight / prior.unit) < 1e-8, String(depth));
});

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

test.each([M_AVERAGE, F_AVERAGE])("facial grooves turn into the skin at least as gradually as a parabola", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const originals = head.value.originals(["philtrum", "sulcus.mentolabial"]);
  for (const feature of originals.parts) {
    if (feature.join !== "diff") continue;
    const knots = feature.part.side.positive.knots;
    const upper: number = knots.findIndex(({ station }) => station > feature.contact);
    assert.ok(upper > 0);
    const a = knots[upper - 1]!;
    const b = knots[upper]!;
    // For a parabola, squared width is linear in distance to the pole.
    // A flatter outer edge sheds more squared width per unit depth.
    const loss: number = (a.value ** 2 - b.value ** 2) / (b.station - a.station);
    const parabolic: number = a.value ** 2 / (knots.at(-1)!.station - a.station);
    assert.ok(loss >= parabolic, JSON.stringify({ name: feature.part.name, loss, parabolic }));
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
  const result = AutoMovieGeometryConstruction.realize(tree, {
    chord: 0.00005, skin: false, sources,
  });
  assert.deepEqual(result.diagnostics.map((d) => [d.node, d.contract, d.detail.slice(0, 130)]), []);
});

test.each([M_AVERAGE, F_AVERAGE])("the orbital wall follows the seated eyes through to the brow", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const { plan, part } = head.value.source.closed().tape;
  const eye = head.value.eyes[0]!;
  const z: number = Math.abs(eye.centre[2]);
  const wall: number = humanHeadMassPartFrontAt(part, plan.nasion, z);
  const target: number = eye.centre[0] + eye.radius + humanEyelidRule.upper;
  // The exterior brow should not run forward faster than it rises.
  const g: number = plan.landmarks.glabella[1];
  const rise: number = (plan.vertex - g) / 4;
  const lateral: number = 2 * z;
  const run: number = humanHeadMassPartFrontAt(part, g + rise, lateral) -
    humanHeadMassPartFrontAt(part, g, lateral);
  assert.ok(Math.abs(wall - target) < 1e-8 && run < rise, JSON.stringify({ wall, target, run, rise }));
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
  const result = AutoMovieGeometryConstruction.realize({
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

test.each([M_AVERAGE, F_AVERAGE])("the facial grooves clear both vermilion joins", (person) => {
  const head = AutoMovieHumanBodyLaw.prepareSources(person.params).headSource();
  assert.ok(head.success);
  const names = ["lip.upper", "lip.lower", "philtrum", "sulcus.mentolabial"];
  const originals = head.value.originals(names);
  const tree = humanHeadTreeOf({
    massView: humanHeadTreeLeaf(originals.sources.get("head.mass")!),
    parts: originals.parts.map((feature) => ({
      feature, view: humanHeadTreeLeaf(feature.part), get loft() { return originals.loft(feature.part.name); },
    })),
  });
  const result = AutoMovieGeometryConstruction.realize(tree, {
    chord: 0.00005, skin: true, sources: originals.sources,
  });
  assert.deepEqual(result.diagnostics.map((d) => [d.node, d.contract, d.detail.slice(0, 150)]), []);
  for (const name of names)
    assert.ok(result.joins.some((join) => join.name === "blend." + name), name);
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
  const result = AutoMovieGeometryConstruction.realize(tree, {
    chord: 0.00005, skin: true, sources: originals.sources,
  });
  assert.deepEqual(result.diagnostics.map((d) => [d.node, d.contract, d.detail.slice(0, 150)]), []);
  for (const name of names)
    assert.ok(result.joins.some((join) => join.name === "blend." + name), name);

  // Measure the realized host cuts in the frontal plane. A complete trace
  // can still consume the medial lid before the opening is even cut.
  const mass = result.surfaces.find((surface) => surface.name === "head.mass")!;
  const cuts = result.body.faces.find((face) => face.chain === mass.name)!.cycles;
  assert.ok(cuts.length > 0);
  assert.ok(mass.point);
  const boundaries = cuts.map((cut) => cut.chart.map(([station, phase]) => {
    const point = mass.point!(station, phase);
    assert.ok(point.success);
    return point.value;
  }));
  const plan = head.value.source.tapeInvariant.plan;
  for (const eye of head.value.eyes) {
    const aperture = AutoMovieHumanHeadEyeMargin.margin(
      plan, HUMAN_HEAD_PRIOR_PRIOR.face, eye, plan[eye.side], eye.side === "left" ? 1 : -1,
    );
    const { columns } = AutoMovieHumanEyelid.columns(aperture, eye);
    let nearest: number = Infinity;
    for (const boundary of boundaries) {
      for (const [i, start] of boundary.entries()) {
        const end = boundary[(i + 1) % boundary.length]!;
        const dy: number = end[1] - start[1];
        const dz: number = end[2] - start[2];
        const squared: number = dy ** 2 + dz ** 2;
        for (const { contact } of columns) {
          const y: number = contact[1] - start[1];
          const z: number = contact[2] - start[2];
          const t: number = squared === 0 ? 0 : Math.max(0, Math.min(1, (y * dy + z * dz) / squared));
          nearest = Math.min(nearest, (y - t * dy) ** 2 + (z - t * dz) ** 2);
        }
      }
    }
    assert.ok(Number.isFinite(nearest) && nearest >= AutoMovieHumanEyelid.rule.band ** 2,
      `${eye.side} lid has only ${Math.sqrt(nearest)} mm of host skin`);
  }
});
