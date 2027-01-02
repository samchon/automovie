import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanHeadIdentity, IAutoMovieHumanParameters } from "@automovie/interface";
import { beforeAll, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { besideHumanNeck } from "./besideHumanNeck";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { floorHumanChin } from "./floorHumanChin";
import { layHumanFace } from "./layHumanFace";
import { layHumanOpenings } from "./layHumanOpenings";
import { shapeHumanEar } from "./shapeHumanEar";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

type Laid = ReturnType<typeof layHumanFace>;
type LaidWithNeck = Laid & { readonly neck: IHumanNeck };
type SubjectName = "averageWoman" | "averageMan" | "smallWoman" | "largeMan" | "heavyMan" | "child" | "broadHead";

interface ISubject {
  readonly params: IAutoMovieHumanParameters;
  readonly measures: () => ReturnType<typeof humanBodyAnatomyResolve>;
  readonly joints: () => ReturnType<typeof humanCanonicalJointsOf>;
  readonly identity: () => IAutoMovieHumanHeadIdentity;
  readonly floor: () => ReturnType<typeof floorHumanChin>;
  readonly neck: () => IHumanNeck;
  readonly face: () => LaidWithNeck;
  readonly notes: () => readonly IAutoMovieConstructionDiagnostic[];
  readonly headSketch: () => IHumanSkinSketch;
  readonly band: (low: number, high: number) => IHumanSkinSketch;
  readonly tapes: () => ITapes<number>;
}

/** Crop a drawn head sketch to the vertical band containing facial features, keeping generous spline margins. */
function cropFaceBand(sketch: IHumanSkinSketch, low: number, high: number): IHumanSkinSketch {
  const { rows, places, detail, half } = sketch;
  const middles: AutoMovieVector3Tuple[] = rows.map((row) =>
    row.reduce<AutoMovieVector3Tuple>(
      ([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length],
      [0, 0, 0],
    ),
  );
  const kept: number[] = middles.flatMap(([, y], i) => (y >= low && y <= high ? [i] : []));
  if (kept.length < 6) return sketch;
  return {
    detail,
    half,
    rows: kept.map((i) => rows[i]!),
    ...(places && { places: kept.map((i) => places[i]!) }),
    start: middles[kept[0]!]!,
    end: middles[kept.at(-1)!]!,
  };
}

function createSubject(name: SubjectName): ISubject {
  const params: IAutoMovieHumanParameters = name === "broadHead" ? F1_PARAMETERS : HUMAN_TEST_PEOPLE[name].params;
  let resolvedMeasures: ReturnType<typeof humanBodyAnatomyResolve> | undefined;
  let resolvedJoints: ReturnType<typeof humanCanonicalJointsOf> | undefined;
  let resolvedIdentity: IAutoMovieHumanHeadIdentity | undefined;
  let resolvedFloor: ReturnType<typeof floorHumanChin> | undefined;
  let resolvedNeck: IHumanNeck | undefined;
  let resolvedNotes: IAutoMovieConstructionDiagnostic[] | undefined;
  let resolvedFace: LaidWithNeck | undefined;
  let resolvedHeadSketch: IHumanSkinSketch | undefined;
  let resolvedTapes: ITapes<number> | undefined;
  const measures = () => (resolvedMeasures ??= humanBodyAnatomyResolve(params));
  const joints = () => (resolvedJoints ??= humanCanonicalJointsOf(params));
  const identity = () => (resolvedIdentity ??= humanHeadAnatomyResolve(params, measures()));
  const floor = () => (resolvedFloor ??= floorHumanChin(joints().leftEye!, measures(), identity()));
  const neck = () => (resolvedNeck ??= layHumanTestNeck(joints(), measures(), identity()));
  const face = (): LaidWithNeck => {
    if (resolvedFace) return resolvedFace;
    resolvedNotes = [];
    const ownNeck = neck();
    resolvedFace = Object.assign(layHumanFace(joints(), measures(), identity(), ownNeck, resolvedNotes), { neck: ownNeck });
    return resolvedFace;
  };
  const notes = (): readonly IAutoMovieConstructionDiagnostic[] => {
    face();
    return resolvedNotes!;
  };
  const headSketch = (): IHumanSkinSketch => {
    if (resolvedHeadSketch) return resolvedHeadSketch;
    const { head, lids, mouth } = face();
    resolvedHeadSketch = drawHumanHead(head, lids, mouth);
    return resolvedHeadSketch;
  };
  const band = (low: number, high: number): IHumanSkinSketch => cropFaceBand(headSketch(), low, high);
  const readTapes = (): ITapes<number> => (resolvedTapes ??= tapes(face()));
  return { params, measures, joints, identity, floor, neck, face, notes, headSketch, band, tapes: readTapes };
}

let subjects: Readonly<Record<SubjectName, ISubject>> | undefined;
beforeAll(() => {
  subjects = {
    averageWoman: createSubject("averageWoman"),
    averageMan: createSubject("averageMan"),
    smallWoman: createSubject("smallWoman"),
    largeMan: createSubject("largeMan"),
    heavyMan: createSubject("heavyMan"),
    child: createSubject("child"),
    broadHead: createSubject("broadHead"),
  };
  return () => {
    subjects = undefined;
  };
});

function subject(name: SubjectName): ISubject {
  return subjects![name];
}

/** Lay a perturbed head from a cached subject, reusing the fitted neck whenever trunk inputs stay identical. */
function layWith(
  name: SubjectName,
  headPatch: Partial<IAutoMovieHumanHeadIdentity>,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): LaidWithNeck {
  const base = subject(name);
  const stated: IAutoMovieHumanParameters = { ...base.params, head: { ...base.params.head, ...headPatch } };
  const measures = humanBodyAnatomyResolve(stated);
  const joints = humanCanonicalJointsOf(stated);
  const identity = humanHeadAnatomyResolve(stated, measures);
  const chinFloor = floorHumanChin(joints.leftEye!, measures, identity);
  const sameNeck = isDeepStrictEqual(measures, base.measures()) &&
    isDeepStrictEqual(joints.hips, base.joints().hips) &&
    isDeepStrictEqual(joints.neck, base.joints().neck) &&
    isDeepStrictEqual(joints.atlas, base.joints().atlas) &&
    isDeepStrictEqual(joints.leftFoot, base.joints().leftFoot) &&
    isDeepStrictEqual(chinFloor, base.floor());
  const neck = sameNeck ? base.neck() : layHumanTestNeck(joints, measures, identity);
  return Object.assign(layHumanFace(joints, measures, identity, neck, notes), { neck });
}

test.each(["smallWoman", "largeMan"] as const)("Measure signed shape response on unfamiliar Human profiles with fixed calibration on %s", (name) => {
  const own = subject(name);
  const measures = own.measures();
  const identity = own.identity();
  const joints = own.joints();
  const { head } = own.face();
  const eye = { palpebralFissureLength: 30, palpebralFissureHeight: 11, canthalTilt: 0 };
  const observe = (left: number, right: number) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const raised = (step: number) => ({ ...eye, palpebralFissureHeight: eye.palpebralFissureHeight + step });
    const model = { ...identity, face: { ...identity.face, eyePair: { left: raised(left), right: raised(right) } } };
    const { lids, landmarks } = layHumanOpenings(head, joints, measures, model, undefined, notes);
    const read = (lid: typeof lids[0]) => {
      // Intersect the drawn front edges with the pupil vertical.
      // Use the loft points themselves, without querying the margin law.
      const { rows } = drawHumanLids(head, lid);
      const edge = rows.map((row) => row[2]!);
      const heights = edge.filter(([x]) => Math.abs(x - lid.eye[0]) < 1e-9).map(([, y]) => y);
      assert.equal(heights.length, 2);
      return { gap: Math.max(...heights) - Math.min(...heights), edge };
    };
    const leftRead = read(lids[0]);
    const rightRead = lids[1] ? read(lids[1]) : leftRead;
    return { left: leftRead, right: rightRead, nose: landmarks.pronasale, notes };
  };
  const rest = observe(0, 0);
  const responds = (from: typeof rest.left, to: typeof rest.left, step: number) =>
    Math.abs(to.gap - from.gap - step) < 1e-9 && !isDeepStrictEqual(to.edge, from.edge);
  for (const step of [-1, 0.5]) {
    const a = observe(step, 0);
    const b = observe(0, step);
    const reported = { gap: rest.left.gap + step, edge: rest.left.edge };
    assert.ok(!responds(rest.left, reported, step), "a moving measurement alone is insufficient");
    assert.ok(responds(rest.left, a.left, step));
    assert.ok(responds(rest.right, b.right, step));
    assert.deepEqual(a.right, rest.right);
    assert.deepEqual(b.left, rest.left);
    assert.deepEqual(a.nose, rest.nose);
    assert.deepEqual(b.nose, rest.nose);
    if (step === 0.5) assert.deepEqual(a, observe(step, 0));
  }
  assert.deepEqual(observe(0, 0), rest);
});

test("facial profiles keep each eye's globe at a fixed symmetric bind", (): void => {
  const own = subject("smallWoman");
  const measures = own.measures();
  const head = own.identity();
  const bind = own.joints();
  const joints: typeof bind = { ...bind, rightEye: reflectHumanPoint(bind.leftEye!) };
  const eyeGlobe: NonNullable<typeof head.face.eyeGlobe> = { left: { diameter: 24 }, right: { diameter: 26 } };
  const face: typeof head.face = { ...head.face, eyeGlobe, eyePair: { left: head.face.eyePair.left, right: head.face.eyePair.left } };
  const laid = layHumanFace(joints, measures, { ...head, face }, own.neck(), []);
  const { lids } = laid;
  assert.deepEqual(lids.map((lid: typeof lids[number]): number | undefined => lid?.radius), [12, 13]);
  assert.notDeepEqual(lids[0].margin(0.5, "upper"), lids[1]!.margin(0.5, "upper"));
  const queries: [number, number][] = [];
  const open = (offset: number) => layHumanOpenings({
    ...laid.head,
    front: (x, y) => {
      queries.push([x, y]);
      return laid.head.front(x, y) + offset;
    },
  }, joints, measures, { ...head, face });
  const first = open(0);
  const next = open(1);
  assert.deepEqual(first.lids[0].margin(0.5, "upper"), lids[0].margin(0.5, "upper"));
  assert.equal(queries.length, 0);
  assert.deepEqual(first.vermilion, laid.vermilion);
  // Both half borders read the measured midline directly. Only the
  // lateral samples need a depth query on the fitted skin.
  const expected = [...laid.vermilion.upper, ...laid.vermilion.lower]
    .filter(([x]) => x > 0)
    .map(([x, y]) => [x, y]);
  const middle = (laid.vermilion.upper.length - 1) / 2;
  assert.equal(middle, 12);
  assert.equal(expected.length, 2 * middle);
  assert.deepEqual(queries, expected);
  for (const lip of ["upper", "lower"] as const)
    assert.deepEqual(next.vermilion[lip], laid.vermilion[lip].map(([x, y, z]) => [x, y, x === 0 ? z : z + 1]));
  for (const opening of [first, next]) {
    assert.deepEqual(opening.vermilion.upper[middle], [0, ...laid.head.landmarks.labraleSuperius.slice(1)]);
    assert.deepEqual(opening.vermilion.lower[middle], [0, ...laid.head.landmarks.labraleInferius.slice(1)]);
    assert.equal(opening.landmarks.stomion[2], laid.head.landmarks.stomion[2]);
  }
  assert.deepEqual(queries, [...expected, ...expected]);
  assert.deepEqual(first.landmarks.stomion, laid.landmarks.stomion);
  assert.deepEqual(first.landmarks.cheilion, laid.landmarks.cheilion);
  const corner = first.landmarks.cheilion;
  // Each opening retained its own lower border at the final station.
  // Only its upper border still needs a depth sample at the corner.
  assert.deepEqual(queries.slice(2 * expected.length), [[corner[0], corner[1]]]);
  assert.deepEqual(next.landmarks.cheilion, [corner[0], corner[1], corner[2] + 1]);
  assert.deepEqual(queries.slice(2 * expected.length), [[corner[0], corner[1]], [corner[0], corner[1]]]);
  const total = queries.length;
  for (let i = 0; i < 4; ++i) {
    assert.deepEqual(first.vermilion, laid.vermilion);
    assert.deepEqual(first.landmarks.cheilion, laid.landmarks.cheilion);
    assert.deepEqual(next.landmarks.cheilion, [corner[0], corner[1], corner[2] + 1]);
    assert.deepEqual(first.landmarks.stomion, laid.landmarks.stomion);
  }
  assert.equal(queries.length, total);
});

test.each(["smallWoman", "largeMan"] as const)("the skin under the chin has the stated submental inclination on %s", (name: "smallWoman" | "largeMan"): void => {
  const { params } = subject(name);
  for (const submentalInclination of [10, 35]) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const stated = { ...params, head: { ...params.head, submentalInclination } };
    const face = lay(stated, notes);
    const measures = humanBodyAnatomyResolve(stated);
    const identity = humanHeadAnatomyResolve(stated, measures);
    const goal = floorHumanChin(humanCanonicalJointsOf(stated).leftEye!, measures, identity);
    const { menton, cervical } = face.head.landmarks;
    const { menton: end, cervical: start } = HUMAN_HEAD_SITES.landmarks;
    const skin = (place: number) => face.head.at(place, 90);
    assert.deepEqual(notes.filter(({ contract }) => contract === "a map from the form to the person"), []);
    assert.ok(apart(menton, goal.menton) < 1e-6);
    assert.ok(apart(skin(end.place), menton) < 1e-6);

    // C is on the measured ray and on the neck extrapolated through
    // the round. Locate the latter independently by its height.
    const distance = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(cervical, menton), goal.way);
    assert.ok(distance >= goal.shortest - 1e-6);
    assert.ok(apart(cervical, AutoMovieGeometrySolidVector.add(menton, AutoMovieGeometrySolidVector.scale(goal.way, distance))) < 1e-6);
    const neck = (place: number) => face.neck.at(place, 90);
    const station = AutoMovieGeometryMath.bracketedRoot((p) => neck(p)[1] - cervical[1], 0, 2, 1e-9);
    assert.ok(apart(neck(station), cervical) < 1000 * HUMAN_SKIN_ACCURACY);

    // The tangent halfway round bisects the directions of the two
    // tangents at C. A sharp corner fails on at least one side.
    const rising = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(neck(station + 1e-5), neck(station - 1e-5)))!;
    const middle = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(rising, goal.way))!;
    const centre = skin(start.place);
    // A one-sided Hermite return pinned at C leaves with the floor's
    // tangent. With a nonzero turn it cannot also meet the measured
    // bisector there. Use the actual neck and floor slopes as the control.
    const first = station / 2;
    const free = neck(first);
    const reach = apart(cervical, free);
    const entry = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(neck(first + 1e-5), neck(first - 1e-5)))!;
    const pinned = (t: number) => {
      const s = 1 - t;
      return AutoMovieGeometrySolidVector.combine([
        [s * s * (1 + 2 * t), free], [t * s * s * reach, entry],
        [t * t * (1 + 2 * s), cervical], [s * t * t * reach, goal.way],
      ]);
    };
    assert.ok(apart(pinned(0), free) < 1e-6 && apart(pinned(1), cervical) < 1e-6);
    const out = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(cervical, pinned(1 - 1e-6)))!;
    assert.ok(apart(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(pinned(1e-6), free))!, entry) < 1e-3);
    assert.ok(apart(out, AutoMovieGeometrySolidVector.scale(goal.way, -1)) < 1e-3);
    assert.ok(apart(out, middle) > 1e-3, "the pinned return must expose the tangent conflict");
    for (const h of [-1e-6, 1e-6]) {
      const tangent = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(start.place + h), centre), 1 / h))!;
      assert.ok(apart(tangent, middle) < 1e-3, JSON.stringify({ tangent, middle, cervical, station }));
    }

    // The turn can occupy at most the half nearest C. The remaining
    // floor must retain the stated inclination (0.4 mm in 24 mm).
    const angle = submentalInclination * Math.PI / 180;
    const sin = AutoMovieGeometryMath.sin(angle);
    const cos = AutoMovieGeometryMath.cos(angle);
    let previous = { back: 0, down: 0, miss: 0 };
    for (const { back, down } of under(face)) {
      const miss = down * cos - back * sin;
      const along = back * cos + down * sin;
      const ordered = back > previous.back && down > previous.down && miss >= previous.miss - 1e-6;
      if (!ordered || (along <= distance / 2 && Math.abs(miss) >= 0.4))
        assert.fail(`${submentalInclination} degrees stated, ${JSON.stringify({ back, down, miss, previous, distance })}\n${floor(face)}\n${throat(face)}`);
      previous = { back, down, miss };
    }
    assert.ok(previous.miss > 0 && previous.back < menton[2] - cervical[2]);
  }
});

