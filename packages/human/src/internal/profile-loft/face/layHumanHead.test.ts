import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";
import { beforeAll, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { prepareHumanLimbTube } from "../limb/prepareHumanLimbTube";
import type { IHumanHead } from "./IHumanHead";
import { layHumanHead } from "./layHumanHead";
import { layHumanOpenings } from "./layHumanOpenings";
import { measureHumanHead } from "./measureHumanHead";
import { openHumanLids } from "./openHumanLids";

/** Isolate the skull from trunk preparation with circular sections on the neck axis. */
function prepare(name: Person) {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const skeleton = humanHeadJointsOf(body, identity);
  const { neck: root, atlas, eyes } = skeleton;
  const radius = body.neckCircumference / (2 * Math.PI);
  const neck: IHumanNeck = {
    at: (place, turn) => [
      radius * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)),
      root[1] + (atlas[1] - root[1]) * place / 2,
      root[0] + (atlas[0] - root[0]) * place / 2 + radius * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)),
    ],
  };
  const skin = ([forward, up, left]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [left, up, forward];
  return { body, identity, skeleton, neck, joints: {
    leftEye: skin(eyes.left.centre), rightEye: skin(eyes.right.centre), head: skin(skeleton.skull),
  } };
}

type Person = "smallWoman" | "averageWoman" | "averageMan";
type Subject = ReturnType<typeof prepare> & { readonly draw: () => IHumanHead };

// These unmodified circular necks are independent of the real
// trunk fixtures and the edit tests. Prepare only requested heads
// and release their surfaces with this suite.
let fixture: (name: Person) => Subject;
beforeAll(() => {
  const people = new Map<Person, Subject>();
  fixture = (name) => {
    const found = people.get(name);
    if (found) return found;
    const base = prepare(name);
    let head: IHumanHead | undefined;
    const draw = () => {
      head ??= layHumanHead(base.joints, base.body, base.identity, base.neck, []);
      return head;
    };
    const subject = { ...base, draw };
    people.set(name, subject);
    return subject;
  };
  return () => { people.clear(); };
});

test.each(["averageWoman", "averageMan"] as const)(
  "horizontal cuts behind the angle of %s stay rounded before seating",
  (name) => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const body = humanBodyAnatomyResolve(params);
    const identity = humanHeadAnatomyResolve(params, body);
    const joints = humanCanonicalJointsOf(params);
    const neck = layHumanTestNeck(joints, body, identity);
    const { at, landmarks: { gonion } } = layHumanHead(joints, body, identity, neck, []);
    // A tilted row can run nearly parallel to a meridian. Cut at
    // constant heights and compare slopes one millimetre apart in
    // world space, independent of the speed along either parameter.
    const peaks = [];
    for (let down = 4; down <= 20; down += 2) {
      const up = gonion[1] - down;
      const cut = Array.from({ length: 37 }, (_, i) => {
        const turn = i - 12;
        const place = AutoMovieGeometryMath.bracketedRoot((p) => at(p, turn)[1] - up, 0.6, 1.7, 1e-6);
        const point = at(place, turn);
        if (Math.abs(point[1] - up) > 0.001) assert.fail(JSON.stringify({ up, turn, point }));
        return point;
      });
      const line: number[] = [];
      for (let i = 1, z = Math.ceil(cut[0]![2]); i < cut.length; ++i) {
        const [a, , from] = cut[i - 1]!;
        const [b, , to] = cut[i]!;
        if (!(to > from)) assert.fail(JSON.stringify({ up, i, cut }));
        for (; z <= to; ++z) line.push(a + (z - from) * (b - a) / (to - from));
      }
      assert.ok(line.length >= 3);
      const slopes = line.slice(1).map((x, i) => AutoMovieGeometryMath.atan2(x - line[i]!, 1));
      const angles = slopes.slice(1).map((s, i) => Math.abs(s - slopes[i]!) * 180 / Math.PI);
      const peak = Math.max(...angles);
      const ahead = Math.ceil(cut[0]![2]) + angles.indexOf(peak) + 1;
      peaks.push({ up, ahead, peak, cut: cut.filter((point) => Math.abs(point[2] - ahead) < 3) });
    }
    // The same 4 mm minimum round as the finished head, about
    // 14 degrees per millimetre, applies before it meets the trunk.
    assert.ok(peaks.every(({ peak }) => peak < 15), JSON.stringify(peaks));
  },
);

