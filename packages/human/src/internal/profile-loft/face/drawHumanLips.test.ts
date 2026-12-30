import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../limb/prepareHumanBodyDrawing";
import { readHumanJoint } from "../readHumanJoint";
import type { IHumanMouth } from "./IHumanMouth";
import { drawHumanFace } from "./drawHumanFace";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanOpenings } from "./drawHumanOpenings";
import { floorHumanChin } from "./floorHumanChin";
import { layHumanFace } from "./layHumanFace";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

test.each([0.18, 0.95])("both lips share each contact and one corner for a slit of half height %f mm", (cut): void => {
  const half: number = 25;
  const breadth: number = 10;
  const middle = (side: number): number => 1400 - 2 * side * side;
  const depth = (x: number, y: number): number => 120 - x / 4 + (y - 1400) / 5;
  let contacts: number = 0;
  const borders: string[] = [];
  let queries: number = 0;
  let corners: number = 0;
  const mouth: IHumanMouth = {
    half, breadth, middle, lap: 4, under: 2,
    beside: () => 0,
    border: (side, name) => {
      borders.push(name + side);
      return [middle(side) + (name === "upper" ? 6 : -8) * (1 - side), 117 - side];
    },
    contact: (side) => {
      ++contacts;
      return [middle(side), depth(half * side, middle(side)) - 2];
    },
    slit: { cut, open: { from: 0.2, to: 0.8 }, front: () => 121, behind: () => 100 },
  };
  const { rows, start, end, detail } = drawHumanLips({
    front: (x, y) => {
      ++queries;
      if (x === half && y === middle(1)) ++corners;
      return depth(x, y);
    },
    steep: () => 1,
  }, mouth);
  assert.equal(detail, Math.max(0.35, Math.min(0.5, cut / 1.8)));
  assert.equal(rows.length, 31);
  assert.equal(contacts, 13);
  // Twelve exposed columns and one corner per lip, plus the upper
  // arch anchor. The centre and the four end extensions share reads.
  assert.equal(borders.length, new Set(borders).size);
  assert.equal(borders.length, 27);
  assert.equal(corners, 1);
  // The first ten sections of each lip use their border directly.
  // With the taller cut, the upper red at 89% is already thinner than
  // the required wall and has to be extended on the skin.
  assert.equal(queries, cut === 0.18 ? 178 : 179);
  for (let i: number = 15; i < rows.length; ++i) {
    const row = rows[i]!;
    if (i > 15) assert.deepEqual(rows[30 - i], row.map(([x, y, z]) => [-x, y, z]));
    const [x, y, z] = row[12]!;
    if (i === 15) {
      assert.deepEqual(row[5], [0, 1406, 117]);
      assert.deepEqual(row[19], [0, 1392, 117]);
    }
    const side: number = Math.min(1, x / half);
    assert.equal(y, middle(side));
    const t: number = Math.max(0, Math.min(1, (x - half) / mouth.lap));
    assert.equal(z, depth(x, y) - 2 * (1 - t * t * (3 - 2 * t)));
    assert.ok(row[11]![1] > y && row[13]![1] < y);
  }
  assert.deepEqual(start, [-end![0], end![1], end![2]]);
  assert.equal(end![0], half + breadth);
  assert.equal(end![1], middle(1));
});

test("physical lip rows stay invariant across finer and coarser sampling details with local refinement", (): void => {
  const half: number = 25;
  const breadth: number = 10;
  const middle = (side: number): number => 1400 - 2 * side * side;
  const depth = (x: number, y: number): number => 120 - x / 4 + (y - 1400) / 5;
  const head = { front: depth, steep: () => 1 };
  const mouth: IHumanMouth = {
    half, breadth, middle, lap: 4, under: 2,
    beside: () => 0,
    border: (side, name) => [middle(side) + (name === "upper" ? 6 : -8) * (1 - side), 117 - side],
    contact: (side) => [middle(side), depth(half * side, middle(side)) - 2],
    slit: { cut: 0.95, open: { from: 0.2, to: 0.8 }, front: () => 121, behind: () => 100 },
  };
  const nominal = drawHumanLips(head, mouth);
  const fineNotes: IAutoMovieConstructionDiagnostic[] = [];
  const fine = drawHumanLips(head, mouth, 0.25, (note) => fineNotes.push(note));
  const coarseNotes: IAutoMovieConstructionDiagnostic[] = [];
  const coarse = drawHumanLips(head, mouth, 0.9, (note) => coarseNotes.push(note));
  assert.equal(nominal.detail, 0.5);
  assert.equal(fine.detail, 0.25);
  assert.deepEqual(fineNotes, []);
  // Physical coordinates remain identical across every sampling cell size.
  assert.deepEqual(fine.rows, nominal.rows);
  assert.deepEqual(fine.start, nominal.start);
  assert.deepEqual(fine.end, nominal.end);
  assert.deepEqual(coarse.rows, nominal.rows);
  assert.deepEqual(coarse.start, nominal.start);
  assert.deepEqual(coarse.end, nominal.end);
  // Overly coarse sampling refines locally to preserve corner vermilion resolution and reports the override.
  assert.equal(coarse.detail, 0.5);
  assert.equal(coarseNotes.length, 1);
  assert.equal(coarseNotes[0]!.contract, "lip corner vermilion resolved by the sampling grid");
});