test.each(["averageWoman", "heavyMan"] as const)("the skin under the chin of %s runs back from the menton", (name: "averageWoman" | "heavyMan"): void => {
  const face: Laid = subject(name).face();
  const { menton, cervical } = HUMAN_HEAD_SITES.landmarks;
  const ahead: number[] = Array.from({ length: 21 }, (_, i): number =>
    face.head.at(menton.place + (cervical.place - menton.place) * i / 20, menton.direction)[2]);
  assert.ok(ahead.every((z: number, i: number): boolean => i === 0 || z < ahead[i - 1]!), throat(face));
});

test.for(["averageWoman", "averageMan", "child", "heavyMan"] as const)("the form of %s lies so near to the landmarks that a reach of half the head's height turns no skin over", async (name, { annotate }): Promise<void> => {
  const own = subject(name);
  const { head: { tube, landmarks } } = own.face();
  // No measure names a place for the mastoid or the nape, so they only follow.
  const ways = Object.entries(HUMAN_HEAD_SITES.landmarks).filter(([site]) => site !== "mastoid" && site !== "nape").map(([site, { place, direction }]) =>
    ({ site, way: AutoMovieGeometrySolidVector.sub(landmarks[site as keyof typeof landmarks], tube.at(place, direction)) })).sort((a, b) => AutoMovieGeometrySolidVector.norm(b.way) - AutoMovieGeometrySolidVector.norm(a.way));
  const { height }: IAutoMovieHumanHeadIdentity = own.identity();
  const reach: number = height / 2;
  // The widest gap that the map has to cross runs over the back of the vault, from the vertex to the opisthocranion.
  const { vertex, opisthocranion } = HUMAN_HEAD_SITES.landmarks;
  const gap: number = apart(tube.at(vertex.place, vertex.direction), tube.at(opisthocranion.place, opisthocranion.direction));
  await annotate(`head ${height.toFixed(1)} mm, gap over the vault ${gap.toFixed(1)}, 1.5 of it ${(1.5 * gap).toFixed(1)}; longest way ${ways[0]!.site} ${AutoMovieGeometrySolidVector.norm(ways[0]!.way).toFixed(1)}, 4.3 of it ${(4.3 * AutoMovieGeometrySolidVector.norm(ways[0]!.way)).toFixed(1)}`);
  // The map reaches farther than half the head, so what holds for that shorter reach holds for the map.
  assert.ok(1.5 * gap >= reach, `the map reaches ${(1.5 * gap).toFixed(1)} mm`);
  // The kernel (1 - d)^5 (5d + 1) falls by 2.458 a reach where it is steepest, at a fifth of it, and three axes may add up to the root of three of that.
  assert.ok(2.458 * Math.sqrt(3) * AutoMovieGeometrySolidVector.norm(ways[0]!.way) < reach,
    `reach ${reach.toFixed(0)} mm; left, up and forward: ${ways.map(({ site, way }) => `${site} ${way.map((part) => part.toFixed(1)).join(",")}`).join("; ")}`);
});

/** The survey's mean of the lowest point of the bony socket's edge, behind the sellion on women and on men (Gordon et al. 1989, NATICK/TR-89/044). */
const SOCKET = { averageWoman: 12.9, averageMan: 16.2 } as const;

test.for(["averageWoman", "averageMan"] as const)("the eyes of %s stand as far behind the root of the nose as surgeons measure it", async (name, { annotate }): Promise<void> => {
  const { head, lids: [{ eye, margin, cornea, radius }], landmarks: { nasion, tragion, exocanthion } } = subject(name).face();
  const deep: number = nasion[2] - eye[2] - cornea(radius, 0, 0);
  const skin = (left: number, up: number): string => (nasion[2] - head.front(left, up)).toFixed(1);
  await annotate(`behind the nasion: cornea ${deep.toFixed(1)}, corners ${[0, 1].map((share) => (nasion[2] - eye[2] - margin(share, "upper")[2]).toFixed(1)).join(" and ")}; `
    + `the head's skin before the pupil ${skin(eye[0], eye[1])}, at the height of the tragion ${skin(eye[0], tragion[1])} (survey ${SOCKET[name]}), beside the outer corner ${skin(exocanthion[0] + 8, exocanthion[1])}; `
    + `eye ${(eye[1] - tragion[1]).toFixed(1)} over the tragion and ${(nasion[1] - eye[1]).toFixed(1)} under the nasion; outer corner to tragion ${apart(exocanthion, tragion).toFixed(1)}`);
  // The root of the nose stands 9 to 14 mm before the plane of the cornea (Byrd and Hobar 1993, Plast Reconstr Surg 91(4):642-654).
  assert.ok(deep >= 9 && deep <= 14, `${deep.toFixed(1)} mm`);
});

/**
 * Degrees by which the underside of the nose rises forward from the subnasale, women and men, with twice the spread of the angle
 * between it and the upper lip (Arnett et al. 1999, Am J Orthod Dentofacial Orthop 116:239-253). That angle is 103.5 and 106.4. The
 * border of the lip stands 3.7 and 3.3 mm before the subnasale, and 13.6 and 16.9 under it, the lip's length less its red. The heads
 * of that survey are held 3.5 degrees higher than level.
 */
const UNDERSIDE = { averageWoman: { rise: 25.2, spread: 13.6 }, averageMan: { rise: 23.9, spread: 15.4 } } as const;