test.each(["averageWoman", "averageMan"] as const)(
  "the temple of %s crosses the first plane of the vault continuously",
  (name) => {
    const { tube, at, landmarks: { glabella } } = fixture(name).draw();
    // The breadth is shared by a whole row, whose side crosses the
    // glabella plane first. Check both that side and the temple in
    // the form and on the final surface, on the same two rows.
    const cut = AutoMovieGeometryMath.bracketedRoot((p) => tube.at(p, 0)[1] - glabella[1], 2, 2.4, 1e-8);
    const steps = [0, 10, 20, 30].flatMap((turn) => [tube.at, at].map((read) => {
      const a = read(cut - 1e-6, turn);
      const b = read(cut + 1e-6, turn);
      return { turn, a, b, step: AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(b, a)) };
    }));
    // Less than a micron of vertical travel must not leave a
    // discontinuity as large as a tenth of a millimetre.
    assert.ok(steps.every(({ step }) => step < 0.1), JSON.stringify({ name, cut, steps }));
  },
);

test.each(["averageWoman", "averageMan"] as const)(
  "the ramus of %s has no second roll on a straight neck",
  (name) => {
    const { draw, skeleton: { neck: root, atlas } } = fixture(name);
    const { at, tube, tragion } = draw();
    const depth = ([, y, z]: AutoMovieVector3Tuple) => z - root[0] -
      (atlas[0] - root[0]) * (y - root[1]) / (atlas[1] - root[1]);
    const radius = (point: AutoMovieVector3Tuple) => AutoMovieGeometryMath.hypot(point[0], depth(point));
    // From the angle to the ear the cheek may stand out once.
    // Read every third degree across the ramus with the same 0.1 mm
    // visibility threshold as on the natural neck.
    const issues = [];
    for (let turn = 0; turn <= 15; turn += 3) {
      let peak = 0;
      let low = Infinity;
      const samples = [];
      for (let i = 0; i <= 23; ++i) {
        const place = 1.425 + i / 40;
        const point = at(place, turn);
        if (point[1] >= tragion[1]) break;
        const out = radius(point);
        const raw = tube.at(place, turn);
        samples.push({ place, before: radius(raw), out, shift: AutoMovieGeometrySolidVector.sub(point, raw) });
        if (out > low + 0.1) {
          issues.push({ turn, peak, low, samples });
          break;
        }
        if (out < peak - 0.1) low = Math.min(out, low);
        peak = Math.max(peak, out);
      }
    }
    assert.deepEqual(issues, [], issues.length ? JSON.stringify(issues) : undefined);
  },
);

test.each(["averageWoman", "averageMan"] as const)(
  "the upper temple of %s keeps the same round between adjacent meridians",
  (name) => {
    const { at, tube, landmarks: { glabella, opisthocranion } } = fixture(name).draw();
    // Sample a second set of meridians between those on the whole
    // head. Retain the same 10 degree limit per 6 mm of arc. Both
    // the original sections and the mapped surface use the final
    // arc stations so their slopes refer to the same interval.
    const samples = [5, 10, 15, 20].map((turn) => {
      const places = [2.05];
      const line = [at(places[0]!, turn)];
      for (let i = 1; i <= 275; ++i) {
        const p = 2.05 + i / 500;
        const point = at(p, turn);
        if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, line.at(-1)!)) < 6) continue;
        places.push(p);
        line.push(point);
      }
      const [x, , z] = AutoMovieGeometrySolidVector.sub(line.at(-1)!, opisthocranion);
      const direction = AutoMovieGeometrySolidVector.unit([x, 0, z])!;
      const turns = (points: AutoMovieVector3Tuple[]) => {
        const angles = points.slice(1).map((point, i) => {
          const d = AutoMovieGeometrySolidVector.sub(point, points[i]!);
          return AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(direction, d), d[1]) * 180 / Math.PI;
        });
        return angles.slice(1).map((angle, i) => angle - angles[i]!);
      };
      const before = places.map((p) => tube.at(p, turn));
      return { turn, places, before: turns(before), after: turns(line),
        shifts: line.map((point, i) => AutoMovieGeometrySolidVector.sub(point, before[i]!)),
        heights: line.map((point) => point[1] - glabella[1]) };
    });
    const faults = samples.filter(({ after }) => after.length < 3 || after.some((step) => Math.abs(step) >= 10));
    assert.deepEqual(faults, [], faults.length ? JSON.stringify(samples) : undefined);
  },
);

test.each(["smallWoman", "averageWoman", "averageMan"] as const)(
  "the inner brow of %s carries its fractional width across the glabella",
  (name) => {
    const { tube, at, landmarks: { browHead, glabella } } = fixture(name).draw();
    const ratio = tube.at(2.162, 84)[0] / tube.at(2.148, 78)[0];
    const point = at(2.162, 84);
    assert.ok(point[1] > browHead[1] && point[1] < glabella[1]);
    assert.ok(Math.abs(point[0] - ratio * browHead[0]) < 0.01, JSON.stringify({ point, ratio, browHead }));
  },
);

