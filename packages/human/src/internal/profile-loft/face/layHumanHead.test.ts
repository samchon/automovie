import assert from "node:assert/strict";

import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanNeck } from "../limb/IHumanNeck";
import type { IHumanHead } from "./IHumanHead";
import { layHumanHead } from "./layHumanHead";
import { measureHumanHead } from "./measureHumanHead";

/** Isolate the skull from trunk preparation with circular sections on the neck axis. */
function fixture(name: "smallWoman" | "averageWoman" | "averageMan") {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const skeleton = humanHeadJointsOf(body, identity);
  const { neck: root, atlas, eyes } = skeleton;
  const radius = body.neckCircumference / (2 * Math.PI);
  const neck: IHumanNeck = {
    at: (place, turn) => [
      radius * M.cos(M.radians(turn)),
      root[1] + (atlas[1] - root[1]) * place / 2,
      root[0] + (atlas[0] - root[0]) * place / 2 + radius * M.sin(M.radians(turn)),
    ],
  };
  const skin = ([forward, up, left]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [left, up, forward];
  return { body, identity, skeleton, neck, joints: {
    leftEye: skin(eyes.left.centre), rightEye: skin(eyes.right.centre), head: skin(skeleton.skull),
  } };
}

test("swapping the fissures preserves the common cheek and orbit and names both missed tapes", () => {
  const { body, identity, skeleton, neck, joints } = fixture("smallWoman");
  const landmarks = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, landmarks.glabella[1], landmarks.glabella[0]];
  const vault = { vertex: joints.head!, opisthocranion: joints.head!, eurion: joints.head! };
  const measure = (left: number, right: number, tape = true, lift = 0) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const eyePair = {
      left: { ...identity.face.eyePair.left, palpebralFissureLength: left },
      right: { ...identity.face.eyePair.right, palpebralFissureLength: right },
    };
    const rest = { ...identity };
    delete rest.bitragionSubnasaleArc;
    const { goals } = measureHumanHead(vault, joints.leftEye, brow, skeleton, {
      ...landmarks, tragion: [landmarks.tragion[0], landmarks.tragion[1] + lift],
    }, neck, body, {
      ...rest, bitragionMentonArc: 1, ...(tape && { bitragionSubnasaleArc: 1000 }), face: { ...identity.face, eyePair },
    }, notes);
    if (lift && tape) assert.ok(notes.some(({ contract, detail }) =>
      contract === "bitragionSubnasaleArc" && detail.includes("estimated profile")));
    assert.deepEqual(notes.filter(({ contract }) => contract.startsWith("bitragion")).map(({ contract }) => contract),
      tape ? ["bitragionMentonArc", "bitragionSubnasaleArc"] : ["bitragionMentonArc"]);
    return goals;
  };
  const a = measure(28, 32);
  const b = measure(32, 28);
  const c = measure(28, 28);
  const untaped = measure(28, 32, false);
  for (const lift of [-500, 500])
    assert.deepEqual(measure(28, 32, true, lift), measure(28, 32, false, lift));
  for (const goals of [a, b, c, untaped]) {
    const { orbitale, subpupil, alarBase } = goals;
    assert.equal(subpupil![0], orbitale![0]);
    assert.ok(Math.abs(subpupil![1] - (orbitale![1] + alarBase![1]) / 2) < 1e-9);
  }
  assert.notEqual(a.cheekbone![2], untaped.cheekbone![2]);
  for (const site of ["zygion", "gonion", "orbitale"] as const)
    assert.deepEqual(a[site], untaped[site]);
  for (const site of ["orbitale", "subpupil", "cheekbone", "orbitSide"] as const) assert.deepEqual(a[site], b[site]);
  assert.equal(a.cheekbone![0] - c.cheekbone![0], 2);
  assert.ok(Math.abs(a.orbitSide![0] - c.orbitSide![0] - 2 * 1.17) < 1e-9);
});