test.each(["averageWoman", "averageMan"] as const)("the nose of %s has an underside with the nostrils in it, between two wings", (name: "averageWoman" | "averageMan"): void => {
  const own = subject(name);
  const face: Laid = own.face();
  const { nose, landmarks: { alare, subnasale, pronasale, sellion } } = face.head;
  const nasalSketches: Readonly<Record<string, IHumanSkinSketch>> = {
    head: own.band(subnasale[1] - 20, sellion[1] + 20),
    ...drawHumanNose(nose),
    nostril: { ...drawHumanNostril(nose), half: nose.half },
  };
  const cutTree: IHumanSkinNode = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(Object.keys(nasalSketches)))!;
  const composed = composeHumanSkin(cutTree, nasalSketches);
  const opened = AutoMovieGeometryLoftAssembly.prepareDistance(composed.tree, composed.mirror);
  const cut = nasalSketches.nostril!;
  const passage = AutoMovieGeometryLoftAssembly.prepareDistance(cut);
  const signed = (left: number, up: number, ahead: number): number =>
    opened([left, subnasale[1] + up, subnasale[2] + ahead]);
  const flesh = (left: number, up: number, ahead: number): boolean => signed(left, up, ahead) < 0;
  /** The first place of a line at which the flesh begins, quantized to 0.25 mm via conservative SDF stepping. */
  const meet = (from: number, to: number, at: (way: number) => number): number => {
    const dir: number = to > from ? 1 : -1;
    let way: number = from;
    while (dir > 0 ? way <= to : way >= to) {
      const gap: number = at(way);
      if (gap < 0) return way;
      const jump: number = gap > 0.5 ? Math.floor(gap * 2) * 0.25 : 0.25;
      way += dir * Math.max(0.25, jump);
    }
    throw new Error(`The ray from ${from} to ${to} mm missed the face.`);
  };
  const front = (left: number, up: number): number => meet(20, -25, (ahead) => signed(left, up, ahead));
  const under = (left: number, ahead: number): number => meet(-6, 24, (up) => signed(left, up, ahead));
  const side = (up: number, ahead: number): number => meet(26, 0, (left) => signed(left, up, ahead));
  /** Fast lateral crossing on the outer nasal wall, where the nostril cut is > 1.5 mm away. */
  const aside = (ahead: number, over: number): number => {
    const at = (x: number): number => opened(nose.place(x, ahead * nose.long, -over * nose.long));
    let x: number = nose.half + 4;
    while (x < face.head.tragion[0] * 2 && at(x) <= 0) x += 1;
    assert.ok(at(x) > 0, `No exterior at ${ahead}, ${over}`);
    let outside: number = x;
    while (x > 0) {
      const distance: number = at(x);
      if (distance < 0) return AutoMovieGeometryMath.bracketedRoot(at, x, outside, 0.01);
      if (distance > 0) outside = x;
      const step: number = distance > 0.5 ? 0.5 * distance : 0.25;
      x = Math.max(0, x - step);
    }
    throw new Error(`No nose at ${ahead}, ${over}`);
  };
  const { rise, spread } = UNDERSIDE[name];
  const [low, high] = [0.2, 0.5].map((share) => share * (pronasale[2] - subnasale[2]));
  const slope: number = AutoMovieGeometryMath.atan2(under(0, high!) - under(0, low!), high! - low!) * 180 / Math.PI;
  assert.ok(Math.abs(slope - rise) < spread, `the columella rises ${slope.toFixed(1)} degrees, that of the survey ${rise.toFixed(1)}`);
  // The passage has flesh all round it: the columella, the tip, the wing and the lip. A wall is at least a millimetre thick. The free edges
  // of columella and wing lie at two heights, so their walls are read a quarter of the length inside.
  const rim: readonly AutoMovieVector3Tuple[] = cut.rows[3]!;
  const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(rim.reduce<AutoMovieVector3Tuple>((sum, point) => AutoMovieGeometrySolidVector.add(sum, point), [0, 0, 0]), 1 / rim.length);
  const bare: number[] = rim.flatMap((point, i) => {
    const [left, up, forward]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, middle))!, 1));
    return flesh(left, up - subnasale[1], forward - subnasale[2]) ? [] : [i];
  });
  assert.deepEqual(bare, [], "places of the rim without a wall");
  // A tenth of the length over the opening the wing has the round rim of the cut on both of its sides. A thinner one is torn into rags.
  const over: readonly AutoMovieVector3Tuple[] = cut.rows[2]!;
  const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(over.reduce<AutoMovieVector3Tuple>((sum, point) => AutoMovieGeometrySolidVector.add(sum, point), [0, 0, 0]), 1 / over.length);
  const thin: string[] = over.flatMap((point): string[] => {
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, centre))!;
    return out[0] < 0.5 || opened(AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(out, 1.5))) < 0 ? [] : [AutoMovieGeometrySolidVector.sub(point, subnasale).map((one) => one.toFixed(1)).join()];
  });
  assert.deepEqual(thin, [], "places of the opening beside which the wing is thinner than 1.5 mm");
  assert.ok(!flesh(middle[0], middle[1] - subnasale[1], middle[2] - subnasale[2]), "the nostril is open");
  // The way round the opening gives the square to its plane, which rises as the underside does.
  const square: AutoMovieVector3Tuple = rim.reduce<AutoMovieVector3Tuple>((sum, point, i) => AutoMovieGeometrySolidVector.add(sum, AutoMovieGeometrySolidVector.cross(point, rim[(i + 1) % rim.length]!)), [0, 0, 0]);
  const opening: number = AutoMovieGeometryMath.atan2(Math.abs(square[2]), Math.abs(square[1])) * 180 / Math.PI;
  assert.ok(Math.abs(opening - rise) < spread, `the opening rises ${opening.toFixed(1)} degrees, the underside of the survey ${rise.toFixed(1)}`);
  const { widest, up: wide, z: deep } = [2, 4, 6, 8, 10].flatMap((up) => [1, -1, -3, -5, -7].map((z) => ({ widest: side(up, z), up, z })))
    .reduce((best, now) => now.widest > best.widest ? now : best);
  const within = Math.abs(widest - alare[0]) < 0.5;
  assert.ok(within, `the wings are widest at ${widest}, stated ${alare[0]}`);
  // The wing is widest where its skin faces aside; an eighth of a turn is the least that tells a side from a front.
  const lean: number = AutoMovieGeometryMath.hypot((side(wide + 1, deep) - side(wide - 1, deep)) / 2, (side(wide, deep + 1) - side(wide, deep - 1)) / 2);
  assert.ok(lean < 1, `the skin at the wing leans ${lean.toFixed(2)} in the way aside for each millimetre`);
  // Over the wing a groove parts it from the side of the nose.
  const groove: number = side(17, alare[2] - subnasale[2]);
  assert.ok(widest - groove > 2, `the side of the nose over the wing lies ${groove} aside`);
  // Seen from below the wing runs into the tip in one round. A notch between the two turns the outline inwards.
  const outline: number[] = Array.from({ length: 13 }, (_, i) => aside(0.6 - 0.055 * i, 0.25));
  const turns: number[] = outline.slice(1).map((left, i) => AutoMovieGeometryMath.atan2(left - outline[i]!, 0.055 * nose.long) * 180 / Math.PI);
  assert.ok(turns.every((turn, i) => i === 0 || turn < turns[i - 1]! + 10),
    `half breadths from the tip to the wing ${outline.map((left) => left.toFixed(1)).join(" ")}`);
  // The groove over the wing is a valley and no ledge, so the side never turns out by more than an eighth of a turn below it.
  const upright: number[] = Array.from({ length: 11 }, (_, i) => aside(-0.06, 0.8 - 0.05 * i));
  assert.ok(upright.every((left, i) => i === 0 || left - upright[i - 1]! <= 0.05 * nose.long), `half breadths down the side to the wing ${upright.map((left) => left.toFixed(1)).join(" ")}`);
  // One hardly looks into a nose from straight ahead. ESTIMATE: 2.5 mm of an opening that is 9 mm long and rises by 15 degrees.
  // Skip heights outside the nostril loft's vertical span where |passage| > 0.3 is guaranteed.
  const cutHeights: number[] = [...cut.rows.flat(), ...(cut.start ? [cut.start] : []), ...(cut.end ? [cut.end] : [])].map(([, y]) => y - subnasale[1]);
  const [minCutY, maxCutY]: [number, number] = [Math.min(...cutHeights) - 0.35, Math.max(...cutHeights) + 0.35];
  const open: number = 0.25 * Math.max(...[-2, 0, 2].map((beside) => Array.from({ length: 48 }, (_, i) => -2 + 0.25 * i).filter((up) => {
    if (up < minCutY || up > maxCutY) return false;
    const left: number = nose.nostril.left + beside;
    return Math.abs(passage([left, subnasale[1] + up, subnasale[2] + front(left, up)])) < 0.3;
  }).length));
  assert.ok(open <= 2.5, `the opening is ${open} high from the front`);
  const tip: number = Math.max(...[0, 2, 4, 6].flatMap((left) => [8, 10, 12, 14, 16].map((up) => front(left, up))));
  assert.ok(Math.abs(tip - pronasale[2] + subnasale[2]) < 0.5, `the foremost place of the nose lies ${tip} ahead`);
});

/**
 * Depths behind the subnasale that surgeons read on women and men, in millimetres.
 *
 * Base of the wing, edge of the orbit, place under the pupil, cheekbone and the reds of both lips stand behind and before a vertical through
 * the subnasale on heads held 3.5 degrees higher than level (Arnett et al. 1999, Am J Orthod Dentofacial Orthop 116:239-253). The forehead slopes back from the glabella to the hairline by
 * 12.5 and 15.9 degrees (Oh 2016, 95 % 11.6 to 13.3 and 14.9 to 16.8) and by 10 to 11 and 9 to 14 (PMC7224454), so between these.
 */
const DEPTHS = {
  averageWoman: { raised: { alarBase: 12.9, subpupil: 14.8, cheekbone: 20.6, orbitale: 18.7 }, lips: [3.7, 1.9], slope: [10, 13.3] },
  averageMan: { raised: { alarBase: 15, subpupil: 18.4, cheekbone: 25.2, orbitale: 22.4 }, lips: [3.3, 1], slope: [9, 16.8] },
} as const;
/** Way ahead of a point that lies `up` over the subnasale and `ahead` of it, when the head is raised as in the surgeons' survey. */
const raised = (up: number, ahead: number): number =>
  ahead * AutoMovieGeometryMath.cos(3.5 * Math.PI / 180) - up * AutoMovieGeometryMath.sin(3.5 * Math.PI / 180);

test.each(["averageWoman", "averageMan"] as const)("the skin of %s falls back beside the nose and over the brow as surveys read it", (name: keyof typeof DEPTHS): void => {
  const { head } = subject(name).face();
  const { subnasale, glabella } = head.landmarks;
  const { raised: behindLine, slope: [least, most] } = DEPTHS[name];
  const read = (["alarBase", "subpupil", "cheekbone", "orbitale"] as const).map((site) => {
    const [left, up]: AutoMovieVector3Tuple = head.landmarks[site];
    return { site, drawn: -raised(up - subnasale[1], head.front(left, up) - subnasale[2]), stated: behindLine[site] };
  });
  // ESTIMATE: the people of both surveys differ by 4 % in the depth of the head, which is 1 mm of 25, and the heights that the analysis does not print by 10 mm, which is 0.6.
  assert.ok(read.every(({ drawn, stated }) => Math.abs(drawn - stated) < 2),
    read.map(({ site, drawn, stated }) => `${site} ${drawn.toFixed(1)} for ${stated}`).join("; "));
  const slope: number = AutoMovieGeometryMath.atan2(glabella[2] - head.front(0, glabella[1] + 50), 50) * 180 / Math.PI;
  assert.ok(slope >= least && slope <= most, `the forehead slopes by ${slope.toFixed(1)} degrees, read ${least} to ${most}`);
  // The frontal bone bends with a radius of 67 to 76 mm. A tenth less is what the steps of eight millimetres leave open.
  const line: Flat[] = resample(rise(HUMAN_HEAD_SITES.landmarks.glabella.place, head.tube.reach.to).reverse().map((place): Flat => {
    const [, y, z]: AutoMovieVector3Tuple = head.carry(head.tube.at(place, 90));
    return [z, y];
  }));
  const rounds = bends(line).map((bend, i) => ({ up: line[i + 1]![1] - glabella[1], radius: 1 / bend })).filter(({ up }) => up > 20);
  assert.ok(rounds.every(({ radius }) => radius > 60),
    `radii over the glabella ${rounds.map(({ up, radius }) => `${up.toFixed(0)}:${radius.toFixed(0)}`).join(" ")}; up and behind the glabella, and the way of the map, in mm ${
      Array.from({ length: 16 }, (_, i) => head.tube.at(2.16 + 0.015 * i, 90)).map((form) => {
        const [, y, z]: AutoMovieVector3Tuple = head.carry(form);
        return `${(y - glabella[1]).toFixed(1)}:${(glabella[2] - z).toFixed(2)} by ${(z - form[2]).toFixed(2)}`;
      }).join(" ")}`);
});