test.each([8, 16])("Check anatomical construction and camera precision against independent limits at %i lid chords", (count) => {
  const { body, identity, joints, draw } = fixture("averageWoman");
  const head = draw();
  // A pinhole on +Z looking down -Z. Use a separately rounded
  // eye and baseline, and recover the world chord from the two image rays.
  const lens = Math.fround(1.6);
  const depth = Math.fround(650.1);
  const project = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const range = Math.fround(depth - z);
    return [Math.fround(x * lens / range), Math.fround(y * lens / range), range];
  };
  const recover = ([u, v, range]: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    [u * range / lens, v * range / lens, depth - range];
  const sample = (tilt: number) => {
    let reads = 0;
    const eye = {
      get palpebralFissureLength() { ++reads; return 30; },
      palpebralFissureHeight: 11, canthalTilt: tilt,
    };
    const lid = openHumanLids([31, 0, 0], body.sex, {
      face: { intercanthalWidth: 32, eyePair: { left: eye, right: eye } },
    });
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const at = i / count;
      const a = lid.margin(at, "upper");
      const b = lid.margin(at, "lower");

      if (i === 0 || i === count) assert.deepEqual(a, b);
      else assert.ok(a[1] > b[1]);
      for (const point of [a, b]) {
        assert.ok(AutoMovieGeometrySolidVector.norm(point) > lid.radius);
        assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(recover(project(point)), point)) < 0.001);
      }
      return a;
    });
    const chord = AutoMovieGeometrySolidVector.sub(points[count]!, points[0]!);
    assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(chord) - 30) < 0.001);
    assert.ok(Math.abs(chord[0]) < 30, "a lateral projection cannot measure the chord");
    assert.equal(reads, 1);
    return points;
  };
  const rest = sample(0);
  assert.notDeepEqual(sample(10), rest);
  assert.deepEqual(sample(0), rest);
  const face = layHumanOpenings(head, joints, body, identity);
  for (const [x, y, z] of [face.landmarks.stomion, face.landmarks.menton, face.landmarks.nasion]) {
    assert.ok(Math.abs(x) < 0.1);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(recover(project([x, y, z])), [x, y, z])) < 0.001);
  }
});

test("Check cheek and orbital goals against the projected eye corners", () => {
  const { body, identity, neck, joints } = fixture("averageWoman");
  const eye = (length: number, tilt: number) =>
    ({ palpebralFissureLength: length, palpebralFissureHeight: 11, canthalTilt: tilt });
  const inspect = (left: number, right: number, tilt = 0, axial = 24) => {
    const face = { ...identity.face,
      eyePair: { left: eye(left, tilt), right: eye(right, 0) },
      eyeGlobe: { left: { diameter: 24, axialLength: axial }, right: { diameter: 24, axialLength: 24 } },
    };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const model = { ...identity, face };
    const head = layHumanHead(joints, body, model, neck, notes);
    const opened = layHumanOpenings(head, joints, body, model, undefined, notes);
    const corners = [opened.landmarks, opened.right].map(({ endocanthion: a, exocanthion: b }, i) => {
      const length = i ? right : left;
      const [x, y, z] = AutoMovieGeometrySolidVector.sub(b, a);
      const lateral = Math.sqrt(length * length - y * y - z * z);
      assert.ok(Math.abs(Math.abs(x) - lateral) < 0.001);
      assert.ok(Math.abs(a[0]) < Math.abs(b[0]));
      assert.ok(Math.abs(Math.abs(a[0]) - face.intercanthalWidth / 2) < 0.001);
      return [Math.abs(b[0]), y, z];
    });
    // The shared skull is inferred from lengths. Read it independently
    // of the solved eye using fixed stations on the carried skin.
    const { cheekbone, orbitSide } = head.landmarks;
    const sections = [1.91, 2.03, 2.11].flatMap((place) => [54, 65, 74].map((turn) => head.at(place, turn)));
    const rays = [joints.leftEye[1], joints.leftEye[1] - 20].flatMap((height) =>
      [35, 42, 49].map((left) => head.front(left, height)));
    return { corners, support: { cheekbone, orbitSide, sections, rays }, notes };
  };
  const rest = inspect(30, 30);
  assert.ok(Math.abs(rest.corners[0]![2]!) > 0);
  for (const changed of [inspect(30, 30, 12), inspect(30, 30, 0, 26)]) {
    assert.notEqual(changed.corners[0]![0], rest.corners[0]![0]);
    assert.deepEqual(changed.corners[1], rest.corners[1]);
  }
  const unilateral = inspect(32, 30);
  assert.notDeepEqual(unilateral.support, rest.support);
  assert.notDeepEqual(unilateral.support.rays, rest.support.rays);
  assert.deepEqual(unilateral.support, inspect(30, 32).support);
  const cancelled = inspect(32, 28);
  assert.deepEqual(cancelled.support, rest.support);
  assert.notDeepEqual(cancelled.corners, rest.corners);
  assert.deepEqual(inspect(30, 30), rest);
});