test("the final cheek tape reports only the limits of the surface that was kept", () => {
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  for (const measured of [1000, 800]) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { fit, tragion } = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
      neck, body, { ...identity, bitragionSubnasaleArc: 1000 }, notes, true);
    assert.ok(fit);
    const reports = () => notes.filter(({ contract }) => contract === "bitragionSubnasaleArc");
    assert.deepEqual(reports(), []);
    // An independent section reader can satisfy the same measurement
    // that the support polygon missed, or reach a different limit.
    fit(() => [V.add(tragion, [measured / 2, 0, 0])]);
    const found = reports();
    assert.equal(found.length, measured === 1000 ? 0 : 1);
    if (measured === 800) assert.match(found[0]!.detail, /-200 and -200 mm/);
  }
});

test("the measured cheek bracket reads each limiting skin only once", () => {
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  const { fit, tragion } = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
    neck, body, { ...identity, bitragionSubnasaleArc: 300 }, [], true);
  assert.ok(fit);
  const readings: number[] = [];
  const fitted = fit(({ cheekbone }) => {
    const depth = cheekbone![2];
    assert.ok(!readings.includes(depth));
    readings.push(depth);
    // Set the measured length halfway between the two limiting sections.
    const offset = readings.length === 1 ? -1 :
      2 * (depth - readings[0]!) / (readings[1]! - readings[0]!) - 1;
    return [V.add(tragion, [150 + offset, 0, 0])];
  });
  assert.ok(readings.length >= 3);
  assert.ok(Math.abs(fitted.cheekbone![2] - (readings[0]! + readings[1]!) / 2) < 1e-9);
});

test("exchanging unequal eye spacings leaves the reflected skull unchanged between landmarks", () => {
  const { body, identity, neck, joints } = fixture("averageMan");
  const [, up, forward] = joints.leftEye!;
  const lay = (left: number, right: number) => layHumanHead({
    ...joints, leftEye: [left, up, forward], rightEye: [-right, up, forward],
  }, body, identity, neck, []);
  const first = lay(30, 34);
  const second = lay(34, 30);
  const balanced = lay(32, 32);
  const wide = lay(34, 34);
  // The same two centres exchange sides at a fixed calibration.
  const tilt = (sign: number) => layHumanHead({
    leftEye: [32, up + sign, forward - 2 * sign], rightEye: [-32, up - sign, forward + 2 * sign],
  }, body, identity, neck, []);
  for (const sign of [-1, 1]) assert.deepEqual(tilt(sign).landmarks, balanced.landmarks);
  const axial = (left: number, right: number) => {
    const face = { ...identity.face, eyeGlobe: { left: { axialLength: left }, right: { axialLength: right } } };
    const head = { ...identity, face };
    const { eyes } = humanHeadJointsOf(body, head);
    assert.notEqual(eyes.left.centre[0], eyes.right.centre[0]);
    return layHumanHead({
      leftEye: [32, up, eyes.left.centre[0]], rightEye: [-32, up, eyes.right.centre[0]],
    }, body, head, neck, []);
  };
  const long = axial(22, 26);
  const short = axial(26, 22);
  for (const site of ["nasion", "pronasale", "vertex", "menton", "orbitale"] as const)
    assert.ok(V.norm(V.sub(long.landmarks[site], short.landmarks[site])) < 1e-9, site);
  assert.ok(V.norm(V.sub(long.tragion, short.tragion)) < 1e-9);
  assert.notEqual(first.landmarks.orbitale[0], wide.landmarks.orbitale[0]);
  for (const place of [1.91, 2.03, 2.11, 2.16]) for (const turn of [54, 65, 74, 81]) {
    const point = first.at(place, turn);
    assert.deepEqual(point, second.at(place, turn));
    assert.deepEqual(point, balanced.at(place, turn));
  }
});