test.each(["averageWoman", "smallWoman", "heavyMan"] as const)("the angle of the jaw of %s has its stated breadth, and the skin under it goes in no farther than the neck", (name: "averageWoman" | "smallWoman" | "heavyMan"): void => {
  const own = subject(name);
  const { head, neck } = own.face();
  // Compare the inverse lookup with the actual rows at the same height
  // and depth. Only a failed observation needs this second representation.
  let distance: ((point: AutoMovieVector3Tuple) => number) | undefined;
  function compare(up: number, ahead: number, found: number, expected: number): string {
    distance ??= AutoMovieGeometryLoftAssembly.prepareDistance(own.headSketch());
    return `drawn distances at y=${up}, z=${ahead}: lookup ${distance([found, up, ahead])} mm, ` +
      `lower gate ${distance([expected - 1, up, ahead])} mm, limit ${distance([expected, up, ahead])} mm, ` +
      `upper gate ${distance([expected + 1, up, ahead])} mm`;
  }
  const { gonion, cervical } = head.landmarks;
  const half: number = own.identity().mandibularWidth / 2;
  const drawn: number = head.side(gonion[1], gonion[2]);
  // The skin of a neck that is broader than the jaw passes over the angle.
  const least: number = Math.max(half, besideHumanNeck(neck, gonion[1])(gonion[2]));
  const fits = Math.abs(drawn - least) < 1;
  assert.ok(fits, fits ? undefined :
    `half the breadth is ${drawn.toFixed(1)}, stated ${half.toFixed(1)}, with the neck ${least.toFixed(1)}. ${compare(gonion[1], gonion[2], drawn, least)}`);
  const dents: string[] = Array.from({ length: 31 }, (_, i) => i / 20).flatMap((place) => [-40, -20, 0, 20, 40].flatMap((turn): string[] => {
    const [aside, up, ahead]: AutoMovieVector3Tuple = neck.at(place, turn);
    if (up < cervical[1] || up > gonion[1] || Math.abs(ahead - gonion[2]) > 25) return [];
    const [skin, jaw]: [number, number] = [head.side(up, ahead), head.side(gonion[1], ahead)];
    return skin >= Math.min(aside, jaw) - 1 ? [] :
      [`${(gonion[1] - up).toFixed(0)} under and ${(ahead - gonion[2]).toFixed(0)} before it ${skin.toFixed(1)}, neck ${aside.toFixed(1)}, jaw ${jaw.toFixed(1)}. ${compare(up, ahead, skin, Math.min(aside, jaw))}`];
  }));
  if (dents.length === 0) return;
  assert.deepEqual(dents, [], [gonion[1] + 10, gonion[1], gonion[1] - 10, gonion[1] - 20].map((up) => `${(up - gonion[1]).toFixed(0)} over the angle, before it, the skin and the neck: ${[60, 45, 30, 15, 0, -15].map((turn) => {
    const [aside, , ahead]: AutoMovieVector3Tuple = neck.at(AutoMovieGeometryMath.bracketedRoot((place: number): number => neck.at(place, turn)[1] - up, 0, 2, 1e-3), turn);
    return `${(ahead - gonion[2]).toFixed(0)}:${head.side(up, ahead).toFixed(1)}/${aside.toFixed(1)}`;
  }).join(" ")}`).join("\n"));
});

test.each([["averageWoman", "averageWoman"], ["averageMan", "averageMan"], ["a woman with a broad head", "broadHead"]] as const)("the side of the head of %s runs from the ear to the vertex in one round", (_label: string, name: SubjectName): void => {
  const own = subject(name);
  const { head: { tube, carry, tragion } } = own.face();
  const line: Flat[] = resample(rise(1.8, tube.reach.to).map((place): Flat => {
    const [x, y]: AutoMovieVector3Tuple = carry(tube.at(place, 0));
    return [x, y];
  }).filter(([, y]) => y >= tragion[1]));
  assert.ok(Math.abs(line[0]![0] - tragion[0]) < 1, `beside the tragion ${line[0]![0].toFixed(1)}, measured ${tragion[0].toFixed(1)}`);
  const straight: number = 1 / (5 * own.identity().length);
  const turns: number[] = bends(line);
  // Seen from the front half a head is an ellipse of about 80 mm by 80, with radii near 80 mm. A ledge over the ear has 35.
  // ESTIMATE: 50 stands between the two and leaves room for the steps of eight millimetres.
  assert.ok(turns.every((bend) => bend > -straight && bend < 1 / 50),
    `half breadths and radii from the ear up ${turns.map((bend, i) => `${(line[i + 1]![1] - tragion[1]).toFixed(0)},${line[i + 1]![0].toFixed(1)}:${(1 / bend).toFixed(0)}`).join(" ")}`);
});

test.each(["averageWoman", "smallWoman"] as const)("no ledge runs round the head of %s behind the ears", (name: "averageWoman" | "smallWoman"): void => {
  const { head, landmarks: { tragion } } = subject(name).face();
  // Forty millimetres aside the skin lies some way before the median of the same height. The bone is one round of 51 to 54 mm there.
  const ways: number[] = Array.from({ length: 9 }, (_, i): number => {
    const ring: Flat[] = level(head, tragion[1] + 15 - 5 * i, -90, -15);
    return at(ring, 40) - ring[0]![1];
  });
  assert.ok(ways.every((way, i) => i < 2 || Math.abs(way - ways[i - 2]!) <= 6), `from 15 over the tragion down by 5: ${ways.map((way) => way.toFixed(1)).join(" ")}`);
});

test.each(["averageWoman", "averageMan"] as const)("the cheek of %s runs down to the border of the jaw in one round", (name: "averageWoman" | "averageMan"): void => {
  const { head } = subject(name).face();
  const { subnasale, jawFront, jawMiddle, jawBack, gonion } = head.landmarks;
  const border: Flat[] = [gonion, jawBack, jawMiddle, jawFront].map(([, y, z]): Flat => [z, y]);
  const rings = new Map<number, Flat[]>();
  const ringAt = (i: number): Flat[] => {
    let found = rings.get(i);
    if (!found) {
      found = level(head, subnasale[1] - 5 * i, 0, 85).map(([x, z]): Flat => [z, x]);
      rings.set(i, found);
    }
    return found;
  };
  const found: string[] = [40, 50, 60].flatMap((deep): string[] => {
    const plane: number = subnasale[2] - deep;
    const low: number = at(border, plane) + 5;
    const halves: number[] = Array.from({ length: Math.floor((subnasale[1] - low) / 5) + 1 }, (_, i): number =>
      at(ringAt(i), plane));
    const leans: number[] = halves.slice(1).map((half, i) => AutoMovieGeometryMath.atan2(halves[i]! - half, 5) * 180 / Math.PI);
    const seen: string = `${deep} behind the subnasale and down from it by 5: ${halves.map((half) => half.toFixed(1)).join(" ")}, leaning in by ${leans.map((lean) => lean.toFixed(0)).join(" ")}`;
    // A band under an edge leans in less than the edge. The edge that pictures showed turned by 35 degrees within 11 mm. ESTIMATE: half of that is a round cheek.
    const one: boolean = halves.every((half, i) => halves.slice(0, i).every((over) => half < over + 1)) && leans.every((lean, i) => i < 2 || lean - leans[i - 2]! <= 18)
      && leans.slice(0, -1).every((lean, i) => leans.slice(0, i).every((over) => lean > over - 5));
    return one ? [] : [seen];
  });
  assert.deepEqual(found, []);
});

test("the central red of the broad head clears the sunken skull, slit and oral lining before assembly", () => {
  const own = subject("broadHead");
  const face = own.face();
  const { head, mouth } = face;
  const joints = own.joints();
  const { face: { mouth: { dentition } } } = own.identity();
  const oral = registerHumanSkinFace(face, joints, "female", HUMAN_SKIN_ACCURACY, dentition);
  const sketch = drawHumanLips(head, mouth);
  const lip = AutoMovieGeometryLoftAssembly.prepareDistance(sketch);
  const skull = AutoMovieGeometryLoftAssembly.prepareDistance(own.band(head.stomion - 25, head.stomion + 25));
  const slit = AutoMovieGeometryLoftAssembly.prepareDistance(drawHumanLipSlit(mouth, dentition?.upperLipThickness));
  const sac = AutoMovieGeometryLoftAssembly.prepareDistance(sketchHumanOralLining(oral.mouth, HUMAN_SKIN_ACCURACY));
  // Follow one cell of tissue under the exposed red. A vertical cut
  // across the mouth would interrupt this path above or below the slit.
  const centre = (sketch.rows.length - 1) / 2;
  for (const i of [centre - 1, centre, centre + 1]) {
    const row = sketch.rows[i]!;
    for (const j of [7, 8, 9, 15, 16, 17]) {
      const [x, y, z] = row[j]!;
      const inner: AutoMovieVector3Tuple = [x, y, z - sketch.detail];
      const outer: AutoMovieVector3Tuple = [x, y, z + sketch.detail];
      const distances = [lip(inner), lip(outer), skull(inner), slit(inner), sac(inner)];
      assert.ok(distances[0]! < 0 && distances.slice(1).every((d) => d > 0),
        `At ${inner} mm, lip inside/outside, skull, slit and lining: ${distances}`);
    }
  }
});

test("the upper lip of averageWoman runs back beside the philtrum in a round, and the lower lip leaves the line between the lips downwards", (): void => {
  const { head, mouth, landmarks: { stomion } } = subject("averageWoman").face();
  const { subnasale } = head.landmarks;
  const deep: number[] = Array.from({ length: 12 }, (_, i): number => subnasale[2] - head.front(2 * i, subnasale[1]));
  // Pictures showed a block with walls of an eighth of a turn beside the philtrum, up to 12 mm aside. ESTIMATE: 5 degrees less is a slope.
  // Farther aside the lip follows the arch of the teeth, a parabola that lies 12.8 mm behind its top at 22 aside. That leans by 40 degrees at 16
  // aside and by 49 at 22, and at no place the lip leans by more than the arch does there. The lip does not lie as deep as the hollow beside
  // the wing, 12.8 mm behind the subnasale by the survey of `DEPTHS`, before it is past it.
  const slope: number = AutoMovieGeometryMath.sin(40 * Math.PI / 180) / AutoMovieGeometryMath.cos(40 * Math.PI / 180);
  const steepest = (left: number): number => (left <= 12 ? slope : Math.max(slope, 2 * 12.8 * left / (22 * 22)));
  assert.ok(deep.every((far, i) => i === 0 || far - deep[i - 1]! <= 2 * steepest(2 * i))
    && deep.every((far, i) => 2 * i > head.landmarks.alarBase[0] || far < 12.8), `every 2 mm aside the skin lies ${deep.map((far) => far.toFixed(1)).join(" ")} behind the subnasale`);
  const row = drawHumanLips(head, mouth).rows.reduce((best, now) => Math.abs(now[0]![0]) < Math.abs(best[0]![0]) ? now : best);
  const contact = row.reduce((best, now) => Math.abs(now[1] - stomion[1]) < Math.abs(best[1] - stomion[1]) ? now : best);
  const under = row.filter(([, y, z]) => y < contact[1] - 1 && z > contact[2]).reduce((best, now) => now[1] > best[1] ? now : best);
  const fall: number = AutoMovieGeometryMath.atan2(contact[1] - under[1], under[2] - contact[2]) * 180 / Math.PI;
  // A red that leaves the line level is a shelf under a roof.
  assert.ok(fall >= 35, `the lower lip falls by ${fall.toFixed(0)} degrees from ${contact.map((part) => part.toFixed(1)).join()} to ${under.map((part) => part.toFixed(1)).join()}`);
});