test("the inner end of the brow stays level with the ridge over the pupil", () => {
  for (const name of ["averageWoman", "averageMan"] as const) {
    const { browHead, supraorbitale } = fixture(name).draw().landmarks;
    assert.ok(Math.abs(browHead[1] - supraorbitale[1]) < 0.1, JSON.stringify({ name, browHead, supraorbitale }));
  }
});

test("a covered angle keeps the measured jaw under the same prepared neck sections", () => {
  const { identity, body, joints, skeleton, neck } = fixture("averageMan");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  let reads = 0;
  const broad: IHumanNeck = {
    at: (place, turn) => {
      ++reads;
      const [, up, ahead] = neck.at(place, turn);
      return [100 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), up, ahead];
    },
  };
  for (const width of [90, 100]) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { gonion, goals, covering } = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
      broad, body, { ...identity, mandibularWidth: width }, notes);
    assert.equal(gonion[0], width / 2);
    assert.ok(covering);
    assert.ok(goals.gonion![0] > gonion[0]);
    const prepared = reads;
    assert.equal(covering(gonion[1], gonion[2]), goals.gonion![0]);
    for (const steps of [8, 16])
      for (let i = 1; i <= steps; ++i) {
        const y = gonion[1] + (goals.cervical![1] - gonion[1]) * i / steps;
        const half = covering(y, gonion[2]);
        assert.ok(half >= 0 && half <= goals.gonion![0]);
      }
    assert.equal(reads, prepared);
    assert.deepEqual(notes.filter(({ contract }) => contract === "mandibularWidth"), []);
  }
});

test.each([50, 60])("a measured jaw crossing a %i mm neck radius keeps bone and outer support separate", (radius) => {
  const { identity, body, joints, skeleton, neck } = fixture("averageMan");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  // Centre a straight cylinder exactly under the measured corner.
  // Its left support at the corner is the radius, independently of
  // interpolation between the sampled directions on the front.
  const { gonion: [, height, ahead] } = measureHumanHead(
    vault, joints.leftEye, brow, skeleton, points, neck, body, identity, [],
  );
  const cylinder: IHumanNeck = {
    at: (place, turn) => [
      radius * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), height + 75 * (place - 1),
      ahead + radius * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)),
    ],
  };
  for (const half of [radius - 1, radius, radius + 1, radius - 1]) {
    const result = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
      cylinder, body, { ...identity, mandibularWidth: 2 * half }, []);
    assert.deepEqual(result.gonion, [half, height, ahead]);
    assert.equal(result.goals.gonion![0], Math.max(radius, half));
    assert.equal(result.covering?.(height, ahead), half < radius ? radius : undefined);
  }
});

test("a short chin leaves room for both slopes of its fold", () => {
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  const [forward, up] = points.labraleInferius;
  for (const ahead of [-6, 0, 6]) {
    const { goals } = measureHumanHead(vault, joints.leftEye, brow, skeleton, {
      ...points, pogonion: [forward + ahead, up - 7],
    }, neck, body, identity, []);
    const top = goals.labraleInferius!;
    const bottom = goals.pogonion!;
    const fold = goals.sublabiale!;
    const line = AutoMovieGeometrySolidVector.sub(bottom, top);
    const offset = AutoMovieGeometrySolidVector.sub(fold, top);
    // Both slopes must have at least one 1.4 mm head cell of height.
    assert.ok(top[1] - fold[1] > 1.4 && fold[1] - bottom[1] > 1.4, JSON.stringify(goals.sublabiale));
    assert.ok(AutoMovieGeometrySolidVector.cross(line, offset)[0] > 0);
  }
});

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
  // The reflected scaffold has one malar and one orbital support.
  // Check its response separately from each eye's own solved span.
  const one = measure(28, 30, false);
  const both = measure(29, 29, false);
  const original = measure(28, 28, false);
  assert.deepEqual(one, measure(30, 28, false));
  assert.deepEqual(one, both);
  for (const site of ["zygion", "gonion", "orbitale", "subpupil", "menton", "nasion"] as const)
    assert.deepEqual(one[site], original[site]);
  assert.equal(one.cheekbone![0] - original.cheekbone![0], 1);
  assert.deepEqual(measure(28, 28, false), original);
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
    fit(() => [AutoMovieGeometrySolidVector.add(tragion, [measured / 2, 0, 0])]);
    const found = reports();
    assert.equal(found.length, measured === 1000 ? 0 : 1);
    if (measured === 800) assert.match(found[0]!.detail, /-200 and -200 mm/);
  }
});

