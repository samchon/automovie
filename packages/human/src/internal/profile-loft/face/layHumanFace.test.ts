import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanHeadIdentity, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { drawHumanNostril } from "./drawHumanNostril";
import { layHumanFace } from "./layHumanFace";
import { shapeHumanEar } from "./shapeHumanEar";

type Laid = ReturnType<typeof layHumanFace>;

test("facial profiles keep each eye's globe at a fixed symmetric bind", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  const bind: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const joints: typeof bind = { ...bind, rightEye: reflectHumanPoint(bind.leftEye!) };
  const eyeGlobe: NonNullable<typeof head.face.eyeGlobe> = { left: { diameter: 24 }, right: { diameter: 26 } };
  const face: typeof head.face = { ...head.face, eyeGlobe, eyePair: { left: head.face.eyePair.left, right: head.face.eyePair.left } };
  const { lids } = layHumanFace(joints, measures, { ...head, face }, layHumanTrunk(joints, measures).neck, []);
  assert.deepEqual(lids.map((lid: typeof lids[number]): number | undefined => lid?.radius), [12, 13]);
  assert.notDeepEqual(lids[0].margin(0.5, "upper"), lids[1]!.margin(0.5, "upper"));
});

test.each(["smallWoman", "largeMan"] as const)("the skin under the chin has the stated submental inclination on %s", (name: "smallWoman" | "largeMan"): void => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const laid: Laid[] = [10, 35].map((submentalInclination: number): Laid => lay({ ...params, head: { ...params.head, submentalInclination } }));
  const drawn: number[] = laid.map(inclination);
  // An angle of the profile is read on a person to about a degree, so nobody sees a smaller miss.
  assert.ok(Math.abs(drawn[0]! - 10) < 1 && Math.abs(drawn[1]! - 35) < 1,
    `10 and 35 degrees stated, ${JSON.stringify(drawn)} drawn\n${laid.map(floor).join("\n")}\n${laid.map(throat).join("\n")}`);
});

test.each(["averageWoman", "averageMan", "heavyMan"] as const)("the skin under the chin of %s runs back from the menton", (name: "averageWoman" | "averageMan" | "heavyMan"): void => {
  const face: Laid = lay(HUMAN_TEST_PEOPLE[name].params);
  const { menton, cervical } = HUMAN_HEAD_SITES.landmarks;
  const ahead: number[] = Array.from({ length: 21 }, (_, i): number =>
    face.head.carry(face.head.tube.at(menton.place + (cervical.place - menton.place) * i / 20, menton.direction))[2]);
  assert.ok(ahead.every((z: number, i: number): boolean => i === 0 || z < ahead[i - 1]!), throat(face));
});

test.for([...Object.keys(HUMAN_TEST_PEOPLE), "eli", "alex"] as (keyof typeof HUMAN_TEST_PEOPLE | "eli" | "alex")[])("the form of %s lies so near to the landmarks that a reach of half the head's height turns no skin over", async (name, { annotate }): Promise<void> => {
  const params: IAutoMovieHumanParameters = person(name);
  const { head: { tube, landmarks } } = lay(params);
  // No measure names a place for the mastoid or the nape, so they only follow.
  const ways = Object.entries(HUMAN_HEAD_SITES.landmarks).filter(([site]) => site !== "mastoid" && site !== "nape").map(([site, { place, direction }]) =>
    ({ site, way: V.sub(landmarks[site as keyof typeof landmarks], tube.at(place, direction)) })).sort((a, b) => V.norm(b.way) - V.norm(a.way));
  const { height }: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params);
  const reach: number = height / 2;
  // The widest gap that the map has to cross runs over the back of the vault, from the vertex to the opisthocranion.
  const { vertex, opisthocranion } = HUMAN_HEAD_SITES.landmarks;
  const gap: number = apart(tube.at(vertex.place, vertex.direction), tube.at(opisthocranion.place, opisthocranion.direction));
  await annotate(`head ${height.toFixed(1)} mm, gap over the vault ${gap.toFixed(1)}, 1.5 of it ${(1.5 * gap).toFixed(1)}; longest way ${ways[0]!.site} ${V.norm(ways[0]!.way).toFixed(1)}, 4.3 of it ${(4.3 * V.norm(ways[0]!.way)).toFixed(1)}`);
  // The map reaches farther than half the head, so what holds for that shorter reach holds for the map.
  assert.ok(1.5 * gap >= reach, `the map reaches ${(1.5 * gap).toFixed(1)} mm`);
  // The kernel (1 - d)^5 (5d + 1) falls by 2.458 a reach where it is steepest, at a fifth of it, and three axes may add up to the root of three of that.
  assert.ok(2.458 * Math.sqrt(3) * V.norm(ways[0]!.way) < reach,
    `reach ${reach.toFixed(0)} mm; left, up and forward: ${ways.map(({ site, way }) => `${site} ${way.map((part) => part.toFixed(1)).join(",")}`).join("; ")}`);
});