test("the average man's central lip has one wall from skin to lining at the lost component", (): void => {
  const measures = humanBodyAnatomyResolve(M_AVERAGE_PARAMETERS);
  const joints = humanCanonicalJointsOf(M_AVERAGE_PARAMETERS);
  const identity = humanHeadAnatomyResolve(M_AVERAGE_PARAMETERS, measures);
  const face = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  const { head, lids, mouth } = face;
  const { dentition } = identity.face.mouth;
  const oral = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, dentition);
  const sketch = drawHumanLips(head, mouth);
  const lips = AutoMovieGeometryLoftAssembly.prepareDistance(sketch);
  const carrier = drawHumanHead(head, lids, mouth);
  const skull = AutoMovieGeometryLoftAssembly.prepareDistance(carrier);
  const cutter = drawHumanLipSlit(mouth, dentition?.upperLipThickness);
  const slit = AutoMovieGeometryLoftAssembly.prepareDistance(cutter);
  const lining = sketchHumanOralLining(oral.mouth, HUMAN_SKIN_ACCURACY);
  const sac = AutoMovieGeometryLoftAssembly.prepareDistance(lining);
  const assembly = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["head", "lips", "lipSlit", "mouth.sac"]))!;
  const { tree, mirror } = composeHumanSkin(assembly, {
    head: carrier, lips: sketch, lipSlit: cutter, "mouth.sac": lining,
    lids: { ...drawHumanLids(head, lids[0]), half: lids[0].half[0] },
  });
  const joined = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  // The rear turn of the slit runs into the vestibule. A gap even at
  // the first station on either side can leave an island at the join.
  const middle: number = (cutter.rows.length - 1) / 2;
  for (const row of cutter.rows.slice(middle - 1, middle + 2)) {
    const rear = row[row.length / 2]!;
    const overlap: number = -sac(rear);
    assert.ok(overlap > cutter.detail, JSON.stringify({
      rear, overlap, cell: cutter.detail, contact: mouth.contact(Math.abs(rear[0]) / mouth.half),
      site: [lips, skull, slit, sac].map((read) => read([2.6, 1571.8, 160])),
    }));
  }
  // Read the actual blended field as well as the four unblended solids.
  // Sample across the roof at one and two cells above the open slit,
  // including half-cell offsets near the first turn on either side.
  for (const row of cutter.rows.slice(middle - 1, middle + 2)) {
    const [left, up, ahead] = row[4]!;
    for (const dx of [-0.5, 0, 0.5]) for (const dy of [1, 1.5, 2, 2.5]) {
      const x = left + dx * sketch.detail;
      const y = up + dy * sketch.detail;
      const spans: number[] = [];
      let inside = false;
      const step = sketch.detail / 4;
      const from = row[row.length / 2]![2] - cutter.detail;
      const to = row[0]![2] + cutter.detail;
      for (let z = from; z <= to; z += step) {
        const next = joined([x, y, z]) < 0;
        if (next !== inside) spans.push(z);
        inside = next;
      }
      const site: AutoMovieVector3Tuple = [x, y, ahead];
      assert.ok(spans.length === 2 && spans[1]! - spans[0]! > 2 * sketch.detail, JSON.stringify({
        site, from, to, spans, distances: [lips, skull, slit, sac, joined].map((read) => read(site)),
      }));
    }
  }
  // The whole figure also lost a component at the midline. In a box
  // extending a cell to each side every region of skin or air reaches
  // the boundary, even next to the curved tip of a cut.
  const centre: AutoMovieVector3Tuple = [0, 1569.9, 166.1];
  const step = Math.min(sketch.detail, cutter.detail) / 4;
  assertConnected(centre, step, 4, joined, [lips, skull, slit, sac]);
  // A small component was discarded here in the average man's head. Check
  // both sides across one cell and sample each half cell along the ray.
  for (const x of [-2.6, 2.6])
    for (const y of [1571.8, 1571.8 - sketch.detail, 1571.8 + sketch.detail]) {
      const site: AutoMovieVector3Tuple = [x, y, 160];
      const distances = (p: AutoMovieVector3Tuple): number[] => [lips(p), skull(p), slit(p), sac(p)];
      const spans: number[] = [];
      let inside: boolean = false;
      for (let j: number = -32; j <= 32; ++j) {
        const z: number = site[2] + j * sketch.detail / 2;
        const [lip, bone, cut, lining] = distances([x, y, z]);
        const skin: boolean = Math.min(lip!, bone!) < 0 && Math.min(cut!, lining!) > 0;
        if (skin && !inside) spans.push(z);
        inside = skin;
      }
      assert.equal(spans.length, 1, JSON.stringify({
        site, spans, lipsSkullSlitLining: distances(site), contact: mouth.contact(Math.abs(x) / mouth.half),
        lower: mouth.border(Math.abs(x) / mouth.half, "lower"), upper: mouth.border(Math.abs(x) / mouth.half, "upper"),
      }));
    }
});