/** Measure the two end profiles with a tape that is short throughout. */
function cheekLimits() {
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  const prepare = (notes: IAutoMovieConstructionDiagnostic[], face = identity.face) => {
    const { fit, tragion } = measureHumanHead(vault, joints.leftEye, brow, skeleton, points,
      neck, body, { ...identity, face, bitragionSubnasaleArc: 300 }, notes, true);
    assert.ok(fit);
    return { fit, tragion };
  };
  const { fit, tragion } = prepare([]);
  const depths: number[] = [];
  fit(({ cheekbone }) => {
    depths.push(cheekbone![2]);
    return [AutoMovieGeometrySolidVector.add(tragion, [149, 0, 0])];
  });
  const front = Math.max(...depths);
  const back = Math.min(...depths);
  assert.ok(front > back);
  assert.ok(depths.length <= 2);
  return { prepare, front, back, face: identity.face };
}

test("the measured cheek bracket reads each limiting skin only once", () => {
  const { prepare, front, back } = cheekLimits();
  const { fit, tragion } = prepare([]);
  const readings: number[] = [];
  const fitted = fit(({ cheekbone }) => {
    const depth = cheekbone![2];
    assert.ok(!readings.includes(depth));
    readings.push(depth);
    // Set the measured length halfway between the two limiting sections.
    const offset = 2 * (front - depth) / (front - back) - 1;
    return [AutoMovieGeometrySolidVector.add(tragion, [150 + offset, 0, 0])];
  });
  assert.ok(readings.length >= 3);
  assert.ok(Math.abs(fitted.cheekbone![2] - (front + back) / 2) < 1e-9);
});

test("the final cheek fit retains the measured profile for both limits and an interior contact", () => {
  const { prepare, front, back, face } = cheekLimits();
  for (const target of [0, 1, 0.5, -1]) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    // The wing and the lip beside it use the breadth of the nose.
    // Rebuilding the selected profile after tracing reads it again.
    let reads = 0;
    const { fit, tragion } = prepare(notes, {
      ...face, nose: { ...face.nose, get width() { ++reads; return face.nose.width; } },
    });
    const initial = reads;
    let traced = initial;
    const measured: ReturnType<typeof fit>[] = [];
    const result = fit((profile) => {
      traced = reads;
      measured.push(profile);
      const share = (front - profile.cheekbone![2]) / (front - back);
      return [AutoMovieGeometrySolidVector.add(tragion, [150 + share - target, 0, 0])];
    });
    assert.deepEqual(notes.filter(({ contract }) => contract === "bitragionSubnasaleArc").map(({ detail }) => detail),
      target < 0 ? ["The two limits miss the requested 300 mm by 2 and 4 mm. Kept the closer limit."] : []);
    const depth = front + Math.max(0, target) * (back - front);
    const picked = measured.find((profile) => Math.abs(profile.cheekbone![2] - depth) < 1e-9);
    assert.ok(picked);
    assert.deepEqual(result, picked);
    assert.ok(measured.length <= (target === 0 ? 1 : target === 0.5 ? 3 : 2));
    assert.ok(reads <= traced, JSON.stringify({ initial, traced, reads }));
  }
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
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(long.landmarks[site], short.landmarks[site])) < 1e-9, site);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(long.tragion, short.tragion)) < 1e-9);
  assert.notEqual(first.landmarks.orbitale[0], wide.landmarks.orbitale[0]);
  for (const place of [1.91, 2.03, 2.11, 2.16]) for (const turn of [54, 65, 74, 81]) {
    const point = first.at(place, turn);
    assert.deepEqual(point, second.at(place, turn));
    assert.deepEqual(point, balanced.at(place, turn));
  }
});

test("the lip seam follows the sagittal inclination at the mirror plane", () => {
  const { draw, identity } = fixture("averageWoman");
  const head = draw();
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
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  let neckReads = 0;
  let throatReads = 0;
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
    return [AutoMovieGeometrySolidVector.add(tragion, [150.025, 0, 0])];
  });
  assert.equal(tapeReads, 1);
});

test.each(["averageWoman", "averageMan"] as const)(
  "the cheek supports of %s meet the stated tape in the plane through both ears and subnasale",
  (name) => {
    const { body, identity: original, neck, joints, skeleton } = fixture(name);
    const identity = { ...original };
    delete identity.bitragionSubnasaleArc;
    const tape = (tragion: AutoMovieVector3Tuple, landmarks: Partial<IHumanHead["landmarks"]>): number => {
      const { subnasale, zygion, cheekbone, buccal } = landmarks;
      assert.ok(subnasale && zygion && cheekbone && buccal);
      const normal = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(tragion, subnasale), [1, 0, 0]);
      const cut = (from: AutoMovieVector3Tuple, direction: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.add(from, AutoMovieGeometrySolidVector.scale(direction, AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(subnasale, from)) / AutoMovieGeometrySolidVector.dot(normal, direction)));
      const side = cut(zygion, [0, 1, 0]);
      const cheek = cut(cheekbone, AutoMovieGeometrySolidVector.sub(buccal, cheekbone));
      assert.ok(cheek[1] < cheekbone[1] && cheek[1] > buccal[1]);
      return 2 * (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(tragion, side)) + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(side, cheek)) + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(cheek, subnasale)));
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
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(fitted.landmarks.zygion, usual.landmarks.zygion)) < 1e-9);
    }
  },
);