/** The survey's mean of the lowest point of the bony socket's edge, behind the sellion on women and on men (Gordon et al. 1989, NATICK/TR-89/044). */
const SOCKET = { averageWoman: 12.9, averageMan: 16.2 } as const;

test.for(["averageWoman", "averageMan"] as const)("the eyes of %s stand as far behind the root of the nose as surgeons measure it", async (name, { annotate }): Promise<void> => {
  const { head, lids: [{ eye, margin, cornea, radius }], landmarks: { nasion, tragion, exocanthion } } = lay(person(name));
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

test.for(["averageWoman", "averageMan"] as const)("the nose of %s has an underside with the nostrils in it, between two wings", async (name, { annotate }): Promise<void> => {
  const params: IAutoMovieHumanParameters = person(name);
  const { head } = lay(params);
  const { alare, subnasale, pronasale } = head.landmarks;
  const degrees = (up: number, ahead: number): number => AutoMovieGeometryMath.atan2(up, ahead) * 180 / Math.PI;
  const { rows: [, rim] } = drawHumanNostril(head, humanHeadAnatomyResolve(params).face.nose);
  // The way round the opening gives the square to its plane.
  const square: AutoMovieVector3Tuple = V.unit(rim!.reduce<AutoMovieVector3Tuple>((sum, point, i) => V.add(sum, V.cross(point, rim![(i + 1) % rim!.length]!)), [0, 0, 0]))!;
  const slope: number = degrees(Math.abs(square[2]), Math.abs(square[1]));
  const { rise: stated, spread } = UNDERSIDE[name];
  // The skin at the widest place of the wing, by its two ways there.
  const { place, direction } = HUMAN_HEAD_SITES.landmarks.alare;
  const near = (p: number, turn: number): AutoMovieVector3Tuple => V.sub(head.carry(head.tube.at(place + p, direction + turn)), alare);
  const faces: AutoMovieVector3Tuple = V.unit(V.cross(near(0.001, 0), near(0, 0.1)))!;
  const aside: number = AutoMovieGeometryMath.acos(Math.min(1, Math.abs(faces[0]))) * 180 / Math.PI;
  const grid: string = Array.from({ length: 11 }, (_, i): number => 16 - 2 * i).map((up) => `${up}: ${[0, 3, 6, 9, 12, 15, 18, 21, 25, 30].map((left) =>
    (head.front(left, subnasale[1] + up) - subnasale[2]).toFixed(1)).join(" ")}`).join("\n");
  const span = (axis: 0 | 1 | 2): string => [Math.min, Math.max].map((most) => (most(...rim!.map((point) => point[axis])) - (axis === 0 ? 0 : subnasale[axis])).toFixed(1)).join(" to ");
  await annotate(`from the subnasale: tip ${(pronasale[1] - subnasale[1]).toFixed(1)} up, ${(pronasale[2] - subnasale[2]).toFixed(1)} ahead; wing ${alare.map((part, axis) => (part - (axis ? subnasale[axis]! : 0)).toFixed(1)).join(", ")}, faces ${aside.toFixed(0)} degrees off aside; `
    + `opening rises ${slope.toFixed(0)} degrees, the underside of the survey ${stated.toFixed(0)}; it lies ${span(0)} aside, ${span(1)} up, ${span(2)} ahead\nskin ahead of the subnasale at 0 3 6 9 12 15 18 21 25 30 aside, by height\n${grid}`);
  assert.ok(Math.abs(slope - stated) < spread,`the opening rises ${slope.toFixed(1)} degrees, the underside of the nose ${stated.toFixed(1)}`);
  // The wing is widest where its skin faces aside; an eighth of a turn is the least that tells a side from a front.
  assert.ok(aside < 45, `the skin at the wing faces ${aside.toFixed(1)} degrees off aside`);
});

/** Place of the form well inside the neck, where the head shows nothing of its own any more. */
const NECK: number = 0.5;
/** People whose heads differ most in size, sex, age and fat. */
const VAULTS = ["averageWoman", "averageMan", "smallWoman", "largeMan", "heavyMan", "child", "eli", "alex"] as const;

test.for(VAULTS)("the vault of %s is half an ellipse over the glabella and over its widest place", async (name: typeof VAULTS[number], { annotate }): Promise<void> => {
  const face: Laid = lay(person(name));
  const { landmarks } = face.head;
  const { browRidge } = HUMAN_HEAD_FORM.swellings;
  const { eurion, opisthocranion } = HUMAN_HEAD_SITES.landmarks;
  const flat = (point: AutoMovieVector3Tuple): Flat => [point[2], point[1]];
  const midline: Flat[] = over(face, browRidge!.place + browRidge!.below, 90, opisthocranion.place, 270, 2);
  const sides: Flat[] = over(face, eurion.place, 0, eurion.place, 180, 0);
  const top: number = Math.max(...sides.map(([, y]) => y));
  const [, level]: AutoMovieVector3Tuple = landmarks.eurion;
  // The published surface of a small woman departs from the two ellipses by as much, in millimetres (Robbins 1983, UMTRI-83-53-2 tables 4 and 9).
  // ESTIMATE: that is one head and no spread over people. For men and children the bound is borrowed until more surfaces are read.
  const lines = [
    { seen: "midline", points: midline, off: misfit(midline, flat(landmarks.glabella), flat(landmarks.opisthocranion), flat(landmarks.vertex)), most: 4 },
    { seen: "sides", points: sides, off: misfit(sides, [landmarks.eurion[0], level], [-landmarks.eurion[0], level], [0, top]), most: 2 },
  ];
  const [ahead, brow]: Flat = flat(landmarks.glabella);
  const forehead: string = midline.filter(([z, y]) => z > 0.5 * (ahead + landmarks.opisthocranion[2]) && y > brow)
    .map(([z, y]) => `${(ahead - z).toFixed(1)},${(y - brow).toFixed(0)}`).join(" ");
  await annotate(`${lines.map(({ seen, off, most }) => `${seen} ${Math.min(...off).toFixed(1)} to ${Math.max(...off).toFixed(1)} of ${most}`).join("; ")}; behind and above the glabella ${forehead}`);
  assert.ok(lines.every(({ off, most }) => off.every((far) => Math.abs(far) < most)), [
    ...lines.map(({ seen, points, off, most }) => `${seen} ${Math.min(...off).toFixed(1)} to ${Math.max(...off).toFixed(1)}, beyond ${most} at ${
      points.flatMap(([x, y], i) => Math.abs(off[i]!) < most ? [] : [`${x.toFixed(0)},${y.toFixed(0)}`]).join(" ")}`), sites(face),
  ].join("\n"));
});

test.each(VAULTS)("the back of %s goes from the vault into the nape in one round and one hollow", (name: typeof VAULTS[number]): void => {
  const params: IAutoMovieHumanParameters = person(name);
  const { opisthocranion, eurion } = HUMAN_HEAD_SITES.landmarks;
  const face: Laid = lay(params);
  // Below the hollow of the nape the skin rounds once more, over the prominent vertebra.
  const back: Flat[] = over(face, eurion.place, 90, NECK, opisthocranion.direction, 2);
  // ESTIMATE: a line that bends with a radius of five times the length of the head is straight to the eye.
  const straight: number = 1 / (5 * humanHeadAnatomyResolve(params).length);
  const turns = bends(back).map((bend, i) => ({ bend, at: back[i + 1]! })).filter(({ bend }) => Math.abs(bend) > straight);
  const hollow: number = turns.findIndex(({ bend }) => bend < 0);
  const vertebra: number = turns.findIndex(({ bend }, i) => i > hollow && bend > 0);
  assert.ok(hollow >= 0 && (vertebra < 0 || turns.slice(vertebra).every(({ bend }) => bend > 0)),
    `radii after the round ${turns.slice(Math.max(0, hollow - 6)).map(({ bend, at: [x, y] }) => `${x.toFixed(0)},${y.toFixed(0)}:${(1 / bend).toFixed(0)}`).join(" ")}\n${behind(face)}\nneck ${behindNeck(face, neckOf(params))}`);
});

test.each(["averageWoman", "heavyMan", "eli"] as const)("a glabella that stands one millimetre farther out moves the vault of %s by no more", (name: "averageWoman" | "heavyMan" | "eli"): void => {
  const params: IAutoMovieHumanParameters = person(name);
  const identity: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params);
  const { glabella, nasion } = lay(params).head.landmarks;
  const { eurion }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const [before, after] = [0, 1].map((more: number) => {
    const { head: { carry, tube } } = lay({ ...params, head: { ...identity, glabellaAheadOfNasion: glabella[2] - nasion[2] + more } });
    return rise(eurion.place, tube.reach.to).flatMap((place) => [90, 45, 0, 270].map((turn) => ({ place, turn, form: tube.at(place, turn), skin: carry(tube.at(place, turn)) })));
  });
  const moves = before!.map(({ place, turn, form, skin }, i) =>
    ({ place, turn, form: V.sub(after![i]!.form, form), skin: V.sub(after![i]!.skin, skin) })).sort((a, b) => V.norm(b.skin) - V.norm(a.skin));
  // A calliper reads a tenth of a millimetre.
  assert.ok(V.norm(moves[0]!.skin) < 1.1, `the vault moves by ${V.norm(moves[0]!.skin).toFixed(4)} mm\n${[90, 45, 0, 270].map((turn) => {
    const { place, form, skin } = moves.find((move) => move.turn === turn)!;
    return `at ${place.toFixed(2)}/${turn} the form by ${form.map((part) => part.toFixed(2)).join(",")}, the skin by ${skin.map((part) => part.toFixed(2)).join(",")}`;
  }).join("\n")}`);
});

test.each(VAULTS)("the vault, the nape and the throat of %s reach every measure that sizes them", (name: typeof VAULTS[number]): void => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  lay(person(name), notes);
  assert.deepEqual(notes.filter(({ node }) => node === "head").map(({ detail }) => detail), []);
});