// The survey's tapes of 336.4 and 353.3 mm lie over the pressed hair and the roots of the ears. An oval of the power 2.1 over the mean breadth and
// height over the tragion, widest at 0.365 of that height as the head forms of helmets are, is 328.9 and 347.9 mm long from ear to ear.
test.each([["averageWoman", 328.9, 336.4, 144.4, 123.5], ["averageMan", 347.9, 353.3, 151.7, 131]] as const)("the skin over the head of %s is as long as that of the survey's mean head, and its mean tape changes nothing", (name: "averageWoman" | "averageMan", long: number, tape: number, broad: number, high: number): void => {
  const own = subject(name);
  const face: Laid = own.face();
  const { tragion, landmarks: { eurion, vertex } } = face.head;
  /** An oval by its two halves, as long as an ellipse to within a thousandth (Ramanujan). */
  const oval = (a: number, b: number): number => 3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b));
  const scale: number = oval(eurion[0], vertex[1] - tragion[1]) / oval(broad / 2, high);
  const drawn: number = own.tapes().bitragionCoronalArc;
  // ESTIMATE: a third of the 12.9 mm by which that tape spreads over people.
  assert.ok(Math.abs(drawn - scale * long) < 4.3, `${drawn.toFixed(1)} for ${scale * long}`);
  const stated: number = tapes(layWith(name, { bitragionCoronalArc: scale * tape })).bitragionCoronalArc;
  // The mean tape of the survey is that of a head with the usual fullness. ESTIMATE: a millimetre is not seen.
  assert.ok(Math.abs(stated - drawn) < 1, `${stated.toFixed(1)} with that tape for ${drawn.toFixed(1)} without, ${(2 * eurion[0]).toFixed(1)} broad and ${(vertex[1] - tragion[1]).toFixed(1)} high`);
});

/** The skin at one height from one direction to another: across and ahead. */
function level({ at }: Laid["head"], height: number, from: number, to: number): Flat[] {
  return Array.from({ length: 31 }, (_, i): Flat => {
    const turn: number = from + (to - from) * i / 30;
    const [x, , z]: AutoMovieVector3Tuple = at(AutoMovieGeometryMath.bracketedRoot((place: number): number => at(place, turn)[1] - height, 0.7, 2.7, 1e-4), turn);
    return [x, z];
  });
}

/** Second part of a line where its first one has a value, from its start. */
function at(line: readonly Flat[], value: number): number {
  const i: number = Math.max(1, line.findIndex(([now], k) => k > 0 && (now - value) * (line[k - 1]![0] - value) <= 0));
  const [[a, b], [c, d]] = [line[i - 1]!, line[i]!];
  return b + (d - b) * (value - a) / (c - a);
}

test.each(["averageWoman", "averageMan"] as const)("the lips of %s stand before the nose's foot as surgeons measure them", (name: keyof typeof DEPTHS): void => {
  const { head, mouth, landmarks: { stomion } } = subject(name).face();
  const { subnasale } = head.landmarks;
  const row = drawHumanLips(head, mouth).rows.reduce((best, now) => Math.abs(now[0]![0]) < Math.abs(best[0]![0]) ? now : best);
  const [upper, lower]: number[] = [1, -1].map((side) => Math.max(...row.filter(([, y]) => side * (y - stomion[1]) > 0)
    .map(([, y, z]) => raised(y - subnasale[1], z - subnasale[2]))));
  const [high, low] = DEPTHS[name].lips;
  assert.ok(Math.abs(upper! - high) < 2 && Math.abs(lower! - low) < 2, `${upper!.toFixed(1)} and ${lower!.toFixed(1)} ahead, read ${high} and ${low}`);
});

/** How far the ear's edge stands off the head at its top and farthest back, women and men, in millimetres (PMC12148551 8.4 and 9.8, 17.2 and 19.5). */
const EAR = { averageWoman: { top: 8.4, tragus: 17.2 }, averageMan: { top: 9.8, tragus: 19.5 } } as const;

test.each(["averageWoman", "averageMan"] as const)("the ear of %s stands off the head as surveys read it, and nowhere hangs loose before it", (name: keyof typeof EAR): void => {
  const own = subject(name);
  const { head } = own.face();
  const ear: ReturnType<typeof shapeHumanEar> = shapeHumanEar(head, own.identity().earPair.left);
  const edge = Array.from({ length: 48 }, (_, i) => {
    const [x, y, z]: AutoMovieVector3Tuple = ear.place(ear.edge(i / 48));
    return { turn: i / 48, up: y - head.tragion[1], back: head.tragion[2] - z, off: x - head.side(y, z), rooted: ear.rooted(i / 48) };
  });
  const told: string = edge.map(({ turn, up, back, off, rooted }) => `${turn.toFixed(2)}: ${up.toFixed(0)} up ${back.toFixed(0)} back ${off.toFixed(1)} off, rooted ${rooted.toFixed(2)}`).join("\n");
  const top = edge.reduce((best, now) => now.up > best.up ? now : best);
  // At the height of the tragus the edge farthest back is what the survey reads.
  const level = edge.filter(({ up, back }) => Math.abs(up) < 8 && back > 10).reduce((best, now) => now.back > best.back ? now : best);
  // ESTIMATE: both readings spread by about 3 mm over people.
  assert.ok(Math.abs(top.off - EAR[name].top) < 3 && Math.abs(level.off - EAR[name].tragus) < 3, `top ${top.off.toFixed(1)}, back ${level.off.toFixed(1)}\n${told}`);
  // The front is attached down to 0.82 of the ear's length, by the same survey as its form. The lobe hangs free under that.
  const low: number = Math.min(...edge.map(({ up }) => up));
  const loose = edge.filter(({ up, back, off }) => back < -4 && off > 2 && up > top.up - 0.82 * (top.up - low));
  assert.deepEqual(loose, [], told);
  // The front of the lobe lies on the cheek with its own thickness. ESTIMATE: a lobe is 4 to 5 mm thick, and one that stands farther off is a plate beside the face.
  const plate = edge.filter(({ up, back, off }) => up < -20 && back < 2 && off > 5);
  if (!plate.length) return;
  const shell = drawHumanEar(ear).ear;
  const distance = AutoMovieGeometryLoftAssembly.prepareDistance(shell);
  const attachment = plate.flatMap(({ turn }) => [(turn + 47 / 48) % 1, turn].map((at) => {
    const point = ear.edge(at);
    const [x, y, z] = ear.place(ear.behind(at));
    // The back at the same turn can be well above the edge. Read the
    // actual shell across the gap at fixed height and depth as well.
    const placed = ear.place(point);
    const [left, up, ahead] = placed;
    const cheek = head.side(up, ahead);
    const steps = Math.max(1, Math.ceil(2 * Math.abs(left - cheek) / shell.detail));
    const across = Array.from({ length: steps + 1 }, (_, i) =>
      distance([cheek + (left - cheek) * i / steps, up, ahead]));
    const contact = ear.head(point[0], point[1]);
    const stand = point[2] - contact;
    const foot = ear.place([point[0], point[1], contact]);
    const flat = ear.flat(point);
    return `turn ${at}, root ${ear.rooted(at)}, plate ${point}, flat ${flat} gap ${flat[0] - head.side(flat[1], flat[2])}, ` +
      `placed ${placed}, back ${x},${y},${z} gap ${x - head.side(y, z)}, projection ${foot} gap ${foot[0] - head.side(foot[1], foot[2])}, ` +
      `along plate normal ${stand} mm, shell distances from cheek ${cheek} to edge at fixed height and depth in mm: ${across}`;
  }));
  assert.deepEqual(plate, [], [told, ...attachment].join("\n"));
});

test.each(["averageWoman", "averageMan"] as const)("no notch runs round the lids of %s where their skin goes under the head's", (name: "averageWoman" | "averageMan"): void => {
  const own = subject(name);
  const face: Laid = own.face();
  const { head, lids: [lid] } = face;
  const [skull, ring] = [own.band(lid.eye[1] - 30, lid.eye[1] + 35), drawHumanLids(head, lid)].map((sketch) => AutoMovieGeometryLoftAssembly.prepareDistance(sketch));
  /** The foremost place of a body before the face, only evaluated when both bodies stand behind -0.1 mm. */
  const foremost = (body: NonNullable<typeof skull>, x: number, y: number, z: number): number => {
    let ahead: number = 6;
    while (ahead > -6 && body([x, y, z + ahead]) > 0) ahead -= 0.25;
    let [outside, inside]: [number, number] = [ahead + 0.25, ahead];
    if (ahead <= -6) return -6;
    for (let i: number = 0; i < 8; ++i) {
      const middle: number = (outside + inside) / 2;
      if (body([x, y, z + middle]) > 0) outside = middle; else inside = middle;
    }
    return inside;
  };
  // Nearer to the eye the ring is the skin alone, with the lid's own form.
  const shares: readonly number[] = [lid.under, 0.56, 0.6, 0.64, 0.68, 0.76, 0.84, 0.92, 1, 1.1];
  const notches: string[] = [];
  for (let turn: number = 0; turn < 360; turn += 10) {
    const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
    for (const share of shares) {
      const way: number = AutoMovieGeometryMath.bracketedRoot((far: number): number => lid.beside(lid.middle[0] + far * cos, lid.middle[1] + far * sin) - share, 0, 60, 0.01);
      const [x, y]: [number, number] = [lid.eye[0] + lid.middle[0] + way * cos, lid.eye[1] + lid.middle[1] + way * sin];
      const z: number = head.front(x, y);
      // Either body containing (x, y, z - 0.1) guarantees its foremost surface lies at >= -0.1 mm.
      if (skull!([x, y, z - 0.1]) <= 0 || ring!([x, y, z - 0.1]) <= 0) continue;
      const lies: number[] = [skull!, ring!].map((body) => foremost(body, x, y, z));
      if (Math.max(...lies) < -0.1) notches.push(`${turn} degrees at ${share}: ${Math.max(...lies).toFixed(2)}`);
    }
  }
  // One of the two bodies carries the skin everywhere. A calliper reads a tenth of a millimetre.
  assert.deepEqual(notches, []);
});

/** Place of the form well inside the neck, where the head shows nothing of its own any more. */
const NECK: number = 0.5;
/** Contrasting profiles covering size, sex, age and build without whole-cast duplication. */
const VAULTS = ["averageWoman", "averageMan", "smallWoman", "largeMan", "heavyMan", "child"] as const;