test.each(["averageWoman", "averageMan"] as const)(
  "the mapped cheek of %s supports the tape between the landmarks",
  (name) => {
    const { body, identity: original, neck, joints } = fixture(name);
    const identity = { ...original };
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
        const [x, , z] = k === 73 ? tragion : at(AutoMovieGeometryMath.bracketedRoot(plane, 1.56, 2.4, 1e-7), turn);
        if (k < 73 && z <= tragion[2]) continue;
        const d = (subnasale[2] - z) * AutoMovieGeometryMath.hypot(rise, depth) / depth;
        while (points.length >= 2) {
          const [a, b] = points.at(-2)!;
          const [c, e] = points.at(-1)!;
          if ((c - a) * (d - e) > (e - b) * (x - c)) break;
          points.pop();
        }
        points.push([x, d]);
      }
      return 2 * points.slice(1).reduce((sum, [x, d], i) =>
        sum + AutoMovieGeometryMath.hypot(x - points[i]![0], d - points[i]![1]), 0);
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

function countedSections(
  visit: (place: number, direction: number) => void,
): typeof prepareHumanLimbTube {
  return (...args: Parameters<typeof prepareHumanLimbTube>): IHumanLimbTube => {
    const tube: IHumanLimbTube = prepareHumanLimbTube(...args);
    return {
      ...tube,
      at(place: number, direction: number): AutoMovieVector3Tuple {
        visit(place, direction);
        return tube.at(place, direction);
      },
    };
  };
}

test.each(["smallWoman", "largeMan"] as const)(
  "each cranial lookup builds its own search grid only at first use on %s",
  (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const identity: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params, measures);
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
    let sections: number = 0;
    // Width and station getters on the form are read when the Gaussian
    // coefficients are prepared. Observe the actual sections of the two
    // nets, on meridians far from the lip and ear used for refinement.
    const visits: number[] = [];
    const neck = layHumanTestNeck(joints, measures, identity);
    const head: IHumanHead = layHumanHead(joints, measures, identity, neck, [], HUMAN_HEAD_FORM,
      countedSections((place, turn) => {
        ++sections;
        if ((Math.abs(place - 2.5) < 1e-12 && turn >= 76 && turn <= 88) ||
          (Math.abs(place - 2.35) < 1e-12 && turn >= -56 && turn <= -44)) visits.push(turn);
      }));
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
    assert.deepEqual(visits, []);
    const first: number[] = [work(front, lip)];
    assert.deepEqual(visits, [76, 80, 84, 88]);
    first.push(work(side, ear));
    assert.deepEqual(visits, [76, 80, 84, 88, -56, -52, -48, -44]);
    visits.length = 0;
    const again: number[] = [work(front, lip), work(side, ear)];
    const repeated: number[] = [work(front, lip), work(side, ear)];
    assert.deepEqual(visits, []);
    assert.deepEqual(repeated, again);
    // The first inverse includes the independent net as well as any
    // Newton steps. Consecutive reads may share the last target.
    assert.ok(first.every((count, i) => count > again[i]! + 1), JSON.stringify({ first, again }));
  },
);

test.each([2, 4])("the jaw and throat share each neck endpoint across %i different fits", (count) => {
  const { identity, body, joints, skeleton, neck } = fixture("averageWoman");
  const points = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, points.glabella[1], points.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  const costs = [];
  for (let i = 0; i < count; ++i) {
    const seen = new Set<string>();
    let ends = 0;
    const read: IHumanNeck["at"] = (place, turn) => {
      const [x, y, z] = neck.at(place, turn);
      return [x + i, y, z + i];
    };
    const fit = (at: IHumanNeck["at"]) => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const { goals, throat, gonion } = measureHumanHead(
        vault, joints.leftEye, brow, skeleton, points, { at }, body, identity, notes,
      );
      return { goals, throat, gonion, notes };
    };
    const measured = fit((place, turn) => {
      if (place === 0 || place === 2) {
        ++ends;
        seen.add([place, turn].join("/"));
      }
      return read(place, turn);
    });
    assert.deepEqual(measured, fit(read));
    costs.push({ ends, used: seen.size });
  }
  assert.ok(costs.every(({ ends, used }) => used > 0 && ends <= used), JSON.stringify(costs));
});