test("every stated measure of the head moves the face, the ears or the eyes", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const full: IAutoMovieHumanHeadIdentity = complete(params);
  const base: ReturnType<typeof parts> = parts(params, full, true);
  const still: string[] = [];
  for (const path of leaves(full)) {
    if (path.join(".") in UNSEEN) continue;
    const head: IAutoMovieHumanHeadIdentity = structuredClone(full);
    const node = path.slice(0, -1).reduce((at, key) => at[key] as Record<string, unknown>, head as unknown as Record<string, unknown>);
    const key: string = path.at(-1)!;
    const before: number = node[key] as number;
    // A larger step of one chord would contradict the others, which stay as they were read.
    node[key] = before + 0.002 * Math.max(Math.abs(before), 20);
    const now: ReturnType<typeof parts> = parts(params, head, path.includes("nose"));
    const far: number = Math.max(...Object.entries(now).flatMap(([name, points]) => points.map((point, i) => apart(point, base[name]![i]!))));
    if (far < 1e-6) still.push(path.join("."));
  }
  assert.deepEqual(still, []);
});

/** Measures that no drawing of the face at rest can show, with what reads them. */
const UNSEEN: Readonly<Record<string, string>> = {
  mouthOpening: "how far the jaw opens", mandibularLaterotrusion: "how far the jaw goes aside", mandibularProtrusion: "how far the jaw comes forward",
  jawAheadOfTragion: "where the jaw turns", jawBelowTragion: "where the jaw turns", "face.eyeGlobe.left.pupilDiameter": "the drawing of the iris",
};