test("the cheek and lining of the average woman leave no enclosed sliver beside the lower lip", () => {
  // Use the same head on its real neck as the mesh that dropped two
  // components. Keep the lids in the union. Removing them changes the
  // composition even though they are far from the site of the failure.
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const { tube, neck } = layHumanTrunk(
    joints, measures, [], undefined, floorHumanChin(readHumanJoint(joints, "leftEye"), measures, identity),
  );
  const face = drawHumanFace(joints, measures, identity, neck, []);
  const oral = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
  const head = prepareHumanBodyDrawing(measures).head(tube, face.sketches.head!);
  const lining = sketchHumanOralLining(oral.mouth, HUMAN_SKIN_ACCURACY);
  const sketches = { ...face.sketches, head, "mouth.sac": lining };
  const { lips, lipSlit } = face.sketches;
  const centre: AutoMovieVector3Tuple = [14.5, 1436.5, 134.5];
  const step = Math.min(lips!.detail, lipSlit!.detail) / 4;
  const parts = [lips!, head, lipSlit!, lining].map((sketch) => AutoMovieGeometryLoftAssembly.prepareDistance(sketch));
  // Follow the actual end of the lower skin as well as the historical
  // site. The wall turns inward here, one station before the backing
  // of the lip. It must stay inside the carrier and outside either cut.
  const rim = lips!.rows.map((row) => row.at(-4)!).filter(([x]) => x >= 0 && x <= face.mouth.half);
  assert.ok(rim.length > 3);
  const locations = rim.map((point) => ({
    point, head: parts[1]!(point), slit: parts[2]!(point), lining: parts[3]!(point),
  }));
  assert.deepEqual(locations.filter(({ head, slit, lining }) => head >= 0 || slit <= 0 || lining <= 0), []);
  for (const cuts of [["lipSlit"], ["lipSlit", "mouth.sac"]]) {
    const selected = new Set(["head", "lips", "lids", ...cuts]);
    const { tree, mirror } = composeHumanSkin(keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, selected)!, sketches);
    const joined = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
    // The omission is reported at a vertex of the missing piece,
    // not its centre. Include another half cell beyond its full span.
    assertConnected(centre, step, 6, joined, parts);
  }
});

/** A discarded island or cavity has samples of one sign cut off from the boundary of the box. */
function assertConnected(
  centre: AutoMovieVector3Tuple, step: number, half: number,
  joined: (point: AutoMovieVector3Tuple) => number,
  parts: readonly ((point: AutoMovieVector3Tuple) => number)[],
): void {
  const offsets = Array.from({ length: 2 * half + 1 }, (_, i) => i - half);
  const width = offsets.length;
  const samples: AutoMovieVector3Tuple[] = [];
  const boundary: number[] = [];
  for (const i of offsets) for (const j of offsets) for (const k of offsets) {
    if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) === half) boundary.push(samples.length);
    samples.push([centre[0] + step * i, centre[1] + step * j, centre[2] + step * k]);
  }
  const signed = samples.map(joined);
  const reached = new Set(boundary);
  for (const v of reached) for (const jump of [1, width, width * width]) {
    const index = Math.floor(v / jump) % width;
    for (const direction of [-1, 1]) {
      if (index + direction < 0 || index + direction >= width) continue;
      const next = v + direction * jump;
      if ((signed[v]! < 0) === (signed[next]! < 0)) reached.add(next);
    }
  }
  const trapped = samples.flatMap((point, v) => reached.has(v) ? [] : [{
    point, joined: signed[v], parts: parts.map((read) => read(point)),
  }]);
  assert.deepEqual(trapped, []);
}

test("drawHumanOpenings resolves the mouth cut width on lips across builds without moving physical lip rows", (): void => {
  for (const name of ["averageWoman", "averageMan", "child"] as const) {
    const params = HUMAN_TEST_PEOPLE[name].params;
    const measures = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const identity = humanHeadAnatomyResolve(params, measures);
    const face = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
    const headSketch = drawHumanHead(face.head, face.lids, face.mouth);
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const sketches = drawHumanOpenings(headSketch, face, identity, notes);
    const baseline = drawHumanLips(face.head, face.mouth);
    const lips = sketches.lips!;
    // Physical lip rows stay bit-for-bit identical while cell size resolves the 0.4/25 mouth cut.
    assert.deepEqual(lips.rows, baseline.rows, name);
    assert.deepEqual(lips.start, baseline.start, name);
    assert.deepEqual(lips.end, baseline.end, name);
    assert.ok(lips.detail <= (0.4 / 25) * lips.half! + 1e-12, `${name}: ${lips.detail} vs ${(0.4 / 25) * lips.half!}`);
    const composed = composeHumanSkin(
      keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["head", "lips", "lids", "lipSlit", "mouth.sac"]))!,
      { ...sketches, "mouth.sac": sketches.lipSlit! },
    );
    assert.deepEqual(
      composed.notes.filter((n) => n.node === "lips"),
      [],
      `${name}: ${JSON.stringify(composed.notes)}`,
    );
  }
});