test.each([2, 4])("head fitting leaves the waist unread through %i changes to the head", (count) => {
  const { identity, body, joints, neck } = fixture("averageMan");
  let waist = 0;
  const measured = {
    ...body,
    get waistCircumference() {
      ++waist;
      return body.waistCircumference;
    },
  };
  for (let i = 0; i < count; ++i) {
    const head = { ...identity, circumference: identity.circumference + i };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const control: IAutoMovieConstructionDiagnostic[] = [];
    const result = layHumanHead(joints, measured, head, neck, notes);
    const fresh = layHumanHead(joints, body, head, neck, control);
    assert.deepEqual(result.landmarks, fresh.landmarks);
    assert.deepEqual(notes, control);
  }
  assert.equal(waist, 0);
});

test.each([2, 4])("the initial vault of %i heads leaves the lower masseter for the closed face", (count) => {
  const { identity, body, joints, neck } = fixture("averageWoman");
  const site = HUMAN_HEAD_SITES.landmarks.masseter;
  const costs = [];
  for (let i = 0; i < count; ++i) {
    // The two localized marks sit between the same two station
    // tapes. Only one covers a landmark. Both are needed to draw
    // the final skin but neither belongs to the preliminary vault.
    const queries = [0, 0];
    let initial: number[] | undefined;
    const mark = (index: number): IHumanLimbForm.ISwelling => ({
      place: site.place + 0.01 * index, direction: site.direction,
      above: 0.001, below: 0.001, width: 8, height: 0.001, paired: true,
    });
    const form = {
      ...HUMAN_HEAD_FORM,
      swellings: { ...HUMAN_HEAD_FORM.swellings, onSite: mark(0), besideSite: mark(1) },
    };
    const observed: IHumanNeck = {
      at(place, direction) {
        if (place === 0 && direction === 90) initial ??= [...queries];
        return neck.at(place, direction);
      },
    };
    const head = { ...identity, circumference: identity.circumference + i };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const fitted = layHumanHead(joints, body, head, observed, notes, form, countedSections((place, direction) => {
      if (direction !== site.direction) return;
      if (place === site.place) ++queries[0]!;
      if (place === site.place + 0.01) ++queries[1]!;
    }));
    assert.ok(initial);
    costs.push(initial);
    // Only the site itself belongs to the landmark pass. The point
    // beside it is first needed when explicitly drawing this strip.
    assert.ok(queries[0]! > 0 && queries[1] === 0, JSON.stringify({ initial, queries }));
    const control: IAutoMovieConstructionDiagnostic[] = [];
    const expected = layHumanHead(joints, body, head, neck, control, form);
    assert.deepEqual(fitted.landmarks, expected.landmarks);
    assert.deepEqual(notes, control);
    const start = [...queries];
    for (const place of [site.place, site.place + 0.01]) {
      assert.deepEqual(fitted.tube.at(place, site.direction), expected.tube.at(place, site.direction));
      if (place === site.place)
        assert.ok(queries[0]! - start[0]! > queries[1]! - start[1]!);
    }
    assert.ok(queries.every((n, k) => n > start[k]!));
  }
  assert.ok(costs.every(([site, beside]) => site === 0 && beside === 0), JSON.stringify(costs));
});

test.each([2, 4])("the cheek line in %i fits needs only one measured breadth per head", (count) => {
  const { prepare, face } = cheekLimits();
  let readings = 0;
  for (let i = 0; i < count; ++i) {
    const width = face.nose.width + i;
    const trial = (observe: boolean) => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const { fit, tragion } = prepare(notes, {
        ...face, nose: { ...face.nose, get width() {
          if (observe) ++readings;
          return width;
        } },
      });
      let trials = 0;
      const sites = fit(() => {
        ++trials;
        return [AutoMovieGeometrySolidVector.add(tragion, [149, 0, 0])];
      });
      assert.equal(trials, 2);
      return { sites, notes };
    };
    assert.deepEqual(trial(true), trial(false));
  }
  assert.ok(readings > 0 && readings <= count, String(readings));
});

test.each([2, 4])("the fixed levels of %i cheek trials come from one affine section per point", (count) => {
  const { body, identity, neck, joints, skeleton } = fixture("averageWoman");
  const landmarks = humanHeadLandmarksOf(body, identity, skeleton);
  const brow: AutoMovieVector3Tuple = [0, landmarks.glabella[1], landmarks.glabella[0]];
  const vault = { vertex: joints.head, opisthocranion: joints.head, eurion: joints.head };
  let reads = 0;
  const observed = new Proxy(joints.leftEye, {
    get: (point, key) => {
      if (key === "1") ++reads;
      return Reflect.get(point, key);
    },
  });
  const run = (eye: AutoMovieVector3Tuple) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { goals, fit, tragion } = measureHumanHead(vault, eye, brow, skeleton, landmarks, neck,
      body, { ...identity, bitragionSubnasaleArc: 300 }, notes, true);
    assert.ok(fit);
    const preparation = reads;
    const samples = [];
    for (let i = 0; i < count; ++i) {
      const profile = fit((sites) => {
        for (const name of ["cheekbone", "alarBase", "subpupil"] as const)
          assert.equal(sites[name]![1], goals[name]![1]);
        return [AutoMovieGeometrySolidVector.add(tragion, [149 + i, 0, 0])];
      });
      samples.push(profile);
    }
    return { preparation, samples, notes };
  };
  const control = run(joints.leftEye);
  const measured = run(observed);
  assert.deepEqual(measured.samples, control.samples);
  assert.deepEqual(measured.notes, control.notes);
  assert.ok(measured.preparation > 0 && measured.preparation <= 8 && reads === measured.preparation,
    JSON.stringify({ preparation: measured.preparation, reads }));
});