test("the lip seam follows the sagittal inclination at the mirror plane", () => {
  const { body, identity, neck, joints } = fixture("averageWoman");
  const head = layHumanHead(joints, body, identity, neck, []);
  const span = 0.5 * identity.height / 220;
  for (const name of ["labraleSuperius", "stomion", "labraleInferius"] as const) {
    const y = head.landmarks[name][1];
    const rise = (head.front(0, y + span) - head.front(0, y - span)) / (2 * span);
    // The side tangents of a smooth reflected graph cancel exactly.
    // A 0.02 slope bound moves a 0.3 mm buried lip seam by 0.006 mm, far below `HUMAN_SKIN_ACCURACY`.
    assert.ok(Math.abs(head.steep(0, y) - Math.sqrt(1 + rise * rise)) < 0.02, name);
  }
});

test("measureHumanHead stops a cheek tape once a limit is within 0.1 mm and bounds throat search reads", () => {
  const { identity, body, joints, skeleton } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  let neckReads = 0;
  let throatReads = 0;
  const { neck } = fixture("averageWoman");
  const countedNeck: IHumanNeck = {
    at: (place, turn) => {
      ++neckReads;
      if (turn === 90) ++throatReads;
      return neck.at(place, turn);
    },
  };
  const { fit, tragion } = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
    countedNeck, body, { ...identity, bitragionSubnasaleArc: 300 }, [], true);
  assert.ok(fit);
  // Throat search (at 90 deg) and jaw-border neck slices reuse bracket endpoints and root samples
  // instead of re-evaluating endpoints and roots (was 400 total reads on this circular neck).
  assert.ok(throatReads <= 22, `expected <= 22 median neck reads, got ${throatReads}`);
  assert.ok(neckReads <= 220, `expected <= 220 total neck reads, got ${neckReads}`);
  let tapeReads = 0;
  // First limit misses 300 mm by 0.05 mm (< 0.1 mm MET): stops immediately without bracketing.
  fit(() => {
    ++tapeReads;
    return [V.add(tragion, [150.025, 0, 0])];
  });
  assert.equal(tapeReads, 1);
});