test.for(VAULTS)("the vault of %s is half an ellipse over the glabella and over its widest place", async (name: typeof VAULTS[number], { annotate }): Promise<void> => {
  const face: Laid = subject(name).face();
  const { landmarks } = face.head;
  const { browRidge } = HUMAN_HEAD_FORM.swellings;
  const { eurion, opisthocranion } = HUMAN_HEAD_SITES.landmarks;
  const flat = (point: AutoMovieVector3Tuple): Flat => [point[2], point[1]];
  const midline: Flat[] = over(face, browRidge!.place + browRidge!.below, 90, opisthocranion.place, 270, 2);
  const sides: Flat[] = over(face, eurion.place, 0, eurion.place, 180, 0);
  const top: number = Math.max(...sides.map(([, y]) => y));
  const [, level]: AutoMovieVector3Tuple = landmarks.eurion;
  // IS 7692:1993, table 2. Read the widest level from the ear and
  // vertex, independently of the stations chosen to draw the vault.
  const ear = face.head.tragion[1];
  const levelOfVault = Math.max(landmarks.glabella[1], ear + 0.365 * (landmarks.vertex[1] - ear));
  assert.ok(Math.abs(level - levelOfVault) < 0.001, `${level} mm at the eurion, expected ${levelOfVault}`);
  // The published surface of a small woman departs from the two ellipses by as much, in millimetres (Robbins 1983, UMTRI-83-53-2 tables 4 and 9).
  // ESTIMATE: that is one head and no spread over people. For men and children the bound is borrowed until more surfaces are read.
  // The head forms of helmets have an oval of the power 2.1 (IS 7692:1993, table 2), which stands 1.7 % outside halfway between side and vertex.
  const lines = [
    { seen: "midline", points: midline, off: misfit(midline, flat(landmarks.glabella), flat(landmarks.opisthocranion), flat(landmarks.vertex)), least: -4, most: 4 },
    { seen: "sides", points: sides, off: misfit(sides, [landmarks.eurion[0], level], [-landmarks.eurion[0], level], [0, top]), least: -2, most: 2 + 0.017 * landmarks.eurion[0] },
  ];
  const [ahead, brow]: Flat = flat(landmarks.glabella);
  const forehead: string = midline.filter(([z, y]) => z > 0.5 * (ahead + landmarks.opisthocranion[2]) && y > brow)
    .map(([z, y]) => `${(ahead - z).toFixed(1)},${(y - brow).toFixed(0)}`).join(" ");
  await annotate(`${lines.map(({ seen, off, least, most }) => `${seen} ${Math.min(...off).toFixed(1)} to ${Math.max(...off).toFixed(1)} of ${least} to ${most.toFixed(1)}`).join("; ")}; behind and above the glabella ${forehead}`);
  assert.ok(lines.every(({ off, least, most }) => off.every((far) => far > least && far < most)), [
    ...lines.map(({ seen, points, off, least, most }) => `${seen} ${Math.min(...off).toFixed(1)} to ${Math.max(...off).toFixed(1)}, beyond ${least} and ${most.toFixed(1)} at ${
      points.flatMap(([x, y], i) => off[i]! > least && off[i]! < most ? [] : [`${x.toFixed(0)},${y.toFixed(0)}`]).join(" ")}`), sites(face),
  ].join("\n"));
});

test.each(VAULTS)("the back of %s goes from the vault into the nape in one round and one hollow", (name: typeof VAULTS[number]): void => {
  const own = subject(name);
  const { opisthocranion, eurion } = HUMAN_HEAD_SITES.landmarks;
  const face = own.face();
  // Below the hollow of the nape the skin rounds once more, over the prominent vertebra.
  const back: Flat[] = over(face, eurion.place, 90, NECK, opisthocranion.direction, 2);
  // ESTIMATE: a line that bends with a radius of five times the length of the head is straight to the eye.
  const straight: number = 1 / (5 * own.identity().length);
  const turns = bends(back).map((bend, i) => ({ bend, at: back[i + 1]! })).filter(({ bend }) => Math.abs(bend) > straight);
  const hollow: number = turns.findIndex(({ bend }) => bend < 0);
  const vertebra: number = turns.findIndex(({ bend }, i) => i > hollow && bend > 0);
  assert.ok(hollow >= 0 && (vertebra < 0 || turns.slice(vertebra).every(({ bend }) => bend > 0)),
    `radii after the round ${turns.slice(Math.max(0, hollow - 6)).map(({ bend, at: [x, y] }) => `${x.toFixed(0)},${y.toFixed(0)}:${(1 / bend).toFixed(0)}`).join(" ")}\n${behind(face)}\nneck ${behindNeck(face, face.neck)}`);
});

test.each(["averageWoman", "heavyMan"] as const)("a glabella that stands one millimetre farther out moves the vault of %s by no more", (name: "averageWoman" | "heavyMan"): void => {
  const own = subject(name);
  const identity: IAutoMovieHumanHeadIdentity = own.identity();
  const { glabella, nasion } = own.face().head.landmarks;
  const { eurion }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const [before, after] = [0, 1].map((more: number) => {
    const { head: { carry, tube } } = layWith(name, { ...identity, glabellaAheadOfNasion: glabella[2] - nasion[2] + more });
    return rise(eurion.place, tube.reach.to).flatMap((place) => [90, 45, 0, 270].map((turn) => ({ place, turn, form: tube.at(place, turn), skin: carry(tube.at(place, turn)) })));
  });
  const moves = before!.map(({ place, turn, form, skin }, i) =>
    ({ place, turn, form: AutoMovieGeometrySolidVector.sub(after![i]!.form, form), skin: AutoMovieGeometrySolidVector.sub(after![i]!.skin, skin) })).sort((a, b) => AutoMovieGeometrySolidVector.norm(b.skin) - AutoMovieGeometrySolidVector.norm(a.skin));
  // A calliper reads a tenth of a millimetre.
  assert.ok(AutoMovieGeometrySolidVector.norm(moves[0]!.skin) < 1.1, `the vault moves by ${AutoMovieGeometrySolidVector.norm(moves[0]!.skin).toFixed(4)} mm\n${[90, 45, 0, 270].map((turn) => {
    const { place, form, skin } = moves.find((move) => move.turn === turn)!;
    return `at ${place.toFixed(2)}/${turn} the form by ${form.map((part) => part.toFixed(2)).join(",")}, the skin by ${skin.map((part) => part.toFixed(2)).join(",")}`;
  }).join("\n")}`);
});

test.each(VAULTS)("the vault, the nape and the throat of %s reach every measure that sizes them", (name: typeof VAULTS[number]): void => {
  const notes = subject(name).notes();
  assert.deepEqual(notes.filter(({ node }) => node === "head").map(({ detail }) => detail), []);
});

type ITapes<T> = Record<"bitragionCoronalArc" | "bitragionSubnasaleArc" | "bitragionMentonArc", T>;

test.each(["averageWoman", "averageMan", "child"] as const)("every place of the head of %s lies on it, and it closes over its last sketch", (name: "averageWoman" | "averageMan" | "child"): void => {
  const own = subject(name);
  const { head } = own.face();
  const { rows, start, end } = own.headSketch();
  // The head and the neck under it are no longer than twice the head's own height, so no place lies farther from the ears.
  const far: number = 2 * own.identity().height;
  const middleOfEars: AutoMovieVector3Tuple = [0, head.tragion[1], head.tragion[2]];
  const lost: string[] = [[start!], ...rows, [end!]].flatMap((row, i) => row.flatMap((point, k) => (apart(point, middleOfEars) < far ? [] : [`${i}/${k} ${point.join()}`])));
  assert.deepEqual(lost, []);
  const last: readonly AutoMovieVector3Tuple[] = rows.at(-1)!;
  // A sketch starts behind and has its foremost point halfway round. Its points lie closer in front, so their mean is not its middle.
  const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(last[0]!, last[last.length / 2]!), 0.5);
  // That sketch lies so near to the end that the vault is flat in it to the eye.
  assert.ok(apart(end!, middle) < 1, `${end!.join()} over ${middle.join()}`);
});

/** Lengths of the skin from ear to ear over the head, under the nose and under the chin, each in the plane through both ears and its middle. */
function tapes(face: Laid): ITapes<number> {
  const { bitragionCoronalArc, bitragionSubnasaleArc, bitragionMentonArc }: ITapes<readonly AutoMovieVector3Tuple[]> = ways(face);
  const twice = (points: readonly AutoMovieVector3Tuple[]): number => 2 * points.slice(1).reduce((sum, point, i) => sum + apart(point, points[i]!), 0);
  return { bitragionCoronalArc: twice(bitragionCoronalArc), bitragionSubnasaleArc: twice(bitragionSubnasaleArc), bitragionMentonArc: twice(bitragionMentonArc) };
}