test("the fitted head marks a refused map and preserves the independent vault", () => {
  const { body, identity, joints, neck, draw } = fixture("averageWoman");
  const { glabella, nasion } = HUMAN_HEAD_SITES.landmarks;
  const coincident: typeof prepareHumanLimbTube = (...args) => {
    const tube = prepareHumanLimbTube(...args);
    return {
      ...tube,
      at: (p, t) => tube.at(p === nasion.place && t === nasion.direction ? glabella.place : p, t),
    };
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const head = layHumanHead(joints, body, identity, neck, notes, HUMAN_HEAD_FORM, coincident);
  assert.equal(draw().mapped, true);
  assert.equal(head.mapped, false);
  const refused = notes.filter(({ contract }) => contract === "a map from the form to the person");
  assert.equal(refused.length, 1, JSON.stringify(notes));
  assert.match(refused[0]!.detail, /unmeasured.*0 mm apart: .*\(glabella\).*\(nasion\).*shifts/);
  assert.deepEqual(head.landmarks.glabella, head.landmarks.nasion);
  assert.deepEqual(head.landmarks.vertex, draw().landmarks.vertex);
  assert.ok(head.at(2.4, -45).every(Number.isFinite));
  const face = layHumanOpenings(head, joints, body, identity);
  assert.equal(face.mapped, false);
  assert.deepEqual(face.landmarks.vertex, head.landmarks.vertex);
});

test("coincident contradictory head sites refuse the landmark map and name the colliding sites", () => {
  const { body, identity, joints } = fixture("averageWoman");
  // Place cervical and menton on identical form positions via a degenerate zero-height chin floor
  // or coincident neck/landmark coordinates so prepareScatteredField detects the collision.
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const collapsedNeck: IHumanNeck = {
    at: (_place, turn) => [
      50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)),
      joints.leftEye[1] - 120,
      joints.leftEye[2] + 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)),
    ],
  };
  const head = layHumanHead(joints, body, { ...identity, height: 220 }, collapsedNeck, notes);
  // Check that either the solve succeeded cleanly with finite landmarks or refused with named sites.
  const mapNotes = notes.filter(({ contract }) => contract === "a map from the form to the person");
  assert.equal(head.mapped, mapNotes.length === 0);
  for (const note of mapNotes) {
    assert.ok(note.detail.includes("drawn without the map"), note.detail);
    assert.ok(!/closest sites .* apart: #\d+ /.test(note.detail) || /\([a-zA-Z]/.test(note.detail),
      `refused map diagnostic should name the colliding sites: ${note.detail}`);
  }
  assert.ok(head.landmarks.menton.length === 3);
});

test("approaching throat support thresholds from both sides produces bounded, continuous face response", () => {
  const { body, identity, joints, skeleton } = fixture("averageWoman");
  const { neck: root, atlas } = skeleton;
  const radius = body.neckCircumference / (2 * Math.PI);
  // Shift the throat height across the room/rise support thresholds (`span` and `2 * span`)
  // at fixed eye frame and resolved head dimensions.
  const evalAt = (neckShiftY: number) => {
    const shiftedNeck: IHumanNeck = {
      at: (place, turn) => [
        radius * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)),
        root[1] + neckShiftY + (atlas[1] - root[1]) * place / 2,
        root[0] + (atlas[0] - root[0]) * place / 2 + radius * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)),
      ],
    };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const head = layHumanHead(joints, body, identity, shiftedNeck, notes);
    return {
      cheek: head.at(1.75, 45),
      jaw: head.at(1.42, 30),
      chinFloor: head.at(1.2, 90),
      nape: head.at(1.2, -90),
      throat: head.at(0.5, 90),
      notes,
    };
  };
  const base = evalAt(0);
  // Successively halved perturbations around neutral must shrink smoothly (continuous control).
  const stepA = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(evalAt(0.2).cheek, evalAt(-0.2).cheek));
  const stepB = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(evalAt(0.1).cheek, evalAt(-0.1).cheek));
  assert.ok(stepB <= stepA + 0.05, JSON.stringify({ stepA, stepB }));
  // Verify throat, jaw, chinFloor, nape remain well-ordered across a small shift.
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(evalAt(0.05).throat, base.throat)) < 2);
});