/** Every measure of a person's head. Those that nobody stated are read on the face drawn without them. */
function complete(params: IAutoMovieHumanParameters): IAutoMovieHumanHeadIdentity {
  const identity: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params);
  const { head, lids: [lid], landmarks: { exocanthion } } = lay({ ...params, head: identity });
  const { nasion, glabella, subnasale, pronasale, pogonion, menton, stomion, vertex } = head.landmarks;
  const globe = { diameter: 24, axialLength: 23.6, cornealRadius: 7.8, irisDiameter: 11.8, pupilDiameter: 3.5 };
  const both = <T extends object>(one: T): { left: T; right: T } => ({ left: { ...one }, right: { ...one } });
  return {
    ...identity,
    jawAheadOfTragion: 13, jawBelowTragion: 32, mandibularProtrusion: 8, submentalInclination: 20, upperLipProtrusion: 3, lowerLipProtrusion: 2,
    bitragionMentonArc: 304, bitragionSubnasaleArc: 276, bitragionCoronalArc: 333, cervicalArrowApexBehindTragion: 60, cervicalArrowApexBelowTragion: 90,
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

/** Points of the skin of the head, the lids, the lips, the ear and, if asked, the nostril. */
function parts(params: IAutoMovieHumanParameters, head: IAutoMovieHumanHeadIdentity, nostril: boolean): Record<string, readonly AutoMovieVector3Tuple[]> {
  const face: Laid = lay({ ...params, head });
  const [lid] = face.lids;
  const ear: ReturnType<typeof shapeHumanEar> = shapeHumanEar(face.head, head.earPair.left);
  const turns: number[] = Array.from({ length: 24 }, (_, i): number => i / 24);
  return {
    ...regions(face),
    lids: [
      ...(["upper", "lower"] as const).flatMap((side) => [0, 0.25, 0.5, 0.75, 1].map((share): AutoMovieVector3Tuple => V.add(lid.eye, lid.margin(share, side)))),
      [lid.crease.height, lid.crease.depth, lid.axial],
    ],
    lips: [...face.vermilion.upper, ...face.vermilion.lower, face.landmarks.stomion, face.landmarks.cheilion],
    ear: turns.flatMap((turn): AutoMovieVector3Tuple[] => [
      ...[ear.edge, ear.rim, ear.foot, ear.furrow, ear.behind].map((line): AutoMovieVector3Tuple => ear.place(line(turn))), [ear.rooted(turn), ear.helix, ear.wide],
    ]),
    ...(nostril && { nostril: drawHumanNostril(face.head, head.face.nose).rows.flat() }),
  };
}

/** Points of the skin of the head without its parts, by region. */
function regions({ head }: Laid): Record<string, AutoMovieVector3Tuple[]> {
  const found: Record<string, AutoMovieVector3Tuple[]> = {};
  for (let i: number = 0; i <= 19; ++i) for (let turn: number = -90; turn <= 90; turn += 15) {
    const place: number = 1 + i / 10;
    (found[`${place.toFixed(1)}/${turn}`] ??= []).push(head.carry(head.tube.at(place, turn)));
  }
  return found;
}

function person(name: keyof typeof HUMAN_TEST_PEOPLE | "eli" | "alex"): IAutoMovieHumanParameters {
  return name === "eli" || name === "alex" ? HUMAN_CAST[name]!.parameters : HUMAN_TEST_PEOPLE[name].params;
}

function lay(params: IAutoMovieHumanParameters, notes: IAutoMovieConstructionDiagnostic[] = []): Laid {
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  return layHumanFace(joints, measures, humanHeadAnatomyResolve(params, measures), layHumanTrunk(joints, measures).neck, notes);
}

function neckOf(params: IAutoMovieHumanParameters): IHumanNeck {
  return layHumanTrunk(humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)).neck;
}