/** The left halves of these tapes. */
function ways({ head }: Laid): ITapes<readonly AutoMovieVector3Tuple[]> {
  const { tragion, tube, carry, landmarks: { subnasale, menton, vertex } } = head;
  const over = Array.from({ length: 30 }, (_, i) => 1.9 + (tube.reach.to - 1.9) * i / 30).flatMap((place): AutoMovieVector3Tuple[] => {
    const before = (turn: number): number => carry(tube.at(place, turn))[2] - tragion[2];
    // The vertex does not lie over the ears on every head, and the smallest rings round it run past the plane of the tape.
    return before(-80) < 0 && before(80) > 0 ? [carry(tube.at(place, AutoMovieGeometryMath.bracketedRoot(before, -80, 80, 1e-3)))] : [];
  });
  /** Beside the head, at shares of the way from the middle back to the ear. */
  const chord = ([, up, ahead]: AutoMovieVector3Tuple, share: number): Flat => [up + share * (tragion[1] - up), ahead + share * (tragion[2] - ahead)];
  const beside = (middle: AutoMovieVector3Tuple, from: number): AutoMovieVector3Tuple[] => Array.from({ length: 20 }, (_, i): AutoMovieVector3Tuple => {
    const [y, z]: Flat = chord(middle, from + (1 - from) * i / 20);
    return [head.side(y, z), y, z];
  });
  /** Before the lip and the cheek, where the skin faces ahead and no look from the side finds it, in the plane through the subnasale and both ears. */
  const lip: AutoMovieVector3Tuple[] = [5, 10, 15, 20, 25, 30].map((left): AutoMovieVector3Tuple => {
    const [y, z]: Flat = chord(subnasale, AutoMovieGeometryMath.bracketedRoot((share: number): number => {
      const [up, ahead]: Flat = chord(subnasale, share);
      return head.front(left, up) - ahead;
    }, -0.02, 0.5, 1e-4));
    return [left, y, z];
  });
  /** Round the chin and the cheek in the plane through the menton and both ears, up to the ear. Under the chin the skin faces down, and no look from the side finds it. */
  const [down, before]: Flat = [tragion[1] - menton[1], menton[2] - tragion[2]];
  const round: AutoMovieVector3Tuple[] = Array.from({ length: 28 }, (_, i): AutoMovieVector3Tuple => {
    const turn: number = 87 - 3 * i;
    return head.at(AutoMovieGeometryMath.bracketedRoot((place: number): number => {
      const [, y, z]: AutoMovieVector3Tuple = head.at(place, turn);
      return (y - menton[1]) * before + (z - menton[2]) * down;
    }, 1.15, 2.05, 1e-4), turn);
  }).filter(([, y]) => y < tragion[1] - 3);
  /** A tape is stretched over a hollow. Seen in its plane it only ever turns back to the ear. */
  const taut = (points: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => {
    const flat = ([x, y, z]: AutoMovieVector3Tuple): Flat => [x, AutoMovieGeometryMath.hypot(y - points[0]![1], z - points[0]![2])];
    const kept: AutoMovieVector3Tuple[] = [];
    for (const point of points) {
      while (kept.length > 1) {
        const [[a, b], [c, d], [e, f]] = [flat(kept.at(-2)!), flat(kept.at(-1)!), flat(point)];
        if ((c - a) * (f - d) > (d - b) * (e - c)) break;
        kept.pop();
      }
      kept.push(point);
    }
    return kept;
  };
  return {
    bitragionCoronalArc: [tragion, ...over.filter(([, y]) => y > tragion[1]), [0, vertex[1], tragion[2]]],
    bitragionSubnasaleArc: taut([subnasale, ...lip, ...beside(subnasale, (subnasale[2] - lip.at(-1)![2]) / (subnasale[2] - tragion[2])), tragion]),
    bitragionMentonArc: [menton, ...round, tragion],
  };
}

test.each(["averageWoman", "averageMan"] as const)("a tape from ear to ear over the skin of %s is as much longer as it was measured", (name: "averageWoman" | "averageMan"): void => {
  const own: ReturnType<typeof tapes> = subject(name).tapes();
  // The laws read a tape on their own places, and the skin runs between these. So two stated lengths are compared, not one with its reading.
  for (const key of ["bitragionCoronalArc", "bitragionSubnasaleArc", "bitragionMentonArc"] as const) {
    const faces: Laid[] = [0.99, 1.01].map((share) => layWith(name, { [key]: share * own[key] }));
    const [less, more]: number[] = faces.map((face) => tapes(face)[key]);
    const grown: number = (more! - less!) / (0.02 * own[key]);
    if (key === "bitragionSubnasaleArc")
      assert.ok(faces[1]!.head.landmarks.cheekbone[2] > faces[0]!.head.landmarks.cheekbone[2]);
    assert.ok(grown > 0.6 && grown < 1.4, `${key} of ${own[key].toFixed(1)} mm: 1 % less and more read ${less!.toFixed(1)} and ${more!.toFixed(1)}\n${faces.map((face) =>
      `${["zygion", "cheekbone", "buccal", "alarBase", "tragion"].map((site) => `${site} ${({ ...face.head.landmarks, tragion: face.head.tragion } as Record<string, AutoMovieVector3Tuple>)[site]!.map((part) => part.toFixed(1)).join()}`).join("; ")
      }; tape ${ways(face)[key].map((point) => point.map((part) => part.toFixed(1)).join()).join(" ")}`).join("\n")}`);
  }
});

test("the nape is deepest where it was measured to be", (): void => {
  const own = subject("averageMan");
  const deepest = ({ head: { at, tragion } }: Laid): Flat => Array.from({ length: 120 }, (_, i) => at(0.6 + i / 120, -90))
    .reduce<Flat>((best, [, y, z]) => z - tragion[2] > best[1] ? [tragion[1] - y, z - tragion[2]] : best, [0, -Infinity]);
  const [below, ahead]: Flat = deepest(own.face());
  const stated = { cervicalArrowApexBelowTragion: below + 20, cervicalArrowApexBehindTragion: 5 - ahead };
  const edited = layWith("averageMan", stated);
  const [under, before]: Flat = deepest(edited);
  // The hollow has a radius of about 90 mm, so within half a millimetre of its depth the skin runs on for 10 mm up and down.
  if (Math.abs(before - ahead + 5) < 1 && Math.abs(under - below - 20) < 10) return;
  const { tube, at, tragion } = edited.head;
  const relative = ([, y, z]: AutoMovieVector3Tuple) => [tragion[1] - y, tragion[2] - z];
  const profile = Array.from({ length: 120 }, (_, i) => {
    const p = 0.6 + i / 120;
    return { p, form: relative(tube.at(p, -90)), skin: relative(at(p, -90)) };
  });
  const peaks = (["form", "skin"] as const).map((key) => {
    const peak = profile.reduce((a, b) => a[key][1]! < b[key][1]! ? a : b);
    const i = profile.indexOf(peak);
    return { key, neighbours: profile.slice(Math.max(0, i - 1), i + 2) };
  });
  assert.fail(`from ${below.toFixed(1)} under and ${(-ahead).toFixed(1)} behind the ear to ${under.toFixed(1)} and ${(-before).toFixed(1)}, ` +
    JSON.stringify({ stated, peaks }));
});

test("every stated measure of the head moves the face, the ears or the eyes", (): void => {
  const own = subject("smallWoman");
  const { params } = own;
  const full: IAutoMovieHumanHeadIdentity = complete(own);
  const original = inputs({ ...params, head: full });
  let layouts = 0;
  const shared: string[] = [];
  // Use a lightweight circular neck on the subject's neck axis so head-parameter
  // sensitivity stays isolated from trunk loft evaluation.
  const neckRoot = own.joints().neck!;
  const neckAtlas = own.joints().atlas!;
  const neckRadius: number = own.measures().neckCircumference / (2 * Math.PI);
  const neck: IHumanNeck = {
    at: (place, turn) => [
      neckRadius * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)),
      neckRoot[1] + (neckAtlas[1] - neckRoot[1]) * place / 2,
      neckRoot[2] + (neckAtlas[2] - neckRoot[2]) * place / 2 + neckRadius * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)),
    ],
  };
  function layout(change: typeof original): Laid {
    ++layouts;
    return layHumanFace(change.joints, change.measures, change.identity, neck, []);
  }
  const face = layout(original);
  const base = parts(face, full, true);
  const skull = carrierInputs(original.identity);
  function edited(head: IAutoMovieHumanHeadIdentity, field: string): Laid {
    const change = inputs({ ...params, head });
    if (!isDeepStrictEqual(change.joints, original.joints) ||
        !isDeepStrictEqual(carrierInputs(change.identity), skull)) return layout(change);
    shared.push(field);
    return layHumanOpenings(face.head, change.joints, change.measures, change.identity);
  }
  const still: string[] = [];
  for (const path of leaves(full)) {
    if (path.join(".") in UNSEEN) continue;
    const head: IAutoMovieHumanHeadIdentity = structuredClone(full);
    // An offset that was measured stands before the way from the tragion to the same point.
    const twin: "subnasaleAheadOfGlabella" | "pogonionAheadOfGlabella" | undefined = TWIN[path.join(".")];
    if (twin) delete head[twin];
    const nostril: boolean = path.some((key) => /nose|nasal/iu.test(key));
    const from = twin ? parts(edited(head, "without " + twin), head, nostril) : base;
    const node = path.slice(0, -1).reduce((at, key) => at[key] as Record<string, unknown>, head as unknown as Record<string, unknown>);
    const key: string = path.at(-1)!;
    const before: number = node[key] as number;
    // A larger step of one chord would contradict the others, which stay as they were read. The nose follows the midline of the face.
    node[key] = before + 0.0005 * Math.max(Math.abs(before), 20);
    const field: string = path.join(".");
    if (path[0] === "earPair") {
      const resolved = humanHeadAnatomyResolve({ ...params, head }, original.measures);
      assert.deepEqual(resolved.earPair.right, original.identity.earPair.right);
      const ear = shapeHumanEar(face.head, resolved.earPair.left);
      if (!moves(earPoints(ear), base.ear)) still.push(field);
      if (key === "helixWidth") assert.equal(ear.helix, node[key]);
      if (key === "breadth" || key === "protrusion")
        assert.ok(ear.wide > shapeHumanEar(face.head, full.earPair.left).wide);
      continue;
    }
    const changed = edited(head, field);
    if (path[1] === "eyeGlobe" || path[1] === "eyePair" || path[1] === "intercanthalWidth") {
      const [lid, other] = changed.lids;
      if (!moves(lidPoints(lid), base.lids)) still.push(field);
      if (path[2] === "left") {
        assert.ok(other, field);
        assert.deepEqual(lidPoints(other), lidPoints(face.lids[1] ?? face.lids[0]), field);
      }
      if (key === "creaseDepth") assert.equal(lid.crease.depth, node[key]);
      if (key === "creaseHeight") assert.equal(lid.crease.height, node[key]);
      if (key === "palpebralFissureHeight") assert.equal(2 * lid.half[1], node[key]);
      continue;
    }
    if (path[1] === "mouth") {
      if (!moves(lipPoints(changed), base.lips)) still.push(field);
      if (key === "width") assert.equal(2 * changed.mouth.half, node[key]);
      continue;
    }
    if (path[1] === "nose") {
      const { nose } = changed.head;
      if (key === "width") assert.equal(2 * nose.half, node[key]);
      if (key === "nostrilLength") assert.equal(nose.nostril.length, node[key]);
      if (key === "nostrilBreadth") assert.equal(nose.nostril.breadth, node[key]);
      if (key === "nostrilAngle") assert.ok(nose.nostril.turned > face.head.nose.nostril.turned);
      const open = moves(drawHumanNostril(nose).rows.flat(), base.nostril);
      if (!open && (key.startsWith("nostril") || !moves(nosePoints(changed), base.nose))) still.push(field);
      continue;
    }
    // Check direct landmarks and lids before scanning the 260 skin stations lazily.
    if (moves(landmarkPoints(changed), from.landmarks)) continue;
    if (moves(lidPoints(changed.lids[0]), from.lids)) continue;
    if (skinMoved(changed, from.skin)) continue;
    if (moves(lipPoints(changed), from.lips)) continue;
    if (moves(earPoints(shapeHumanEar(changed.head, head.earPair.left)), from.ear)) continue;
    if (nostril && (moves(nosePoints(changed), from.nose) ||
      moves(drawHumanNostril(changed.head.nose).rows.flat(), from.nostril))) continue;
    still.push(field);
  }
  assert.deepEqual(still, [], JSON.stringify({ still, layouts, shared }));
  // Both crease dimensions and the three local lip heights below are
  // stated by complete(). None requires fitting the skull a second time.
  for (const field of [
    "face.eyePair.left.creaseDepth", "face.eyePair.left.creaseHeight",
    "face.mouth.cupidsBowHeight", "face.mouth.commissureDrop", "face.mouth.tubercleHeight",
  ]) assert.ok(shared.includes(field), JSON.stringify({ field, layouts, shared }));
});

/** Omit only the local controls read by openHumanLids and closeHumanLips.
 * Fissure length and vermilion heights also set measured cranial sites. */
function carrierInputs(head: IAutoMovieHumanHeadIdentity) {
  const { face: { mouth, eyePair, ...face }, ...rest } = head;
  const { cupidsBowHeight, tubercleHeight, commissureDrop, ...lips } = mouth;
  const { creaseDepth, creaseHeight, palpebralFissureHeight, canthalTilt, ...left } = eyePair.left;
  return { ...rest, face: { ...face, mouth: lips, eyePair: { ...eyePair, left } } };
}

/** Measures that no drawing of the face at rest can show, with what reads them. */
const UNSEEN: Readonly<Record<string, string>> = {
  mouthOpening: "how far the jaw opens", mandibularLaterotrusion: "how far the jaw goes aside", mandibularProtrusion: "how far the jaw comes forward",
  jawAheadOfTragion: "where the jaw turns", jawBelowTragion: "where the jaw turns", "face.eyeGlobe.left.pupilDiameter": "the drawing of the iris",
};

/** Offsets that place the same point as a way from the tragion. */
const TWIN: Readonly<Record<string, "subnasaleAheadOfGlabella" | "pogonionAheadOfGlabella">> = {
  tragionSubnasaleDepth: "subnasaleAheadOfGlabella", tragionGnathionDepth: "pogonionAheadOfGlabella",
};

/** Every measure of a person's head. Those that nobody stated are read on the face drawn without them. */
function complete(own: ISubject): IAutoMovieHumanHeadIdentity {
  const identity: IAutoMovieHumanHeadIdentity = own.identity();
  const face: Laid = own.face();
  const { head, lids: [lid], landmarks: { exocanthion } } = face;
  const { nasion, glabella, subnasale, pronasale, pogonion, menton, stomion, vertex } = head.landmarks;
  const globe = { diameter: 24, axialLength: 23.6, cornealRadius: 7.8, irisDiameter: 11.8, pupilDiameter: 3.5 };
  const both = <T extends object>(one: T): { left: T; right: T } => ({ left: { ...one }, right: { ...one } });
  return {
    ...identity,
    jawAheadOfTragion: 13, jawBelowTragion: 32, mandibularProtrusion: 8, submentalInclination: 20, upperLipProtrusion: 3, lowerLipProtrusion: 2,
    ...own.tapes(), cervicalArrowApexBehindTragion: 60, cervicalArrowApexBelowTragion: 90,
    subnasaleAheadOfGlabella: subnasale[2] - glabella[2], pogonionAheadOfGlabella: pogonion[2] - glabella[2],
    glabellaAheadOfNasion: glabella[2] - nasion[2], glabellaAboveNasion: glabella[1] - nasion[1], pogonionAboveMenton: pogonion[1] - menton[1],
    tragionNasionDepth: apart(head.tragion, nasion), tragionSubnasaleDepth: apart(head.tragion, subnasale), tragionGnathionDepth: apart(head.tragion, menton),
    bitragionBreadth: 2 * head.tragion[0], nasalBridgeLength: apart(nasion, pronasale), tragionTopOfHead: vertex[1] - head.tragion[1],
    exocanthionBelowNasion: nasion[1] - exocanthion[1], interpupillaryDistance: 2 * lid.eye[0], corneaBehindNasion: nasion[2] - lid.eye[2] - lid.cornea(lid.radius, 0, 0),
    upperFacialHeight: apart(nasion, stomion), upperLipHeight: apart(subnasale, stomion),
    face: {
      ...identity.face,
      eyePair: both({ ...identity.face.eyePair.left, canthalTilt: 6, creaseHeight: 7, creaseDepth: 1.6 }), eyeGlobe: both(globe),
      nose: { ...identity.face.nose, nostrilLength: 9, nostrilBreadth: 6, nostrilAngle: 24 },
      mouth: { ...identity.face.mouth, cupidsBowHeight: 1, commissureDrop: 1, tubercleHeight: 0.6 },
    },
    earPair: both({
      ...identity.earPair.left, lobuleLength: 17, conchaLength: 25, conchaBreadth: 17, conchaDepth: 13, helixWidth: 3, scaphaWidth: 5, antihelixWidth: 5, attachmentDrop: 18, plateThickness: 5,
    }),
  };
}

