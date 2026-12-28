import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { drawHumanHead } from "../../profile-loft/face/drawHumanHead";
import { layHumanFace } from "../../profile-loft/face/layHumanFace";
import { HUMAN_HEAD_SITES } from "../../profile-loft/limb/HUMAN_HEAD_SITES";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "./layHumanTestNeck";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { deriveHumanJawRig } from "../../skin-rig/deriveHumanJawRig";
import { prepareHumanLipContact } from "../../skin-rig/prepareHumanLipContact";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";

/** Measured chin sections and paired contact rims for comparing rigid and distributed jaw motion. */
export function drawHumanTestChin(name: "averageWoman" | "averageMan") {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const face = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  const { mouth, faceLandmarks } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
  const { rows, places } = drawHumanHead(face.head, face.lids, face.mouth);
  const { menton, sublabiale } = HUMAN_HEAD_SITES.landmarks;
  const chin = rows.filter((_, i) => places![i]! >= menton.place && places![i]! <= sublabiale.place);
  const points: AutoMovieVector3Tuple[] = [];
  const indices: number[] = [];
  const count = Math.floor(mouth.width / 3);
  assert.ok(chin.length > 1 && count >= 3);
  const extent = count + 1;
  for (let k = -extent; k <= extent; ++k) {
    const left = Math.abs(k * 3);
    for (const [j, row] of chin.entries()) {
      let i = row.length / 2;
      while (i > 0 && row[i - 1]![0] < left) --i;
      assert.ok(i > 0);
      const [x, y, z] = row[i]!;
      const [u, v, w] = row[i - 1]!;
      const t = (left - x) / (u - x);
      const d = points.length;
      points.push([(z + t * (w - z)) / 1000, (y + t * (v - y)) / 1000, k * 0.003]);
      if (k > -extent && j > 0) {
        const c = d - chin.length;
        indices.push(c - 1, c, d - 1, d - 1, c, d);
      }
    }
  }
  const size = points.length;
  // The actual contact line sets both the lip path and the distance
  // over which its influence on the chin fades. Give each rim its
  // measured height without the tessellation noise of a sealed mesh.
  const sides = new Int8Array(size + 66);
  for (let i = -16; i <= 16; ++i) {
    const [y, x] = face.mouth.contact(Math.abs(i) / 16);
    sides.set([1, -1], points.length);
    for (let j = 0; j < 2; ++j) points.push([x / 1000, y / 1000, i * mouth.width / 16000]);
  }
  const positions = points.flat();
  const jaw = deriveHumanJawRig(mouth, identity);
  const open = jaw.channels.find(({ channel }) => channel === "jawOpen")!;
  const contact = prepareHumanLipContact(positions, sides, mouth);
  function contour(height: (i: number) => number, right: (i: number) => number) {
    const samples = Array.from({ length: count + 1 }, (_, k) => chin.map((_, j) => {
      // Intersect the posed strip again in case a lateral turn
      // reaches the uppermost stations of the chin.
      let i = extent * chin.length + j;
      const z = 0.003 * k;
      while (i < size && right(i) < z) i += chin.length;
      assert.ok(i < size);
      const a = i - chin.length;
      const t = (z - right(a)) / (right(i) - right(a));
      const y = height(a) + t * (height(i) - height(a));
      assert.ok(Number.isFinite(y));
      return { height: y, a, i, t };
    }).reduce((low, next) => next.height < low.height ? next : low));
    const profile = samples.map((sample) => sample.height);
    // A 10 mm round turns at most 17 degrees over 3 mm. Keep the
    // rigid-control limit of 0.1 mm for a second low point.
    const slopes = profile.slice(1).map((h, i) => AutoMovieGeometryMath.atan2(h - profile[i]!, 3));
    const turns = slopes.slice(1).map((a, i) => (a - slopes[i]!) * 180 / Math.PI);
    return { profile, turns, samples };
  }
  return { mouth, faceLandmarks, points, positions, sides, jaw, open, contact, indices, contour };
}