/** A point seen along one axis of the body: across and up. */
type Flat = readonly [number, number];

/** Places from one to the pole of the form, closer together where the skin closes. */
function rise(from: number, to: number): number[] {
  return Array.from({ length: 81 }, (_, i): number => to - (to - from) * (1 - i / 80) * (1 - i / 80));
}

/** The line of the skin over the pole of the form from one place and direction to another, seen along an axis of the body. */
function over({ head: { tube, carry } }: Laid, from: number, there: number, to: number, back: number, across: 0 | 2): Flat[] {
  return resample([
    ...rise(from, tube.reach.to).map((place) => tube.at(place, there)), ...rise(to, tube.reach.to).reverse().map((place) => tube.at(place, back)),
  ].map((point): Flat => {
    const at: AutoMovieVector3Tuple = carry(point);
    return [at[across], at[1]];
  }));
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
  return V.norm(V.sub(a, b));
}

/** Degrees below the Frankfort plane of the line from the menton that touches the skin before the throat. */
function inclination(face: Laid): number {
  return Math.max(...under(face).map(({ fall }) => fall));
}

/** The skin from the menton to the throat: millimetres behind the menton, and how far each place falls, in degrees seen from there. */
function under({ head }: Laid): { readonly back: number; readonly fall: number }[] {
  const { menton, cervical }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const [, height, ahead] = head.landmarks.menton;
  return Array.from({ length: 40 }, (_, i) => {
    const [, y, z] = head.carry(head.tube.at(menton.place + (cervical.place - menton.place) * (i + 1) / 40, menton.direction));
    return { back: ahead - z, fall: AutoMovieGeometryMath.atan2(height - y, ahead - z) * 180 / Math.PI };
  });
}

/** Every fourth place under the chin and the first one, in the words of a failure. */
function floor(face: Laid): string {
  return under(face).filter((_, i) => i === 0 || i % 4 === 3).map(({ back, fall }) => `${back.toFixed(1)}:${fall.toFixed(1)}`).join(" ");
}

/** The back from the opisthocranion down: millimetres ahead of it and below it on the form, and how far the map takes each place ahead and up. */
function behind({ head }: Laid): string {
  const [, height, ahead] = head.landmarks.opisthocranion;
  return [2.58, 2.3, 2, 1.85, 1.7, 1.6, 1.52, 1.45, 1.38, 1.3, 1.2, 1.12, 1, 0.8, 0.5, 0].map((place): string => {
    const from: AutoMovieVector3Tuple = head.tube.at(place, 270);
    const [, up, on] = V.sub(head.carry(from), from);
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