/** Paths of the measures, of the left side alone where both sides have one. */
function leaves(node: object, path: readonly string[] = []): string[][] {
  return Object.entries(node).flatMap(([key, value]): string[][] =>
    key === "right" ? [] : typeof value === "number" ? [[...path, key]] : value && typeof value === "object" ? leaves(value, [...path, key]) : []);
}

/** Inputs shared by two readings of the same head, in millimetres. */
function inputs(params: IAutoMovieHumanParameters) {
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  return { measures, joints, identity };
}

function moves(points: readonly AutoMovieVector3Tuple[], original: readonly AutoMovieVector3Tuple[]): boolean {
  assert.equal(points.length, original.length);
  return points.some((point, i) => apart(point, original[i]!) >= 1e-6);
}

function landmarkPoints({ head }: Laid): AutoMovieVector3Tuple[] {
  return [head.tragion, ...Object.values(head.landmarks)];
}

function skinMoved({ head }: Laid, original: readonly AutoMovieVector3Tuple[]): boolean {
  let index: number = 0;
  for (let i: number = 0; i <= 19; ++i)
    for (let turn: number = -90; turn <= 90; turn += 15) {
      if (apart(head.at(1 + i / 10, turn), original[index]!) >= 1e-6) return true;
      ++index;
    }
  return false;
}

function parts(face: Laid, head: IAutoMovieHumanHeadIdentity, nostril: boolean) {
  return {
    landmarks: landmarkPoints(face),
    skin: regions(face),
    lids: lidPoints(face.lids[0]),
    lips: lipPoints(face),
    ear: earPoints(shapeHumanEar(face.head, head.earPair.left)),
    nose: nostril ? nosePoints(face) : [],
    nostril: nostril ? drawHumanNostril(face.head.nose).rows.flat() : [],
  };
}

function nosePoints(face: Laid): AutoMovieVector3Tuple[] {
  return Object.values(drawHumanNose(face.head.nose)).flatMap(({ rows }) => rows.flat());
}

function earPoints(ear: ReturnType<typeof shapeHumanEar>): AutoMovieVector3Tuple[] {
  return Array.from({ length: 24 }, (_, i) => i / 24).flatMap((turn): AutoMovieVector3Tuple[] => [
    ...[ear.edge, ear.rim, ear.foot, ear.furrow, ear.behind].map((line): AutoMovieVector3Tuple => ear.place(line(turn))), [ear.rooted(turn), ear.helix, ear.wide],
  ]);
}

function lidPoints(lid: Laid["lids"][0]): AutoMovieVector3Tuple[] {
  return [
    ...(["upper", "lower"] as const).flatMap((side) => [0, 0.25, 0.5, 0.75, 1].map((share): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.add(lid.eye, lid.margin(share, side)))),
    [lid.crease.height, lid.crease.depth, lid.axial],
  ];
}

function lipPoints(face: Laid): AutoMovieVector3Tuple[] {
  return [...face.vermilion.upper, ...face.vermilion.lower, face.landmarks.stomion, face.landmarks.cheilion];
}

/** The same 260 skin sites on each head in station order. */
function regions({ head }: Laid): AutoMovieVector3Tuple[] {
  const found: AutoMovieVector3Tuple[] = [];
  for (let i: number = 0; i <= 19; ++i)
    for (let turn: number = -90; turn <= 90; turn += 15)
      found.push(head.at(1 + i / 10, turn));
  return found;
}

function lay(params: IAutoMovieHumanParameters, notes: IAutoMovieConstructionDiagnostic[] = []): LaidWithNeck {
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const neck = layHumanTestNeck(joints, measures, identity);
  return Object.assign(layHumanFace(joints, measures, identity, neck, notes), { neck });
}

/** A point seen along one axis of the body: across and up. */
type Flat = readonly [number, number];

/** Places from one to the pole of the form, closer together where the skin closes. */
function rise(from: number, to: number): number[] {
  return Array.from({ length: 81 }, (_, i): number => to - (to - from) * (1 - i / 80) * (1 - i / 80));
}

/** The line of the skin over the pole of the form from one place and direction to another, seen along an axis of the body. */
function over({ head: { tube, at } }: Laid, from: number, there: number, to: number, back: number, across: 0 | 2): Flat[] {
  return resample([
    ...rise(from, tube.reach.to).map((place) => at(place, there)), ...rise(to, tube.reach.to).reverse().map((place) => at(place, back)),
  ].map((point): Flat => [point[across], point[1]]));
}

/** How far each point stands outside the half ellipse on the base from one point to another that passes through a third one. */
function misfit(points: readonly Flat[], from: Flat, to: Flat, through: Flat): number[] {
  const half: number = AutoMovieGeometryMath.hypot(to[0] - from[0], to[1] - from[1]) / 2;
  const [x, y]: Flat = [(to[0] - from[0]) / (2 * half), (to[1] - from[1]) / (2 * half)];
  const seen = (point: Flat): Flat => {
    const [a, b]: Flat = [point[0] - (from[0] + to[0]) / 2, point[1] - (from[1] + to[1]) / 2];
    return [a * x + b * y, Math.abs(a * y - b * x)];
  };
  const [along, up]: Flat = seen(through);
  const height: number = up / Math.sqrt(1 - along * along / (half * half));
  return points.map((point): number => {
    const [a, b]: Flat = seen(point);
    return AutoMovieGeometryMath.hypot(a, b) * (1 - 1 / AutoMovieGeometryMath.hypot(a / half, b / height));
  });
}

/** Landmarks that the map takes farther than two millimetres, from the eye: left, up and forward on the form, and on the person. */
function sites({ head: { tube, landmarks }, lids: [{ eye }] }: Laid): string {
  const seen = (point: AutoMovieVector3Tuple): string => [point[0], point[1] - eye[1], point[2] - eye[2]].map((part) => part.toFixed(0)).join(",");
  return Object.entries(HUMAN_HEAD_SITES.landmarks).flatMap(([site, { place, direction }]) => {
    const [from, to] = [tube.at(place, direction), landmarks[site as keyof typeof landmarks]];
    return apart(from, to) > 2 ? [`${site} ${seen(from)} to ${seen(to)}`] : [];
  }).join("; ");
}

/** Points along a line at equal steps of about eight millimetres, over which a bend is seen as one. */
function resample(points: readonly Flat[]): Flat[] {
  const way: number[] = [0];
  for (let i: number = 1; i < points.length; ++i) way.push(way[i - 1]! + AutoMovieGeometryMath.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  const count: number = Math.round(way.at(-1)! / 8);
  return Array.from({ length: count + 1 }, (_, k): Flat => {
    // Rounding may put the last place past the end of the line.
    const at: number = Math.min(way.at(-1)!, way.at(-1)! * k / count);
    const i: number = Math.max(1, way.findIndex((far) => far >= at));
    const share: number = (at - way[i - 1]!) / (way[i]! - way[i - 1]!);
    return [0, 1].map((axis) => points[i - 1]![axis]! + share * (points[i]![axis]! - points[i - 1]![axis]!)) as unknown as Flat;
  });
}

/** How far a line over the head turns downward for each millimetre, at each of its inner points. */
function bends(points: readonly Flat[]): number[] {
  const way: number = Math.sign(points.at(-1)![0] - points[0]![0]);
  return points.slice(1, -1).map(([x, y], i): number => {
    const [a, b]: [Flat, Flat] = [points[i]!, points[i + 2]!];
    const [from, to]: [Flat, Flat] = [[x - a[0], y - a[1]], [b[0] - x, b[1] - y]];
    const turn: number = AutoMovieGeometryMath.atan2(from[1] * to[0] - from[0] * to[1], from[0] * to[0] + from[1] * to[1]);
    return way * turn / ((AutoMovieGeometryMath.hypot(...from) + AutoMovieGeometryMath.hypot(...to)) / 2);
  });
}

function apart(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a, b));
}

/** The skin from the menton to the throat: millimetres behind the menton and below it. */
function under({ head }: Laid): { readonly back: number; readonly down: number }[] {
  const { menton, cervical }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const [, height, ahead] = head.landmarks.menton;
  return Array.from({ length: 40 }, (_, i) => {
    const [, y, z] = head.at(menton.place + (cervical.place - menton.place) * (i + 1) / 40, menton.direction);
    return { back: ahead - z, down: height - y };
  });
}

/** Every fourth place under the chin and the first one, in the words of a failure. */
function floor(face: Laid): string {
  return under(face).filter((_, i) => i === 0 || i % 4 === 3).map(({ back, down }) => `${back.toFixed(1)}:${down.toFixed(1)}`).join(" ");
}

/** The back from the opisthocranion down: millimetres ahead of it and below it on the form, and how far the map takes each place ahead and up. */
function behind({ head }: Laid): string {
  const [, height, ahead] = head.landmarks.opisthocranion;
  return [2.58, 2.3, 2, 1.85, 1.7, 1.6, 1.52, 1.45, 1.38, 1.3, 1.2, 1.12, 1, 0.8, 0.5, 0].map((place): string => {
    const from: AutoMovieVector3Tuple = head.tube.at(place, 270);
    const [, up, on] = AutoMovieGeometrySolidVector.sub(head.carry(from), from);
    return `${place}: ${(from[2] - ahead).toFixed(1)},${(height - from[1]).toFixed(1)} by ${on.toFixed(1)},${up.toFixed(1)}`;
  }).join("  ");
}

/** The back of the person's own neck from below, in the same millimetres. */
function behindNeck({ head }: Laid, neck: IHumanNeck): string {
  const [, height, ahead] = head.landmarks.opisthocranion;
  return Array.from({ length: 16 }, (_, i): string => {
    const [, y, z] = neck.at(i / 10, -90);
    return `${(i / 10).toFixed(1)}: ${(z - ahead).toFixed(1)},${(height - y).toFixed(1)}`;
  }).join("  ");
}

/** The profile from the chin to the throat: millimetres behind the menton and below it. */
function throat({ head }: Laid): string {
  const [, height, ahead] = head.landmarks.menton;
  return [1.3, 1.2227, 1.18, 1.14, 1.1, 1.0589, 1, 0.9, 0.8, 0.65, 0.55, 0.35, 0.25, 0].map((place): string => {
    const [, y, z] = head.carry(head.tube.at(place, 90));
    return `${place}: ${(ahead - z).toFixed(1)},${(height - y).toFixed(1)}`;
  }).join("  ");
}