test.each(["averageWoman", "averageMan"] as const)(
  "the cheek supports of %s meet the stated tape in the plane through both ears and subnasale",
  (name) => {
    const { body, identity, neck, joints, skeleton } = fixture(name);
    delete identity.bitragionSubnasaleArc;
    const tape = (tragion: AutoMovieVector3Tuple, landmarks: Partial<IHumanHead["landmarks"]>): number => {
      const { subnasale, zygion, cheekbone, buccal } = landmarks;
      assert.ok(subnasale && zygion && cheekbone && buccal);
      const normal = V.cross(V.sub(tragion, subnasale), [1, 0, 0]);
      const cut = (from: AutoMovieVector3Tuple, direction: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        V.add(from, V.scale(direction, V.dot(normal, V.sub(subnasale, from)) / V.dot(normal, direction)));
      const side = cut(zygion, [0, 1, 0]);
      const cheek = cut(cheekbone, V.sub(buccal, cheekbone));
      assert.ok(cheek[1] < cheekbone[1] && cheek[1] > buccal[1]);
      return 2 * (V.norm(V.sub(tragion, side)) + V.norm(V.sub(side, cheek)) + V.norm(V.sub(cheek, subnasale)));
    };
    const usual = layHumanHead(joints, body, identity, neck, []);
    const length = tape(usual.tragion, usual.landmarks);
    const places = humanHeadLandmarksOf(body, identity, skeleton);
    for (const scale of [0.99, 1.01]) {
      const arc = length * scale;
      // Check the support polygon before fitting the skin between its
      // vertices. A taut tape on that skin does not follow its chords.
      const support = measureHumanHead(usual.landmarks, joints.leftEye, usual.landmarks.glabella,
        skeleton, places, neck, body, { ...identity, bitragionSubnasaleArc: arc }, []);
      assert.ok(Math.abs(tape(support.tragion, support.goals) - arc) < 0.1);
      const fitted = layHumanHead(joints, body, { ...identity, bitragionSubnasaleArc: arc }, neck, []);
      // Interpolation of the unchanged support still accumulates roundoff.
      assert.ok(V.norm(V.sub(fitted.landmarks.zygion, usual.landmarks.zygion)) < 1e-9);
    }
  },
);

test.each(["averageWoman", "averageMan"] as const)(
  "the mapped cheek of %s supports the tape between the landmarks",
  (name) => {
    const { body, identity, neck, joints } = fixture(name);
    delete identity.bitragionSubnasaleArc;
    // Intersect twice as many meridians, from the midline out. In the
    // tape plane a stretched string can only turn toward the ear.
    const length = ({ at, tragion, landmarks: { subnasale } }: IHumanHead) => {
      const [rise, depth] = [tragion[1] - subnasale[1], subnasale[2] - tragion[2]];
      const points: [number, number][] = [[0, 0]];
      for (let k = 1; k <= 73; ++k) {
        const turn = 90 - k * 1.25;
        const plane = (p: number) => {
          const [, y, z] = at(p, turn);
          return depth * (y - subnasale[1]) + rise * (z - subnasale[2]);
        };
        const [x, , z] = k === 73 ? tragion : at(M.bracketedRoot(plane, 1.56, 2.4, 1e-7), turn);
        if (k < 73 && z <= tragion[2]) continue;
        const d = (subnasale[2] - z) * M.hypot(rise, depth) / depth;
        while (points.length >= 2) {
          const [a, b] = points.at(-2)!;
          const [c, e] = points.at(-1)!;
          if ((c - a) * (d - e) > (e - b) * (x - c)) break;
          points.pop();
        }
        points.push([x, d]);
      }
      return 2 * points.slice(1).reduce((sum, [x, d], i) =>
        sum + M.hypot(x - points[i]![0], d - points[i]![1]), 0);
    };
    const usual = length(layHumanHead(joints, body, identity, neck, []));
    for (const share of [0.99, 1.01]) {
      const arc = usual * share;
      const fitted = layHumanHead(joints, body, { ...identity, bitragionSubnasaleArc: arc }, neck, []);
      const read = length(fitted);
      assert.ok(Math.abs(read - arc) < 0.1, `${read} mm over the cheek for ${arc} mm`);
    }
  },
);

test.each(["smallWoman", "largeMan"] as const)(
  "each cranial lookup builds its own search grid only at first use on %s",
  (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const identity: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params, measures);
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
    const original: IHumanLimbForm.ISwelling = HUMAN_HEAD_FORM.swellings.mastoid!;
    let sections: number = 0;
    const form: IHumanLimbForm = {
      ...HUMAN_HEAD_FORM,
      swellings: {
        ...HUMAN_HEAD_FORM.swellings,
        mastoid: { ...original, get place(): number {
          ++sections;
          return original.place;
        } },
      },
    };
    const neck = layHumanTestNeck(joints, measures, identity);
    const head: IHumanHead = layHumanHead(joints, measures, identity, neck, [], form);
    const control: IHumanHead = layHumanHead(joints, measures, identity, neck, []);
    assert.deepEqual(head.landmarks, control.landmarks);
    const [left, height] = control.landmarks.labraleSuperius;
    const [, up, ahead] = control.tragion;
    function work(read: () => number, expected: number): number {
      const before: number = sections;
      assert.equal(read(), expected);
      return sections - before;
    }
    function front(): number { return head.front(left, height); }
    function side(): number { return head.side(up, ahead); }
    const lip: number = control.front(left, height);
    const ear: number = control.side(up, ahead);
    const first: number[] = [work(front, lip), work(side, ear)];
    const again: number[] = [work(front, lip), work(side, ear)];
    const repeated: number[] = [work(front, lip), work(side, ear)];
    assert.deepEqual(repeated, again);
    // The same Newton search revisits the same trial sections. At most the
    // last section of the preceding lookup can still be current.
    assert.ok(first.every((count, i) => count > again[i]! + 1), JSON.stringify({ first, again }));
  },
);
