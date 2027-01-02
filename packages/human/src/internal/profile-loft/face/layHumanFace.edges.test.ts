import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { beforeAll, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { shareHumanJawSkin } from "../../face-motion/shareHumanJawSkin";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { readHumanNose } from "../../test/skin-rig/readHumanNose";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepOuterSkin } from "../keepOuterSkin";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { layHumanTrunk } from "../limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../limb/prepareHumanBodyDrawing";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { crossHumanLoft } from "../shared-topology/crossHumanLoft";
import { borderHumanJaw } from "./borderHumanJaw";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { floorHumanChin } from "./floorHumanChin";
import { layHumanFace } from "./layHumanFace";

type Name = "averageWoman" | "averageMan" | "heavyMan";
type Drawing = Name | "caio" | "luiza" | "karim";
type Laid = ReturnType<typeof layHumanFace>;

// Each test subject owns one drawing for this suite. Its two depth
// measurements share the same surface, prepared only when requested.
function prepare(name: Drawing) {
  const params = name === "caio" || name === "luiza" || name === "karim"
    ? HUMAN_CAST[name]!.parameters
    : HUMAN_TEST_PEOPLE[name].params;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const trunk = layHumanTrunk(joints, measures, [], undefined, floorHumanChin(joints.leftEye!, measures, identity));
  const face = layHumanFace(joints, measures, identity, trunk.neck, []);
  return { measures, joints, trunk, identity, face };
}

function subject(name: Drawing) {
  let drawing: ReturnType<typeof prepare> | undefined;
  let drawn: IHumanSkinSketch | undefined;
  const raw: AutoMovieVector3Tuple[] = [];
  let nose: ReturnType<typeof readHumanNose> | undefined;
  let surface: ReturnType<typeof prepareDepth> | undefined;
  const base = () => drawing ??= prepare(name);
  const face = () => base().face;
  function head(): IHumanSkinSketch {
    if (drawn) return drawn;
    const { head: original, lids, mouth } = face();
    drawn = drawHumanHead({ ...original, at: (place, turn) => {
      const point = original.at(place, turn);
      // The drawing sets both median columns exactly on the mirror.
      raw.push(Math.abs(turn) === 90 ? [0, point[1], point[2]] : point);
      return point;
    } }, lids, mouth);
    return drawn;
  }
  const read = (): ReturnType<typeof readHumanNose> => nose ??= readHumanNose(face(), head());
  return { base, head, face, read, raw, depth: () => surface ??= prepareDepth(face(), read()) };
}

let subjects: Readonly<Record<Drawing, ReturnType<typeof subject>>> | undefined;
beforeAll(() => {
  subjects = {
    averageWoman: subject("averageWoman"),
    averageMan: subject("averageMan"),
    heavyMan: subject("heavyMan"),
    caio: subject("caio"),
    luiza: subject("luiza"),
    karim: subject("karim"),
  };
  return () => { subjects = undefined; };
});

function noseOf(name: Name): ReturnType<typeof readHumanNose> {
  return subjects![name].read();
}

function lay(name: Name): Laid {
  return subjects![name].face();
}

function depth(name: Name): (left: number, up: number) => number {
  return subjects![name].depth();
}

/** The foremost skin of the face with its nose, over and ahead of the subnasale, in the joined skin. */
function prepareDepth(face: Laid, { mesh }: ReturnType<typeof readHumanNose>): (left: number, up: number) => number {
  const { subnasale } = face.head.landmarks;
  return (left, up) => {
    const ahead = mesh(left, up + subnasale[1]);
    assert.ok(ahead !== null, `Missing cheek at ${left} mm left, ${up} mm above subnasale`);
    return ahead - subnasale[2];
  };
}

/** A measured section starts in air or flesh and must cross the interface. */
function crossing(distance: (at: number) => number, from: number, to: number, precision: number): number {
  const a: number = distance(from);
  const b: number = distance(to);
  assert.ok(a * b < 0, `No crossing bracket from ${from} to ${to} mm; signed distances ${a}, ${b} mm`);
  return AutoMovieGeometryMath.bracketedRoot(distance, from, to, precision);
}

/** Degrees by which a line turns at each of its inner points. */
function turnsOf(line: readonly number[], step: number): number[] {
  const leans: number[] = line.slice(1).map((ahead, i) => AutoMovieGeometryMath.atan2(line[i]! - ahead, step) * 180 / Math.PI);
  return leans.slice(1).map((lean, i) => lean - leans[i]!);
}

test.each(["averageWoman", "averageMan"] as const)("the cheek of %s continues past the subpupil marker to the alar base without a furrow", (name: Name) => {
  const { orbitale, subnasale, alarBase } = lay(name).head.landmarks;
  const at = depth(name);
  for (const left of [24, 28]) {
    const top = orbitale[1] + 6;
    let peak = -Infinity;
    for (let y = top; ; y = Math.max(y - 3, alarBase[1])) {
      const ahead = at(left, y - subnasale[1]);
      peak = Math.max(peak, ahead);
      if (!(peak - ahead < 1)) {
        assert.fail(`${JSON.stringify({ left, y, peak, ahead })}; from 6 over the orbit down by 3, with the nose and without it: ${
          Array.from({ length: 12 }, (_, i) => top - 3 * i - subnasale[1]).map((up) =>
            `${up.toFixed(0)}:${at(left, up).toFixed(1)}/${(lay(name).head.front(left, up + subnasale[1]) - subnasale[2]).toFixed(1)}`).join(" ")}; held ${
          (["orbitale", "subpupil", "alarBase", "noseSide", "noseWall", "cheekFront"] as const).map((site) =>
            `${site} ${AutoMovieGeometrySolidVector.sub(lay(name).head.landmarks[site], subnasale).map((mm) => mm.toFixed(1)).join()}`).join(" ")}`);
      }
      if (y <= alarBase[1]) break;
    }
  }
});

test.each(["averageWoman", "averageMan"] as const)("the skin of %s runs from the lower lid to the cheek without a furrow, and the ridges of the philtrum end at the red", (name: Name): void => {
  const laid: Laid = lay(name);
  const at = depth(name);
  const { subnasale, orbitale, labraleSuperius } = laid.head.landmarks;
  // Keep the former lower bound independent of the moved subpupil marker.
  const bottom = subnasale[1] + 0.41 * (laid.lids[0].eye[1] - subnasale[1]);
  const found: string[] = [24, 28].flatMap((left): string[] => {
    const line: number[] = Array.from({ length: Math.floor((orbitale[1] - bottom + 6) / 3) }, (_, i) => at(left, orbitale[1] - subnasale[1] + 6 - 3 * i));
    const most: number = Math.max(...line.map((deep, i) => Math.max(0, ...line.slice(0, i).map((over) => over - deep))));
    // ESTIMATE: skin that goes back by less than a millimetre before it comes forward is no furrow.
    return most < 1 ? [] : [`${left} aside ${most.toFixed(1)} back: ${line.map((ahead) => ahead.toFixed(1)).join(" ")}`];
  });
  // Across the front of the cheek, from beside the base of the wing outwards. ESTIMATE: a hollow of half a millimetre is seen as a dent.
  found.push(...[14, 10, 6].flatMap((up): string[] => {
    const line: number[] = Array.from({ length: 8 }, (_, i) => at(22 + 3 * i, up));
    const deep: number = Math.max(...line.map((ahead, i) => line[0]! + (line.at(-1)! - line[0]!) * i / (line.length - 1) - ahead));
    return deep < 0.5 ? [] : [`${up} over the subnasale ${deep.toFixed(1)} hollow: ${line.map((ahead) => ahead.toFixed(1)).join(" ")}`];
  }));
  const red: number = labraleSuperius[1] - subnasale[1];
  const ridge = (up: number): number => Math.max(...[3, 4, 5, 6].map((left) => at(left, up))) - at(0, up);
  // Down a ridge over the peak of the border into the red. ESTIMATE: a round of 10 mm turns by 17 degrees over 3 mm, and a narrower one shows as a point.
  found.push(...[3, 4, 5].flatMap((left): string[] => {
    const line: number[] = [5, 2, -1].map((over) => at(left, red + over));
    const [turn] = turnsOf(line, -3) as [number];
    return turn < 17 ? [] : [`${left} aside the border of the red turns by ${turn.toFixed(0)}: ${line.map((ahead) => ahead.toFixed(2)).join(" ")}`];
  }));
  assert.deepEqual(found, []);
  assert.ok(ridge(red + 4) > 0.3 && ridge(red - 3) < 0.3, `4 over the red the ridges stand out by ${ridge(red + 4).toFixed(1)}, 3 under its border by ${ridge(red - 3).toFixed(1)}`);
});

test.each(["averageWoman", "averageMan"] as const)("the columella of %s runs into the underside of the tip without a step", (name: Name): void => {
  const face: Laid = lay(name);
  const { nose } = face.head;
  const { body } = noseOf(name);
  const step: number = 0.05 * nose.long;
  const found: string[] = [0, 0.1, 0.2].flatMap((share): string[] => {
    const left: number = share * nose.half;
    const line: number[] = Array.from({ length: 15 }, (_, i) =>
      crossing((over: number): number => body(nose.place(left, 2 * step + i * step, -over)), -4, 0.3 * nose.long, 0.001));
    const turns: number[] = turnsOf(line, step);
    // ESTIMATE: a round of 4 mm turns by 14 degrees over a millimetre. A narrower one catches the light as an edge.
    if (turns.every((turn) => Math.abs(turn) < 14 * step)) return [];
    const magnitude = turns.map(Math.abs);
    const worst = magnitude.indexOf(Math.max(...magnitude)) + 1;
    const point = nose.place(left, (2 + worst) * step, -line[worst]!);
    const first = turns.findIndex((turn) => Math.abs(turn) >= 14 * step) + 1;
    const neighbours = line.slice(first - 1, first + 2).map((over, i) => {
      const at = nose.place(left, (first + i + 1) * step, -over);
      return [body(at), noseOf(name).cut(at), noseOf(name).ridge(at)];
    });
    return [`${left.toFixed(1)} aside, over the underside from a tenth of the length ahead: ${line.map((over) => over.toFixed(2)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}. ` +
      `First break at ${first}, body/cut/ridge in mm ${JSON.stringify(neighbours)}. ${noseOf(name).describe(point)}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the fold beside the nose of %s has run out halfway down to the corner of the mouth", (name: Name): void => {
  const { head: { front, landmarks, tube } } = lay(name);
  const { alarBase, mouthSide, subnasale } = landmarks;
  const found: string[] = [0.5, 0.65, 0.8].flatMap((share): string[] => {
    const [middle, up]: [number, number] = [alarBase[0] + share * (mouthSide[0] - alarBase[0]), alarBase[1] + share * (mouthSide[1] - alarBase[1])];
    const line: number[] = Array.from({ length: 11 }, (_, i) => front(middle - 9 + 3 * i, up));
    const turns: number[] = turnsOf(line, 3);
    // Aside the skin only falls back more and more. ESTIMATE: 8 degrees the other way over 3 mm are not seen as a crease, as under the corner of the mouth.
    return turns.every((turn) => turn > -8) ? []
      : [`${(up - subnasale[1]).toFixed(0)} over the subnasale, from ${(middle - 9).toFixed(0)} aside by 3: ${line.map((ahead) => (ahead - subnasale[2]).toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  const held = (["alarBase", "lipFront", "lipSide", "mouthSide", "cheekFront", "subpupil", "buccal", "cheekbone", "jowl", "jawMiddle"] as const)
    .map((site) => {
      const { place, direction } = HUMAN_HEAD_SITES.landmarks[site];
      return `${site} ${AutoMovieGeometrySolidVector.sub(landmarks[site], subnasale).map((mm) => mm.toFixed(1)).join()} moved ${AutoMovieGeometrySolidVector.sub(landmarks[site], tube.at(place, direction)).map((mm) => mm.toFixed(1)).join()}`;
    }).join(" ") + [-1, -5, -9].map((up) => ` at ${up} by 1 from 20: ${Array.from({ length: 20 }, (_, i) =>
      (front(20 + i, subnasale[1] + up) - subnasale[2]).toFixed(1)).join(" ")}`).join();
  assert.deepEqual(found, [], `Held from the subnasale: ${held}. ${found.join("; ")}`);
});

test.each(["averageWoman", "averageMan", "heavyMan", "caio"] as const)(
  "the brow of %s stays on the original skull outside the lid recess", (name: Drawing) => {
    const subject = subjects![name];
    const { rows } = subject.head();
    const { head, lids: [lid] } = subject.face();
    const { browHead, glabella } = head.landmarks;
    const half = rows[0]!.length / 2 + 1;
    // Sample the actual sketch columns nearest the median, inner
    // brow and pupil. Read the distance in the lid's local plane.
    for (const left of [0, 8, 12, 16, browHead[0], lid.eye[0]]) {
      let checked = 0;
      for (const [i, row] of rows.entries()) {
        const raw = subject.raw.slice(i * half, (i + 1) * half);
        let column = half - 1;
        for (let j = column - 1; j >= 0; --j) {
          if (Math.abs(raw[j]![0] - left) >= Math.abs(raw[column]![0] - left)) break;
          column = j;
        }
        const before = raw[column]!;
        const [x, y, z] = before;
        if (z < lid.eye[2] || y < lid.eye[1] || y > glabella[1]) continue;
        const distance = lid.beside(x - lid.eye[0], y - lid.eye[1]);
        const after = row[column]!;
        assert.equal(after[0], x);
        assert.equal(after[1], y);
        if (distance >= lid.lap) {
          assert.equal(after[2], z, JSON.stringify({ left, i, column, before, after, distance }));
          ++checked;
        } else assert.ok(after[2] <= z, JSON.stringify({ left, i, column, before, after, distance }));
      }
      assert.ok(checked > 0, JSON.stringify({ left, browHead, glabella }));
    }
  },
);

test.each(["averageWoman", "averageMan", "caio"] as const)("the inner brow of %s through the skull, sketch and lid recess", (name) => {
  const own = subjects![name];
  const { rows } = own.head();
  const { head: { front, landmarks: { browHead, glabella, opisthocranion } }, lids: [{ eye }] } = own.face();
  const length = glabella[2] - opisthocranion[2];
  const half = rows[0]!.length / 2 + 1;
  const lines = [8, 12, 16, browHead[0]].map((left) => {
    // Intersect each actual row from its front median outwards. The
    // recess changes only depth, so the two sketches share both weights.
    const line: AutoMovieVector3Tuple[] = [];
    for (const [i, row] of rows.entries()) {
      for (let j = half - 1; j > 0; --j) {
        const a = own.raw[i * half + j]!;
        const b = own.raw[i * half + j - 1]!;
        if (b[0] < left) continue;
        const t = (left - a[0]) / (b[0] - a[0]);
        const up = a[1] + t * (b[1] - a[1]) - eye[1];
        const before = a[2] + t * (b[2] - a[2]);
        const after = row[j]![2] + t * (row[j - 1]![2] - row[j]![2]);
        if (up > 0 && up < 55) line.push([up, before, after]);
        break;
      }
    }
    const read = (up: number): AutoMovieVector3Tuple => {
      const i = line.findIndex(([height]) => height >= up);
      assert.ok(i > 0, JSON.stringify({ name, left, up, line }));
      const a = line[i - 1]!;
      const b = line[i]!;
      const t = (up - a[0]) / (b[0] - a[0]);
      return [front(left, eye[1] + up), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
    };
    // Compare one-millimetre secants at the visible ledge and on
    // either side. A dark band alone cannot identify a change of slope.
    const slopes = [12, 15, 18, 21].map((up) => AutoMovieGeometrySolidVector.sub(read(up + 0.5), read(up - 0.5)));
    const depths = Array.from({ length: 8 }, (_, i) => read(39 - 3 * i));
    return { left, slopes, depths, ledge: read(15) };
  });
  for (const line of lines) {
    // A one-millimetre secant across the inner brow cannot span the
    // whole head from the brow to the back of the vault.
    assert.ok(line.slopes.flat().every((dz) => Math.abs(dz) < length), JSON.stringify(line));
    for (const [, before, after] of [...line.depths, line.ledge]) assert.ok(after <= before, JSON.stringify(line));
    // Repeat the forehead limit independently for every inner column.
    const skin = line.depths.map(([z]) => z);
    assert.ok(Math.max(...skin) - Math.min(...skin) < 4, JSON.stringify(line));
  }
});

test.each(["averageWoman", "averageMan"] as const)("the forehead of %s runs on over the brow and goes back only to the fold of the lid", (name: Name): void => {
  const { head: { front, landmarks, at, tube }, lids: [{ eye: [, eye] }] } = lay(name);
  const { glabella } = landmarks;
  // The form and the skin over it in the directions of the inner half of the brow, by their places.
  const forms: string = [78, 72].map((turn) => `${turn}: ${Array.from({ length: 9 }, (_, i) => 2.14 + 0.03 * i).map((place) =>
    `${place.toFixed(2)} ${[tube, { at }].map((skin) => AutoMovieGeometrySolidVector.sub(skin.at(place, turn), [0, eye, glabella[2]]).map((mm) => mm.toFixed(1)).join()).join(" to ")}`).join("; ")}`).join(" and ");
  const found: string[] = [21, 27, 33].flatMap((left): string[] => {
    const line: number[] = Array.from({ length: 8 }, (_, i) => glabella[2] - front(left, eye + 39 - 3 * i));
    // The hair of the brow lies 20 mm over the pupil. ESTIMATE: 4 mm down to there are the slope of a forehead and the ridge of a brow, and more is a hollow over the eye.
    return Math.max(...line) - Math.min(...line) < 4 ? [] : [`${left} aside, behind the glabella from 39 over the pupil down by 3: ${line.map((back) => back.toFixed(1)).join(" ")}`];
  });
  assert.deepEqual(found, [], `Aside, over the pupil and before the glabella: ${(["glabella", "superciliare", "supraorbitale", "browHead"] as const).map((site) =>
    `${site} ${AutoMovieGeometrySolidVector.sub(landmarks[site], [0, eye, glabella[2]]).map((mm) => mm.toFixed(1)).join()}`).join(" ")}. ${found.join("; ")}. Form to skin at ${forms}`);
});

test.each(["averageWoman", "averageMan"] as const)("the temple of %s goes down from the vault to the cheekbone without a step", (name: Name): void => {
  const { head: { at, tube, landmarks } } = lay(name);
  const forms: string = [30, 50].map((turn) => `${turn}: ${Array.from({ length: 12 }, (_, i) => 2.05 + 0.03 * i).map((place) =>
    `${place.toFixed(2)} ${[tube, { at }].map((skin) => AutoMovieGeometrySolidVector.sub(skin.at(place, turn), landmarks.glabella).map((mm) => mm.toFixed(1)).join()).join(" to ")}`).join("; ")}`).join(" and ");
  const found: string[] = [10, 20, 30, 40, 50].flatMap((direction): string[] => {
    // The skin in one direction from the edge of the orbit up onto the vault, by steps of 6 mm along it.
    const line: AutoMovieVector3Tuple[] = [at(2.05, direction)];
    for (let place: number = 2.05; place < 2.6; place += 0.002) {
      const point: AutoMovieVector3Tuple = at(place, direction);
      if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, line.at(-1)!)) >= 6) line.push(point);
    }
    const out = (([x, , z]) => AutoMovieGeometrySolidVector.unit([x, 0, z]))(AutoMovieGeometrySolidVector.sub(line.at(-1)!, landmarks.opisthocranion))!;
    const leans: number[] = line.slice(1).map((point, i) => {
      const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, line[i]!);
      return AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(way, out), way[1]) * 180 / Math.PI;
    });
    const turns: number[] = leans.slice(1).map((lean, i) => leans[i]! - lean);
    // ESTIMATE: the line over the temple is a round of 35 mm at least, by 10 degrees over 6 mm. A narrower one lies there like the rim of a helmet.
    return turns.every((turn) => Math.abs(turn) < 10) ? []
      : [`${direction} degrees up from ${line[0]!.map((mm) => mm.toFixed(0)).join()}: turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}; ${line.map((point) => `${(point[1] - landmarks.glabella[1]).toFixed(0)},${AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, line[0]!), out).toFixed(1)}`).join(" ")}`];
  });
  assert.deepEqual(found, [], `Form to skin from the glabella at ${forms}`);
});

test.each(["averageWoman", "averageMan"] as const)("the hollow over the eye of %s has no pit at its inner end", (name: Name): void => {
  const { head: { front, landmarks, at, tube }, lids: [{ eye }] } = lay(name);
  const forms: string = [84, 78, 74].map((turn) => `${turn}: ${Array.from({ length: 11 }, (_, i) => 2 + 0.02 * i).map((place) =>
    `${place.toFixed(2)} ${[tube, { at }].map((skin) => AutoMovieGeometrySolidVector.sub(skin.at(place, turn), [0, eye[1], landmarks.glabella[2]]).map((mm) => mm.toFixed(1)).join()).join(" to ")}`).join("; ")}`).join(" and ");
  const line = (left: number): number[] => Array.from({ length: 10 }, (_, i) => front(left, eye[1] + 30 - 2.5 * i) - landmarks.glabella[2]);
  const steepest = (left: number): number => Math.max(...line(left).slice(1).map((ahead, i) => AutoMovieGeometryMath.atan2(line(left)[i]! - ahead, 2.5) * 180 / Math.PI));
  const lefts: number[] = [14, 17, 20, 23, 26, 29, 32, 36, 40, 44];
  // ESTIMATE: where the skin under the brow looks down by more than 50 degrees the hollow is dark in any light from above, and reads as a frown.
  assert.ok(lefts.every((left) => steepest(left) < 50), `From 30 over the pupil down by 2.5, behind the glabella: ${lefts.map((left) =>
    `${left} aside ${steepest(left).toFixed(0)} degrees: ${line(left).map((ahead) => ahead.toFixed(1)).join(" ")}`).join("; ")}. Held over the pupil: ${(["noseRoot", "sellion", "browHead", "supraorbitale", "orbitSide", "zygofrontale", "frontotemporale"] as const).map((site) =>
    `${site} ${AutoMovieGeometrySolidVector.sub(landmarks[site], [0, eye[1], landmarks.glabella[2]]).map((mm) => mm.toFixed(1)).join()}`).join(" ")}. Form to skin at ${forms}`);
});

test.each(["averageWoman", "averageMan"] as const)("the cheek of %s is round from the nose to the side of the face", (name: Name): void => {
  const { head: { front, landmarks, tube } } = lay(name);
  const { cheekbone, subnasale } = landmarks;
  const forms: string = [40, 45, 50].flatMap((turn) => [1.93, 1.955, 1.98].map((place) =>
    `${place}/${turn} ${AutoMovieGeometrySolidVector.sub(tube.at(place, turn), subnasale).map((mm) => mm.toFixed(1)).join()}`)).join(" ");
  const found: string[] = [14, 7, 0, -7, -14, -21, -28].flatMap((over): string[] => {
    const line: number[] = Array.from({ length: 10 }, (_, i) => front(18 + 4 * i, cheekbone[1] + over) - subnasale[2]);
    const turns: number[] = turnsOf(line, 4);
    // Past the fold beside the nose the cheek only falls back more and more. ESTIMATE: a round of 18 mm turns by 13 degrees over 4 mm.
    return turns.slice(3).every((turn) => turn > -3 && turn < 13) ? []
      : [`${over} over the cheekbone, from 18 aside by 4: ${line.map((ahead) => ahead.toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, [], `Held from the subnasale: ${(["cheekbone", "malar", "zygion", "buccal", "masseter", "jawMiddle", "gonion"] as const).map((site) =>
    `${site} ${AutoMovieGeometrySolidVector.sub(landmarks[site], subnasale).map((mm) => mm.toFixed(1)).join()}`).join(" ")}. Form at ${forms}`);
});

test.each(["averageWoman", "averageMan"] as const)("the skin round the mouth of %s is found without a jump",(name: Name): void => {
  const { head: { front, stomion } } = lay(name);
  const found: string[] = Array.from({ length: 15 }, (_, i) => stomion - 12 + 2 * i).flatMap((up): string[] => {
    const line: number[] = Array.from({ length: 61 }, (_, i) => front(i / 2, up));
    // A round of 2 mm bends by an eighth of a millimetre over half of one. A place that was not found lies out of its neighbours by more.
    return line.flatMap((ahead, i) => i === 0 || i === line.length - 1 || Math.abs(line[i - 1]! - 2 * ahead + line[i + 1]!) < 0.125 ? []
      : [`${i / 2} aside, ${(up - stomion).toFixed(0)} over the line: ${line.slice(i - 1, i + 2).map((one) => (one - line[0]!).toFixed(2)).join(" ")}`]);
  });
  assert.deepEqual(found, []);
});

/** Heights over the subnasale, on the upper lip. */
const LEVELS: readonly number[] = [-9, -5];
const STEP: number = 2;

test.each(["averageWoman", "averageMan"] as const)("no edge runs down the upper lip of %s beside the philtrum", (name: Name): void => {
  const at = depth(name);
  const found: string[] = LEVELS.flatMap((up): string[] => {
    const line: number[] = Array.from({ length: 23 }, (_, i) => at(STEP * i, up));
    const turns: number[] = turnsOf(line, STEP);
    // ESTIMATE: a ridge with a radius of 4 mm turns by 29 degrees over 2 mm.
    return turns.every((turn) => Math.abs(turn) < 30) ? [] : [`${up}: ${line.map((ahead) => ahead.toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

/** Depth of the groove of the philtrum on a level section over the red, with its spread: 0.88 (0.45) mm in women and 1.23 (0.58) in men. */
const GROOVES = { averageWoman: [0.43, 1.33], averageMan: [0.65, 1.81] } as const;

test.each(["averageWoman", "averageMan"] as const)("the philtrum of %s is a groove between two low ridges that run apart to the red", (name): void => {
  const { head } = lay(name);
  const { subnasale, labraleSuperius } = head.landmarks;
  const [low, high] = [0.75, 0.35].map((share) => {
    const line: number[] = Array.from({ length: 21 }, (_, i) => head.front(i / 2, subnasale[1] + share * (labraleSuperius[1] - subnasale[1])));
    const crest: number = line.indexOf(Math.max(...line));
    return { crest: crest / 2, deep: line[crest]! - line[0]!, line: line.map((ahead) => (ahead - line[0]!).toFixed(1)).join(" ") };
  }) as [{ crest: number; deep: number; line: string }, { crest: number; deep: number; line: string }];
  const [least, most] = GROOVES[name];
  assert.ok(low.deep > least && low.deep < most && low.crest >= 4 && low.crest <= 6.5 && high.crest < low.crest && high.deep < low.deep,
    `every half a millimetre aside before the midline: over the red ${low.line}, under the nose ${high.line}`);
});

/** Shares of its depth on the midline that the fold over the chin has so far aside. ESTIMATE: it ends where the muscle does that pulls the lip down. */
const FOLD: readonly (readonly [left: number, share: number])[] = [[5, 0.9], [10, 0.65], [15, 0.35], [20, 0.1], [25, 0]];

test.each(["averageWoman", "averageMan"] as const)("the fold over the chin of %s runs out before the corner of the mouth", (name: Name): void => {
  const { head } = lay(name);
  const { labraleInferius, pogonion, sublabiale } = head.landmarks;
  const depths = (left: number): number[] => {
    const [top, bottom] = [head.front(left, labraleInferius[1]), head.front(left, pogonion[1])];
    // Its ends lie lower than its middle, so the deepest place counts.
    return Array.from({ length: 9 }, (_, i) => (i + 1) / 10).map((share) =>
      top + share * (bottom - top) - head.front(left, labraleInferius[1] + share * (pogonion[1] - labraleInferius[1])));
  };
  const middle: number = Math.max(...depths(0));
  const profiles = FOLD.map(([left]) => depths(left));
  const shares: number[] = profiles.map((values) => Math.max(...values) / middle);
  if (FOLD.every(([, share], i) => Math.abs(shares[i]! - share) < 0.2)) return;
  const { chinSide, mouthSide, jawFront } = head.landmarks;
  const outside = FOLD.flatMap(([left, expected], i) => Math.abs(shares[i]! - expected) < 0.2 ? []
    : [{ left, expected, actual: shares[i], depthsByTenths: profiles[i] }]);
  assert.fail(`held points in mm: ${JSON.stringify({ chinSide, mouthSide, jawFront, sublabiale })}. ` +
    `Depths below the lip to chin chord in mm: ${JSON.stringify(outside)}. ` +
    `${middle.toFixed(1)} deep, ${(pogonion[1] - sublabiale[1]).toFixed(1)} under the fold, shares ${shares.map((share) => share.toFixed(2)).join(" ")}; from the border of the lip down by an eighth of the way ${[0, 20, 25].map((left) =>
      `${left} aside: ${Array.from({ length: 9 }, (_, i) => (head.front(left, labraleInferius[1] + i / 8 * (pogonion[1] - labraleInferius[1])) - pogonion[2]).toFixed(1)).join(" ")}`).join(", ")}`);
});

test.each(["averageWoman", "averageMan"] as const)("the rigid chin of %s has one lower contour as the jaw turns", (name) => {
  const own = subjects![name];
  const { mouth, head: { landmarks: { menton } } } = own.face();
  const { rows, places } = own.head();
  const sites = HUMAN_HEAD_SITES.landmarks;
  // Read the drawn strips from the border to the fold below the lip,
  // without a change of weights beside the mouth. A rigid sagittal
  // turn preserves the lateral coordinate of every crossing.
  const chin = rows.filter((_, i) =>
    places![i]! >= sites.menton.place && places![i]! <= sites.sublabiale.place);
  const cuts = Array.from({ length: 1 + Math.floor(mouth.half / 3) }, (_, i) => {
    const left = 3 * i;
    return chin.map((row) => {
      for (let j = row.length / 2; j > 0; --j) {
        const a = row[j]!;
        const b = row[j - 1]!;
        if (b[0] < left) continue;
        const t = (left - a[0]) / (b[0] - a[0]);
        return AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), t)), menton);
      }
      assert.fail(JSON.stringify({ name, left }));
    });
  });
  assert.ok(chin.length > 1 && cuts.length > 2);
  // The same support gives a front view or a view from 45 degrees
  // above, with up to 30 degrees of flexion. A second low point
  // must not appear beside the chin, even at the widest opening.
  const profiles = [0, 15, 30, 45, 60, 75].map((angle) => {
    const radians = angle * Math.PI / 180;
    const height = cuts.map((cut) => Math.min(...cut.map(([, y, z]) => y * AutoMovieGeometryMath.cos(radians) - z * AutoMovieGeometryMath.sin(radians))));
    return { angle, height, turns: turnsOf(height, 3) };
  });
  // Use the same 10 mm minimum round as on the transverse chin
  // sections below and the 0.1 mm visible change of the neck tests.
  assert.ok(profiles.every(({ height, turns }) =>
    height.slice(1).every((up, i) => up >= height[i]! - 0.1) &&
    turns.every((turn) => Math.abs(turn) < 17)), JSON.stringify(profiles));

  // Isolate the jaw weights before the oral transfer or the neck can
  // move a point. Read the same cuts in the skin frame (metres forward,
  // up and right). The chin meets the lower lip only at its top edge.
  const { measures, joints, identity } = own.base();
  const { faceLandmarks } = registerHumanSkinFace(
    own.face(), joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition,
  );
  const points = cuts.flat().map((p) => AutoMovieGeometrySolidVector.add(p, menton));
  const count = points.length;
  const positions = points.flatMap(([left, up, ahead]) => [ahead / 1000, up / 1000, -left / 1000]);
  const weights: number[] = Array.from({ length: 2 * count }, (_, i) => i % 2 ? 0 : 1);
  const boneIndices = Array.from({ length: 2 * count }, (_, i) => i % 2);
  shareHumanJawSkin({
    vertices: Int32Array.from(points, (_, i) => i),
    head: new Float64Array(count).fill(1),
    lips: Int8Array.from(points, ([left, up]) =>
      up >= faceLandmarks.sublabiale[1] && left <= faceLandmarks.cheilion[2] ? -1 : 0),
    lining: [],
    lipSides: new Int8Array(count),
  }, { positions, palette: ["head", "jaw"], boneIndices, weights }, faceLandmarks);
  const shares = points.map((_, i) => weights[2 * i + (boneIndices[2 * i] === 1 ? 0 : 1)]!);
  const [, pivotY, pivotZ] = joints.jaw!;
  // Blending a rotation about one fixed pivot with the identity
  // leaves that pivot fixed. Its normalized quaternion gives this
  // half angle. Project along the same two viewing directions.
  const weighted = [15, 30].flatMap((flexion) => {
    const half = flexion * Math.PI / 360;
    const angles = shares.map((w) => 2 * AutoMovieGeometryMath.atan2(
      w * AutoMovieGeometryMath.sin(half), 1 - w + w * AutoMovieGeometryMath.cos(half),
    ));
    return [0, 45].map((elevation) => {
      const height = cuts.map((cut, i) => Math.min(...cut.map((_, j) => {
        const index = i * chin.length + j;
        const [, up, ahead] = points[index]!;
        const angle = angles[index]! + elevation * Math.PI / 180;
        return (up - pivotY) * AutoMovieGeometryMath.cos(angle) - (ahead - pivotZ) * AutoMovieGeometryMath.sin(angle);
      })));
      return { flexion, elevation, height, turns: turnsOf(height, 3) };
    });
  });
  assert.ok(weighted.every(({ height, turns }) =>
    height.slice(1).every((up, i) => up >= height[i]! - 0.1) &&
    turns.every((turn) => Math.abs(turn) < 17)), JSON.stringify({ profiles, weighted }));
});

test.each(["averageWoman", "averageMan"] as const)("no band runs across the chin of %s", (name: Name): void => {
  const { head } = lay(name);
  const { stomion, menton, jawFront, jawMiddle } = head.landmarks;
  // In the middle lies the hollow under the lip. It has run out before the corner of the mouth, and past that the cheek begins.
  const found: string[] = [16, 20, 24].flatMap((left): string[] => {
    // The border of the jaw rises aside, and the skin turns round it there.
    const [from, to] = left < jawFront[0] ? [menton, jawFront] : [jawFront, jawMiddle];
    const border: number = from[1] + (to[1] - from[1]) * (left - from[0]) / (to[0] - from[0]);
    const line: number[] = Array.from({ length: 14 }, (_, i) => head.front(left, stomion[1] - 10 - 3 * i)).filter((_, i) => stomion[1] - 10 - 3 * i > border + 6);
    const turns: number[] = turnsOf(line, 3);
    // ESTIMATE: a round of 10 mm turns by 17 degrees over 3 mm.
    return turns.every((turn) => Math.abs(turn) < 17) ? [] : [`${left} aside, from 10 under the lips down by 3: ${line.map((ahead) => (ahead - head.landmarks.subnasale[2]).toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the wing of the nose of %s ends in a round rim", (name: Name): void => {
  const face: Laid = lay(name);
  const { nose } = face.head;
  const { sketches, body, cut, cutNode } = noseOf(name);
  const isolated = AutoMovieGeometryLoftAssembly.prepareDistance(sketches.noseWing!);
  // The underside of the wing halfway through its thickness, and its side a radius over that.
  const levels = [nose.half - nose.rim, nose.half - 0.3 * nose.rim];
  const samples = [isolated, body, cut].map((read) => levels.map((left) =>
    crossing((over) => read(nose.place(left, -0.06 * nose.long, -over)), -3, 0.25 * nose.long, 0.01)));
  // Trace both actual contour fibres from the unmerged wing. A root
  // across the vestibule has the opposite normal and cannot count.
  const { tree, mirror } = composeHumanSkin(cutNode, sketches);
  const field = AutoMovieGeometryLoftAssembly.prepareField(tree, mirror, "columns");
  const tolerance = 1000 * HUMAN_SKIN_ACCURACY / 10;
  for (const sign of [1, -1]) {
    const heights = levels.map((left, i) => {
      const start = nose.place(sign * left, -0.06 * nose.long, -samples[0]![i]!);
      const hit = crossHumanLoft(field, start, nose.out, nose.rim, tolerance);
      assert.ok(hit.resolved && Math.abs(hit.reading.distance) <= tolerance,
        `${name} alar fibre at ${sign * left} mm, residual ${hit.reading.distance} mm`);
      assert.ok(AutoMovieGeometrySolidVector.dot(hit.reading.normal, nose.out) > 0);
      return samples[0]![i]! - AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(hit.point, start), nose.out);
    });
    samples.push(heights);
  }
  // On a circle the second place lies 0.29 of the radius higher than the first, on an edge no higher, and on a slant of an eighth of a turn 0.7.
  for (const [i, values] of samples.entries()) {
    const inner = values[0]!;
    const outer = values[1]!;
    assert.ok(outer - inner > 0.15 * nose.rim && outer - inner < 0.7 * nose.rim,
      `${["wing", "joined", "opened", "left contour", "right contour"][i]}: under the middle of the rim ${inner.toFixed(2)}, near its side ${outer.toFixed(2)}, radius ${nose.rim.toFixed(2)}; all sections ${JSON.stringify(samples)}`);
  }
});

/**
 * Depth of the groove over the wing under the line that touches the wing and the wall over it, by the way ahead to the tip.
 *
 * ESTIMATE: no survey states it. One and a half to three millimetres at the base show a wing and no ball, and the groove has faded out before the tip.
 */
const FURROWS: readonly (readonly [ahead: number, least: number, most: number])[] = [[0.05, 1.5, 3], [0.3, 1, 2], [0.6, 0.2, 0.4]];

test.each(["averageWoman", "averageMan"] as const)("a groove parts the wing of the nose of %s from its side and runs out before the tip", (name: Name): void => {
  const face: Laid = lay(name);
  const { nose } = face.head;
  const { side } = noseOf(name);
  const found: string[] = FURROWS.flatMap(([ahead, least, most]): string[] => {
    const line: number[] = Array.from({ length: 24 }, (_, i) => side(ahead, 0.1 + 0.05 * i));
    // A prepared surface must give the same crossings in the opposite query order.
    for (let i: number = line.length - 1; i >= 0; --i)
      assert.equal(side(ahead, 0.1 + 0.05 * i), line[i]);
    // Under a chord between two places of the side, square to it in millimetres.
    const chords = line.flatMap((from, i) => line.slice(i + 2).map((to, k) => {
      const lean: number = (to - from) / (k + 2);
      const gaps = line.slice(i + 1, i + 2 + k).map((left, at) => from + lean * (at + 1) - left);
      const gap = Math.max(...gaps);
      return { depth: gap / AutoMovieGeometryMath.hypot(1, lean / (0.05 * nose.long)), from: i, at: i + 1 + gaps.indexOf(gap), to: i + 2 + k };
    }));
    const deep: number = Math.max(...chords.map(({ depth }) => depth));
    if (deep > least && deep < most) return [];
    const { from, at, to } = chords.find(({ depth }) => Object.is(depth, deep))!;
    const minima = line.flatMap((left, i) => i && left <= line[i - 1]! && left < line[i + 1]! ? [i] : []);
    const trace = [...new Set([from, at, to, ...minima])].map((i) =>
      noseOf(name).describe(nose.place(line[i]!, ahead * nose.long, -(0.1 + 0.05 * i) * nose.long)));
    return [`${ahead}: ${deep} deep on chord ${from}/${at}/${to}, from 0.1 of the length up by 0.05: ${line.map((left) => left.toFixed(1)).join(" ")} ${trace.join("; ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the outline of the nose of %s turns evenly over its tip", (name: Name): void => {
  const face: Laid = lay(name);
  const { nose } = face.head;
  const { body } = noseOf(name);
  const { long, tip: [far, over] } = nose;
  // Rays in the profile from a place within the tip, by 0.15 radians from where the ridge has gone over into it to its underside.
  const line = Array.from({ length: 11 }, (_, i): readonly [ahead: number, out: number] => {
    const [on, down]: [number, number] = [AutoMovieGeometryMath.cos(0.15 * (i - 2)), AutoMovieGeometryMath.sin(0.15 * (i - 2))];
    const at = (way: number): readonly [number, number] => [far - 0.36 * long + way * on, over - 0.17 * long + way * down];
    return at(crossing((way: number): number => body(nose.place(0, ...at(way))), 0.1 * long, 0.8 * long, 0.001));
  });
  const leans: number[] = line.slice(1).map(([ahead, out], i) => AutoMovieGeometryMath.atan2(line[i]![0] - ahead, out - line[i]![1]) * 180 / Math.PI);
  const turns: number[] = leans.slice(1).map((lean, i) => lean - leans[i]!);
  // A circle turns by 8.6 degrees over each step. ESTIMATE: a place that turns twice as much looks like an edge, and one that turns by a quarter of it like a cut.
  assert.ok(turns.every((turn) => turn > 2 && turn < 17), `turns ${turns.map((turn) => turn.toFixed(1)).join(" ")}, outline ${line.map(([ahead, out]) => `${ahead.toFixed(1)},${out.toFixed(1)}`).join(" ")}`);
});

/**
 * Breadths of the nose where it meets the cheek at the root and at the lower end of the bone, women then men: 0.7 to 0.8 of the width of
 * the wings there, as the bony base has it, and less towards the root.
 */
const BASES = { averageWoman: [[17, 22], [22, 27]], averageMan: [[18, 24], [24, 30]] } as const;

test.each(["averageWoman", "averageMan"] as const)("the bridge of the nose of %s is a round ridge between two walls that lean on the cheek", (name): void => {
  const face: Laid = lay(name);
  const { nose, front, landmarks: { sellion, pronasale } } = face.head;
  const { body, ridge } = noseOf(name);
  const found: string[] = ([[0.1, 0], [0.48, 1]] as const).flatMap(([at, k]): string[] => {
    // The bone was measured on level sections.
    const up: number = sellion[1] * (1 - at) + at * pronasale[1];
    const [least, most] = BASES[name][k];
    /** The cheek and ridge meet before blending. Read the slope after blending. */
    const over = (left: number): number => {
      const at = (ahead: number): number => body([left, up, ahead]);
      const [behind, before]: [number, number] = [front(left, up) - 5, pronasale[2] + 5];
      assert.ok(at(behind) < 0 && at(before) > 0, `No bridge at ${left}, ${up}`);
      return AutoMovieGeometryMath.bracketedRoot(at, behind, before, 0.01);
    };
    let base: number = 0;
    while (base < nose.half && ridge([base, up, front(base, up)]) < 0) base += 0.05;
    const lean = (left: number): number => AutoMovieGeometryMath.atan2(over(left - 0.5) - over(left + 0.5), 1) * 180 / Math.PI;
    const leans: number[] = [0.15, 0.3, 0.5, 0.7, 0.9].map((share) => lean(share * base));
    // The bone of the side falls back by 32 to 38 degrees from the front, and the skin gets steeper outwards. ESTIMATE: a wall of 60 is a plate.
    // Beside the broadest base the cheek has begun, which falls back slower. At the root the inner corner of the eye follows, and that lies deep.
    const beside: number = k === 0 ? 0 : lean(0.6 * most);
    if (2 * base > least && 2 * base < most && leans[2]! > 35 && leans[2]! < 55 && leans.every((one) => one < 60) && beside < 45) return [];
    const wall = [0.15, 0.3, 0.5, 0.7, 0.9].map((share) => [-0.5, 0.5].map((delta) => {
      const x = share * base + delta;
      const z = over(x);
      return [x, z, front(x, up), ridge([x, up, z])];
    }));
    return [`${at}: ${(2 * base).toFixed(1)} broad, every millimetre aside ${Array.from({ length: 32 }, (_, i) => (over(0) - over(i)).toFixed(1)).join(" ")} back, leans ${leans.join(" ")}, beside ${beside.toFixed(0)} ` +
      `left, surface, cheek and ridge distance in mm ${JSON.stringify(wall)} ${noseOf(name).describe([0.9 * base, up, over(0.9 * base)])}`];
  });
  assert.deepEqual(found, []);
});

/** Intersect straight sketch edges in world millimetres before the loft interpolates them. */
function bridgeSection(rows: IHumanSkinSketch["rows"], left: number, up: number): number | null {
  let previous: AutoMovieVector3Tuple | undefined;
  for (const row of rows) {
    let crossing: AutoMovieVector3Tuple | undefined;
    for (let i = 1; i <= row.length / 2; ++i) {
      const a = row[i - 1]!;
      const b = row[i]!;
      if (b[0] <= a[0]) break;
      if (left > b[0]) continue;
      const t = (left - a[0]) / (b[0] - a[0]);
      crossing = [left, a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
      break;
    }
    if (previous && crossing && previous[1] >= up && crossing[1] < up) {
      const t = (up - previous[1]) / (crossing[1] - previous[1]);
      return previous[2] + t * (crossing[2] - previous[2]);
    }
    previous = crossing;
  }
  return null;
}

function bridgeLean(read: (left: number) => number | null, x: number, step: number): number | null {
  const a = read(x - step);
  const b = read(x + step);
  if (a === null || b === null) return null;
  return AutoMovieGeometryMath.atan2(a - b, 2 * step) * 180 / Math.PI;
}

test("the signed bridge reading separates an excessive slope, its reflection and a missing ray", () => {
  for (const step of [0.5, 0.25]) {
    const x = 22.9 / 4;
    for (const degrees of [45, 55.049181355634, -45]) {
      const value = bridgeLean((left) => 20 - left * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(degrees)), x, step)!;
      assert.ok(Math.abs(degrees - value) < 1e-8);
      assert.equal(value > 30 && value < 55, degrees === 45);
    }
    assert.equal(bridgeLean((left) => left > x ? null : 0, x, step), null);
  }
});

test.each(["averageWoman", "averageMan", "caio"] as const)(
  "the bridge lean of %s agrees across ridge, joined prefixes, nostril cut and final triangles at two spacings",
  (name: Drawing): void => {
    const own = subjects![name];
    const face: Laid = own.face();
    const reader = own.read();
    const { nose, front, landmarks: { sellion, pronasale } } = face.head;
    const up: number = sellion[1] * 0.9 + 0.1 * pronasale[1];
    let base: number = 0;
    while (base < nose.half && reader.ridge([base, up, front(base, up)]) < 0) base += 0.05;
    assert.ok(base > 5, `${name}: expected bridge base > 5 mm, got ${base}`);
    const crossingAt = (read: (p: AutoMovieVector3Tuple) => number, left: number): number | null => {
      // On the isolated nose loft the cheek surface itself lies inside the ridge (`ridge < 0` for `left < base`),
      // whereas stepping 5 mm further behind can exit the back closure of the bare nose loft.
      const behind: number = read === reader.ridge ? front(left, up) : front(left, up) - 5;
      const before: number = pronasale[2] + 5;
      if (!(read([left, up, behind]) < 0 && read([left, up, before]) > 0)) return null;
      return AutoMovieGeometryMath.bracketedRoot((ahead) => read([left, up, ahead]), behind, before, 0.005);
    };
    // Compare the bare ridge, nasal union prefixes, joined body, nostril cut and retained triangles.
    const nosePrefixes = reader.prefixes().filter(([label]) => label.includes("nose"));
    assert.ok(nosePrefixes.length >= 1, "expected at least one nasal union prefix");
    const stages: readonly (readonly [string, (left: number) => number | null])[] = [
      ["sketch", (left) => bridgeSection(reader.sketches.nose!.rows, left, up)],
      ["cheek", (left) => crossingAt(reader.cheek, left)],
      ["ridge", (left) => crossingAt(reader.ridge, left)],
      ...nosePrefixes.map(([label, read]) => [label, (left: number) => crossingAt(read, left)] as const),
      ["body", (left) => crossingAt(reader.body, left)],
      ["cut", (left) => crossingAt(reader.cut, left)],
      ["mesh", (left) => reader.mesh(left, up, false)],
      ["opened", (left) => reader.mesh(left, up, true)],
      ["right mesh", (left) => reader.mesh(-left, up, false)],
      ["right opened", (left) => reader.mesh(-left, up, true)],
    ];
    // Retain the original 22.9 mm failure even if a later fit moves the foot.
    const positions = [0.5 * base];
    if (name === "averageMan" && positions[0] !== 22.9 / 4) positions.push(22.9 / 4);
    const readings = positions.flatMap((x) => stages.map(([label, read]) => ({
      label, x,
      half: bridgeLean(read, x, 0.5),
      quarter: bridgeLean(read, x, 0.25),
    })));
    const summary: string = readings
      .map(({ label, x, half, quarter }) => `${label} at ${x}=${half?.toFixed(3) ?? "null"}/${quarter?.toFixed(3) ?? "null"}`)
      .join(", ");
    for (const { label, half, quarter } of readings) {
      assert.ok(half !== null && quarter !== null, `${name} ${label}: unavailable bridge sample (${summary})`);
      // The carrier has no nasal wall. Chords measure its unsmoothed control
      // polygon independently from the strict limit on the interpolated skin.
      if (label === "cheek") {
        assert.ok(half > -Infinity && half < Infinity && quarter > -Infinity && quarter < Infinity, summary);
        continue;
      }
      if (label === "sketch") {
        assert.ok(half > 0 && quarter > 0, summary);
        continue;
      }
      assert.ok(half > 30 && half < 55 && quarter > 30 && quarter < 55,
        `${name} ${label}: half=${half.toFixed(3)} deg, quarter=${quarter.toFixed(3)} deg (${summary})`);
      assert.ok(Math.abs(half - quarter) < 2,
        `${name} ${label}: spacing drift ${Math.abs(half - quarter).toFixed(3)} deg (${summary})`);
    }
    for (const x of positions) for (const [field, skin] of [["body", "mesh"], ["cut", "opened"]] as const) {
      const distance = readings.find((one) => one.x === x && one.label === field)!;
      const surface = readings.find((one) => one.x === x && one.label === skin)!;
      for (const spacing of ["half", "quarter"] as const)
        assert.ok(Math.abs(surface[spacing]! - distance[spacing]!) < 2, `${name}: ${summary}`);
    }
    // Explicitly verify unavailable-sample reporting far outside the face surface.
    assert.equal(reader.mesh(500, up, false), null);
  },
);

test.each(["averageWoman", "averageMan", "heavyMan"] as const)("the head of %s goes over from the neck to the ear without a roll beside its sides", (name: Name): void => {
  const { neck, atlas } = subjects![name].base().joints as Readonly<Record<"neck" | "atlas", AutoMovieVector3Tuple>>;
  const { head: { at, tragion, tube, carry } } = lay(name);
  const found: string[] = [-60, -45, -30, -15, 0, 15].flatMap((turn): string[] => {
    // How far the skin lies from the line of the neck's joints at its own height.
    const line = Array.from({ length: 70 }, (_, i) => at(0.2 + 0.025 * i, turn)).filter(([, y]) => y < tragion[1])
      .map(([x, y, z]) => ({ y, out: AutoMovieGeometryMath.hypot(x, z - neck[2] - (atlas[2] - neck[2]) * (y - neck[1]) / (atlas[1] - neck[1])) }));
    // ESTIMATE: a tenth of a millimetre is not seen.
    let [way, last, changes]: [number, number, number] = [0, line[0]!.out, 0];
    for (const { out } of line) {
      const now: number = Math.sign(out - last);
      if (now === way || way === 0) [way, last] = [now, out];
      else if (Math.abs(out - last) > 0.1) [way, last, changes] = [now, out, changes + 1];
    }
    // Behind the side the neck narrows and widens to the skull. From the side on a full cheek stands out over the jaw, and the skin goes in once more to the ear.
    if (changes <= (turn < 0 ? 1 : 2)) return [];
    const radii = (point: AutoMovieVector3Tuple) => AutoMovieGeometryMath.hypot(point[0],
      point[2] - neck[2] - (atlas[2] - neck[2]) * (point[1] - neck[1]) / (atlas[1] - neck[1]));
    // Neck stations and head stations have different origins and spacing.
    // Report each trace at its own height to distinguish a shaft reversal
    // from one introduced by closing the skull or mapping it to the face.
    const { trunk, identity } = subjects![name].base();
    const depth = identity.cervicalArrowApexBelowTragion;
    const hollow = depth === undefined ? trunk.neck.at(1.25, -90)[1] : tragion[1] - depth;
    const sample = (point: AutoMovieVector3Tuple): string =>
      [...point, radii(point)].map((value) => value.toFixed(2)).join();
    const shaft = Array.from({ length: 41 }, (_, i) => sample(trunk.neck.at(i / 20, turn)));
    const mapped = Array.from({ length: 70 }, (_, i) => {
      const place = 0.2 + 0.025 * i;
      const point = tube.at(place, turn);
      const moved = carry(point);
      return [sample(point), radii(moved).toFixed(2), sample(at(place, turn))].join();
    });
    return [`${turn} degrees: hollow ${hollow.toFixed(2)}, tragion ${tragion[1].toFixed(2)} mm; neck x,y,z,r at 0.05 steps ${shaft.join(" ")}; form x,y,z,r, carried r and skin x,y,z,r at 0.025 steps from 0.2 ${mapped.join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the head of %s lies on the neck up to where it goes out to the jaw", (name: Name): void => {
  const { joints, trunk: { neck } } = subjects![name].base();
  const { head: { at } } = lay(name);
  const [root, atlas] = [joints.neck!, joints.atlas!];
  const out = ([x, y, z]: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(x, z - root[2] - (atlas[2] - root[2]) * (y - root[1]) / (atlas[1] - root[1]));
  // Both are one skin there. Where one stands out of the other their join carries it as a ripple.
  const found: string[] = [-60, -45, -30, -15, 0, 15, 30, 37, 45, 52, 60, 75].flatMap((turn): string[] => {
    // At the side the skin leaves the neck over the last 28 parts of a hundred of the way up to the angle of the jaw, and before that in the fold where the neck ends.
    const { place, throatward } = borderHumanJaw(turn);
    const leave: number = Math.min(0.72 * 1.42, place - 0.12);
    // Keep every original station from the gonion (1.42) to the cervical
    // point (1) as well as the stations on the new departure line.
    const original: number = 0.72 * (1.42 + throatward * (1 - 1.42));
    const samples = (end: number): number[] => Array.from({ length: 24 }, (_, i) => 0.2 + (end - 0.2) * i / 23);
    const apart = [...new Set([...samples(original), ...samples(leave)])].flatMap((place): { readonly place: number; readonly far: number }[] => {
      const point: AutoMovieVector3Tuple = at(place, turn);
      const over = (up: number): number => neck.at(up, turn)[1] - point[1];
      if (over(0) > 0) return [];
      return [{ place, far: out(point) - out(neck.at(AutoMovieGeometryMath.bracketedRoot(over, 0, 2.4, 1e-4), turn)) }];
    });
    // Behind the side the skin widens to the jaw a little lower, but nowhere it goes in under the neck, whose end would then show as a ledge.
    // ESTIMATE: a tenth of a millimetre is not seen, also where two skins cross flat.
    return apart.every(({ place, far }) => far > -0.1 && (far < 0.1 || (turn < 0 && place > 0.9))) ? [] : [`${turn} degrees: ${apart.map(({ place, far }) => `${place.toFixed(2)}:${far.toFixed(2)}`).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the slit between the lips of %s runs back from their front to the teeth without a fold", (name: Name): void => {
  const { mouth } = lay(name);
  // The first half of a sketch is its roof, from the front back.
  const folded: string[] = drawHumanLipSlit(mouth).rows.flatMap((row) => {
    const roof: AutoMovieVector3Tuple[] = row.slice(0, row.length / 2 + 1);
    return roof.every(([, , ahead], i) => i === 0 || ahead < roof[i - 1]![2]) ? []
      : [`${roof[0]![0].toFixed(1)} aside: ${roof.map(([, up, ahead]) => `${(ahead - mouth.contact(Math.abs(roof[0]![0]) / mouth.half)[1]).toFixed(2)},${(up - roof[0]![1]).toFixed(2)}`).join(" ")}`];
  });
  assert.deepEqual(folded, []);
});

test.each(["averageWoman", "averageMan"] as const)("no ledge lies in the cheek of %s under the corner of the mouth", (name: Name): void => {
  const { head } = lay(name);
  const { mouthSide, stomion, jawMiddle } = head.landmarks;
  const found: string[] = [4, 8, 12].flatMap((past): string[] => {
    const left: number = mouthSide[0] + past;
    const line: number[] = Array.from({ length: 12 }, (_, i) => stomion[1] + 6 - 3 * i).filter((up) => up > jawMiddle[1] + 5).map((up) => head.front(left, up));
    const turns: number[] = turnsOf(line, 3);
    // Down to the border the cheek only leans in more. ESTIMATE: 8 degrees back over 3 mm are not seen as a crease.
    return turns.every((turn) => turn > -8) ? [] : [`${left.toFixed(0)} aside, from 6 over the lips down by 3: ${line.map((ahead) => (ahead - head.landmarks.subnasale[2]).toFixed(1)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the border of the jaw of %s parts the cheek from the floor under it, and the floor goes round into the neck", (name: Name): void => {
  const { head: { at, carry, tube } } = lay(name);
  const found: string[] = [25, 35, 45, 55, 65].flatMap((direction): string[] => {
    const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(direction * Math.PI / 180), AutoMovieGeometryMath.sin(direction * Math.PI / 180)];
    // The skin in one direction from the neck up to the cheek, by steps of 3 mm along it.
    const line: AutoMovieVector3Tuple[] = [at(0.75, direction)];
    const places = [0.75];
    for (let place: number = 0.75; place < 1.8; place += 0.002) {
      const point: AutoMovieVector3Tuple = at(place, direction);
      if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, line.at(-1)!)) >= 3) {
        line.push(point);
        places.push(place);
      }
    }
    const ways: AutoMovieVector3Tuple[] = line.slice(1).map((point, i) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, line[i]!))!);
    // Out over a border the skin turns by positive degrees, in a fold by negative ones.
    const turns: number[] = ways.slice(1).map((way, i) => AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(ways[i]!, way), [-sin, 0, cos]), AutoMovieGeometrySolidVector.dot(ways[i]!, way)) * 180 / Math.PI);
    const border: number = Math.max(...turns.slice(4).map((_, i) => turns.slice(i, i + 5).reduce((sum, turn) => sum + turn, 0)));
    // ESTIMATE: a border that turns by less than 30 degrees over 15 mm is not seen from the side. Beside the angle the neck lies nearly as far out as the jaw,
    // and the border runs out there. A fold as round as 10 mm turns by 17 over 3 mm, and a border as round as 6 mm by 29.
    if ((direction < 35 || border > 30) && turns.every((turn) => turn > -17 && turn < 29)) return [];
    const shifts = places.map((place, i) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(line[i]!, carry(tube.at(place, direction)))));
    const first = turns.findIndex((turn) => turn <= -17 || turn >= 29);
    const chords = first < 0 ? [] : line.slice(first, first + 3);
    return [`${direction} degrees, border ${border}, first bad turn ${first}, points ${JSON.stringify(chords)}: turns ${turns.map((turn) => turn.toFixed(3)).join(" ")}; ${line.map(([x, y, z]) => `${(x * cos + z * sin).toFixed(0)},${y.toFixed(0)}`).join(" ")}. ` +
      `Jaw at ${borderHumanJaw(direction).place}, station and movement from the carried skin in mm: ${places.map((p, i) => `${p.toFixed(3)}/${shifts[i]!.toFixed(3)}`).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["averageWoman", "averageMan"] as const)("the recessed head of %s stays behind the common lid strip on both sides", (name) => {
  const own = subjects![name];
  const { head, lids } = own.face();
  const sketch = own.head();
  const recessed = AutoMovieGeometryLoftAssembly.prepareDistance(sketch);
  const observed = [];
  for (const left of [true, false]) {
    const lid = left ? lids[0] : lids[1] ?? lids[0];
    let checked = 0;
    let all = 0;
    for (const [row, ring] of drawHumanLids(head, lid).rows.entries()) {
      for (let k = 3; k < 14; ++k) {
        const p = ring[k]!;
        const distance = lid.beside(p[0] - lid.eye[0], p[1] - lid.eye[1]);
        if (distance > lid.lap) continue;
        ++all;
        if (distance >= lid.under) ++checked;
        const point = left ? p : reflectHumanPoint(p);
        const deep = -recessed(point);
        // Keep the original common strip, and also check the
        // descent toward the globe on both sides of the head.
        observed.push({ row, k, left, point, distance, way: distance / lid.lap, under: lid.under, deep });
      }
    }
    assert.ok(checked > 0);
    assert.ok(all > 40);
  }
  // Same emergence limit as the full lid and lip join, in mm.
  const found = observed.filter(({ deep }) => !(deep <= 0.028));
  if (!found.length) return;
  // Keep the station labels and both lateral coordinates. Remove the recess to
  // separate errors in the carrier loft from the sampled return.
  const columns = sketch.rows[0]!.length;
  const half = columns / 2 + 1;
  assert.equal(own.raw.length, sketch.rows.length * half + 1);
  const rows = sketch.rows.map((ring, i) => ring.map((_, j) =>
    j < half ? own.raw[i * half + j]! : reflectHumanPoint(own.raw[i * half + columns - j]!)));
  const raw = AutoMovieGeometryLoftAssembly.prepareDistance({ ...sketch, rows });
  // A second control keeps the mouth return and changes only the
  // lid cut. A distant change to a knot can otherwise look local.
  const [first, second] = lids;
  const noCut = (lid: typeof first) => ({ ...lid, beside: () => Infinity });
  const plain = drawHumanHead(head, second ? [noCut(first), noCut(second)] : [noCut(first)], own.face().mouth);
  assert.deepEqual(plain.places, sketch.places);
  const mouthOnly = AutoMovieGeometryLoftAssembly.prepareDistance(plain);
  // Include the earlier outer-corner failure even if it has moved
  // below the limit. A change at the shell can move the peak inwards.
  const report = observed.filter(({ row, k, deep }) => !(deep <= 0.028) || (row === 1 && k === 9));
  const faults = report.sort((a, b) => b.deep - a.deep).map((site) => {
    const { point: [x, y, z] } = site;
    const front = head.front(Math.abs(x), y);
    const nearest = rows.flatMap((ring, i) => ring.flatMap(([a, b, c], j) => {
      const square = (x - a) * (x - a) + (y - b) * (y - b);
      if (square > 16 || Math.abs(z - c) > 15) return [];
      return [{ i, j, square, a, b, c, sink: c - sketch.rows[i]![j]![2] }];
    })).sort((a, b) => a.square - b.square).slice(0, 6);
    const depth = (read: typeof raw) => {
      const distance = (ahead: number) => read([x, y, ahead]);
      return distance(z - 1) * distance(z + 1) < 0
        ? crossing(distance, z - 1, z + 1, 1e-6) - front
        : undefined;
    };
    return { ...site, front, bare: -raw(site.point), mouthOnly: -mouthOnly(site.point), off: z - front,
      forward: [depth(raw), depth(mouthOnly), depth(recessed)], nearest };
  });
  assert.equal(found.length, 0, JSON.stringify(faults));
});

test.each(["averageWoman", "averageMan"] as const)("both diagonals of the mouth rows on %s keep the orientation they had before recessing the skin", (name) => {
  const own = subjects![name];
  const { rows } = own.head();
  const { mouth } = own.face();
  const columns = rows[0]!.length;
  const half = columns / 2 + 1;
  // One sample per left column and the closing pole. Even the second
  // diagonal and the opposite side must not require another skin lookup.
  assert.equal(own.raw.length, rows.length * half + 1);
  const before = (i: number, j: number) => j < half ? own.raw[i * half + j]! : reflectHumanPoint(own.raw[i * half + columns - j]!);
  const failures: string[] = [];
  let cells = 0;
  for (let i = 1; i < rows.length; ++i) for (let j = 1; j < columns; ++j) {
    const [x, y, z] = rows[i]![j]!;
    if (Math.abs(x) >= mouth.half || Math.abs(y - mouth.middle(Math.abs(x) / mouth.half)) > mouth.half) continue;
    if (z < mouth.contact(Math.abs(x) / mouth.half)[1] - mouth.half) continue;
    const corners = [[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]] as const;
    const bare = corners.map(([r, c]) => before(r, c));
    const sunk = corners.map(([r, c]) => rows[r]![c]!);
    const signs = (points: AutoMovieVector3Tuple[]) => points.map((p, k) =>
      AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(points[(k + 1) % 4]!, p), AutoMovieGeometrySolidVector.sub(points[(k + 2) % 4]!, p))[2]);
    const a = signs(bare);
    const b = signs(sunk);
    if (!a.every((value, k) => value > 0 && b[k] === value))
      failures.push(JSON.stringify({ i, j, bare, sunk, a, b }));
    ++cells;
  }
  assert.ok(cells > 0);
  assert.deepEqual(failures, []);
});

test.each([16, 32])("the cheek normals over the jaw turn evenly along %i meridians", (count) => {
  const { jawSide, jawBack, zygion, masseter } = HUMAN_HEAD_SITES.landmarks;
  const issues = [];
  for (const name of ["averageWoman", "averageMan", "caio", "luiza", "karim"] as const) {
    const { at, tube, carry } = subjects![name].face().head;
    // The same 18 mm cheek radius in the other direction. Track the
    // normal, since a crease slanted across a row can escape a single
    // horizontal cut. Measure spacing on the final skin in mm.
    const normal = (read: typeof at, p: number, t: number) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.sub(read(p + 0.001, t), read(p - 0.001, t)),
      AutoMovieGeometrySolidVector.sub(read(p, t + 0.125), read(p, t - 0.125)),
    ))!;
    const start = (masseter.place + jawSide.place) / 2;
    const step = (zygion.place - start) / 16;
    let worst = { turn: 0, place: 0, bend: 0 };
    for (let j = 0; j < count; ++j) {
      const t = jawSide.direction + (jawBack.direction - jawSide.direction) * j / (count - 1);
      let before = at(start, t);
      let last = normal(at, start, t);
      for (let i = 1; i <= 16; ++i) {
        const p = start + step * i;
        const here = at(p, t);
        const next = normal(at, p, t);
        const angle = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(last, next)), AutoMovieGeometrySolidVector.dot(last, next));
        const bend = angle * (180 / Math.PI) * 4 / AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(here, before));
        assert.ok(bend >= 0 && bend < Infinity);
        if (bend > worst.bend) worst = { turn: t, place: p, bend };
        before = here;
        last = next;
      }
    }
    if (worst.bend < 13) continue;
    const { turn, place } = worst;
    const samples = [-2, -1, 0, 1].map((i) => {
      const p = place + step * i;
      const raw = tube.at(p, turn);
      return { p, raw, moved: carry(raw), point: at(p, turn), normal: normal(at, p, turn) };
    });
    // Trace the whole approach to the fixed side, including the
    // transition out of the border round, on the failing meridian.
    const foot = HUMAN_HEAD_SITES.landmarks.gonion.place;
    const middle = (foot + zygion.place) / 2;
    const approach = Array.from({ length: 17 }, (_, i) => {
      const p = foot + (middle - foot) * i / 16;
      const raw = tube.at(p, turn);
      return { p, raw, moved: carry(raw), point: at(p, turn) };
    });
    issues.push({ name, ...worst, samples, approach });
  }
  assert.equal(issues.length, 0, JSON.stringify(issues));
});

test.each([16, 32])("the cheek between the ramus and the arch keeps a round over %i levels", (count) => {
  const { jawSide, zygion, masseter } = HUMAN_HEAD_SITES.landmarks;
  const issues = [];
  for (const name of ["averageWoman", "averageMan"] as const) {
    const { at, tube } = lay(name).head;
    // Check the narrow sector between the jaw and arch bearings and
    // both neighbours. Use the same 18 mm minimum cheek radius as on
    // the front, measuring turns of a horizontal cut in degrees per 4 mm.
    const turns = Array.from({ length: 13 }, (_, k) => jawSide.direction - 8 + k * 2);
    for (let i = 0; i < count; ++i) {
      const station = masseter.place + (zygion.place - masseter.place) * (i + 0.5) / count;
      const height = at(station, zygion.direction)[1];
      const points = turns.map((turn) => {
        const place = AutoMovieGeometryMath.bracketedRoot((p) => at(p, turn)[1] - height, 1.4, 2.2, 1e-7);
        return { turn, place, point: at(place, turn) };
      });
      const chords = points.slice(1).map(({ point }, j) => {
        const [x, , z] = AutoMovieGeometrySolidVector.sub(point, points[j]!.point);
        return { angle: AutoMovieGeometryMath.atan2(x, z), length: AutoMovieGeometryMath.hypot(x, z) };
      });
      for (let j = 1; j < chords.length; ++j) {
        const a = chords[j - 1]!;
        const b = chords[j]!;
        const bend = (a.angle - b.angle) * (180 / Math.PI) * 8 / (a.length + b.length);
        if (Math.abs(bend) < 13) continue;
        const sample = points.slice(j - 1, j + 2).map(({ turn, place, point }) => ({
          turn, place, point, base: tube.at(place, turn),
        }));
        issues.push({ name, height, bend, sample });
      }
    }
  }
  issues.sort((a, b) => Math.abs(b.bend) - Math.abs(a.bend));
  assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 3)));
});

test.each(["averageWoman", "averageMan", "caio", "luiza", "karim", "heavyMan"] as const)(
  "the side of %s meets the cheek with a common tangent at the jaw angle",
  (name) => {
    const { at, tube } = subjects![name].face().head;
    const { gonion, jawSide } = HUMAN_HEAD_SITES.landmarks;
    // Read the two one-sided section tangents independently of
    // the drawn rows. A step of 0.0001 mm on a 4 mm round turns
    // less than the 0.001 radian allowance of the contact checks.
    const p = gonion.place;
    const failures = [];
    for (let i = 1; i <= 8; ++i) {
      const turn = jawSide.direction * i / 8;
      for (const [stage, read] of [["form", tube.at], ["fitted", at]] as const) {
        const here = read(p, turn);
        const lower = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(here, read(p - 1e-6, turn)))!;
        const upper = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(read(p + 1e-6, turn), here))!;
        const jump = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(lower, upper));
        if (!(jump < 0.001)) failures.push({ stage, turn, here, jump });
      }
    }
    assert.equal(failures.length, 0, JSON.stringify(failures));
  },
);

test.each(["averageWoman", "averageMan", "caio", "luiza", "karim", "heavyMan"] as const)(
  "the fold below the angle of %s keeps its round across the jaw as well as along it",
  (name) => {
    const { at, tube, carry } = subjects![name].face().head;
    // A diagonal groove can run parallel to a measured meridian.
    // Cut it along both diagonals and the two coordinate lines.
    // Read to either side at 3 mm just as in the border test. Only
    // the normal component of the turn can be a fold in the skin.
    const cuts = [[1, 0], [1, 1], [0, 1], [1, -1]] as const;
    const grid = Array.from({ length: 71 }, (_, i) =>
      Array.from({ length: 61 }, (_, j) => at(0.9 + i / 100, j - 12)));
    // Four pixels of the 960 px head profile span about 1.5 mm
    // at the cheek. A 3 mm chord on a 10 mm fold already leaves
    // a sagitta of 0.113 mm, greater than the skin allowance.
    // Keep the broader chords too. Both use the same curvature.
    const checks = cuts.map(([di, dj]) => ({
      di, dj,
      spans: [1.5, 3].map((mm) => ({ mm, angle: -Infinity, i: 0, j: 0, low: 0, high: 0 })),
    }));
    for (let i = 15; i <= 59; ++i) {
      for (let j = 12; j <= 48; ++j) {
        const here = grid[i]![j]!;
        const n = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(
          AutoMovieGeometrySolidVector.sub(grid[i + 1]![j]!, grid[i - 1]![j]!),
          AutoMovieGeometrySolidVector.sub(grid[i]![j + 1]!, grid[i]![j - 1]!),
        ))!;
        for (const { di, dj, spans } of checks) {
          const tilt = (step: number, sign: number, mm: number) => {
            for (let k = step; ; k += sign) {
              const point = grid[i + k * di]?.[j + k * dj];
              if (!point) return undefined;
              const v = AutoMovieGeometrySolidVector.sub(point, here);
              const length = AutoMovieGeometrySolidVector.norm(v);
              if (length >= mm)
                return { k, rate: AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(n, v), AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(n, v))) / length };
            }
          };
          let low = -1;
          let high = 1;
          for (const worst of spans) {
            const before = tilt(low, -1, worst.mm);
            const after = tilt(high, 1, worst.mm);
            if (!before || !after) break;
            low = before.k;
            high = after.k;
            const angle = (before.rate + after.rate) * 3 * 180 / Math.PI;
            assert.ok(angle >= -180 && angle <= 180);
            if (angle > worst.angle) Object.assign(worst, { angle, i, j, low, high });
          }
        }
      }
    }
    const peaks = [];
    for (const { di, dj, spans } of checks) for (const { angle, i, j, mm, low, high } of spans) {
      assert.ok(angle >= -180 && angle <= 180);
      // A 10 mm throat round turns through 17 degrees in 3 mm.
      if (angle < 17) continue;
      const samples = [low, 0, high].map((delta) => {
        const p = 0.9 + (i + di * delta) / 100;
        const t = j + dj * delta - 12;
        const raw = tube.at(p, t);
        return { p, t, raw, mapped: carry(raw), at: grid[i + di * delta]![j + dj * delta]! };
      });
      // Locate the bend relative to the throat and the mandibular
      // border even when a single chord crosses both rounds.
      const turn = j - 12;
      const { place, border } = borderHumanJaw(turn);
      const floor = Array.from({ length: 9 }, (_, k) =>
        at(place + (border - place) * k / 8, turn));
      peaks.push({ di, dj, mm, angle, samples, place, border, floor });
    }
    assert.deepEqual(peaks, [], JSON.stringify(peaks));
  },
);

test.each(["averageWoman", "averageMan", "heavyMan", "caio", "luiza", "karim"] as const)("the continuous profile behind the jaw of %s has no crease before drawing", (name) => {
  const { at, tube, carry, landmarks: { gonion } } = subjects![name].face().head;
  // Take both derivatives on the head itself, independently of the
  // displaced sketch rows. Compare neighboring normals per millimetre
  // of actual travel in the same posterior band as the diagonal test.
  const normal = (read: typeof at, p: number, t: number) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(
    AutoMovieGeometrySolidVector.sub(read(p + 0.001, t), read(p - 0.001, t)),
    AutoMovieGeometrySolidVector.sub(read(p, t + 0.125), read(p, t - 0.125)),
  ))!;
  const sample = (p: number, t: number) => {
    const point = at(p, t);
    if (Math.abs(point[1] - gonion[1] + 10) > 20 ||
      point[2] < gonion[2] - 30 || point[2] > gonion[2] + 5) return undefined;
    return { p, t, point, n: normal(at, p, t) };
  };
  type Site = NonNullable<ReturnType<typeof sample>>;
  const peak = new Map<string, { bend: number; a: Site; b: Site }>();
  const compare = (axis: string, a: Site | undefined, b: Site | undefined) => {
    if (!a || !b) return;
    const angle = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(a.n, b.n)), AutoMovieGeometrySolidVector.dot(a.n, b.n));
    const bend = angle * (180 / Math.PI) / AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a.point, b.point));
    assert.ok(bend >= 0 && bend < Infinity);
    if (bend > (peak.get(axis)?.bend ?? -1)) peak.set(axis, { bend, a, b });
  };
  let last: (Site | undefined)[] = [];
  for (let t = -36; t <= 27; t += 3) {
    const line = Array.from({ length: 101 }, (_, i) => sample(0.6 + i / 100, t));
    for (const [i, point] of line.entries()) {
      compare("along", line[i - 1], point);
      compare("across", last[i], point);
    }
    last = line;
  }
  assert.equal(peak.size, 2);
  const trace = ({ p, t, point, n }: Site) => {
    const form = tube.at(p, t);
    return { p, t, form, direct: carry(form), point, n };
  };
  // The minimum 4 mm round of the assembled skin applies before seating too.
  const faults = [...peak].flatMap(([axis, { bend, a, b }]) =>
    bend < 15 ? [] : [{ axis, bend, gonion, samples: [trace(a), trace(b)] }]);
  assert.deepEqual(faults, [], JSON.stringify(faults));
});

test.each(["averageWoman", "averageMan", "heavyMan", "caio", "luiza", "karim"] as const)("the skin between the rows behind the jaw angle of %s faces outwards", (name) => {
  const { at, tube, carry, landmarks: { gonion } } = subjects![name].face().head;
  // Sample halfway between the six-degree meridians, independently of
  // the row warp and seating. The two local chords span a tenth of a
  // station step and a twentieth of a column. Neither follows a diagonal.
  const reversed: string[] = [];
  let checked = 0;
  for (let turn = -39; turn < 30; turn += 6) {
    for (let i = 0; i < 70; ++i) {
      const place = 0.2 + 0.025 * (i + 0.5);
      const point = at(place, turn);
      if (point[1] < gonion[1] - 30 || point[1] > gonion[1] + 10 ||
        point[2] < gonion[2] - 30 || point[2] > gonion[2] + 5) continue;
      ++checked;
      const sign = (read: typeof at) => AutoMovieGeometrySolidVector.cross(
        AutoMovieGeometrySolidVector.sub(read(place + 0.00125, turn), read(place - 0.00125, turn)),
        AutoMovieGeometrySolidVector.sub(read(place, turn + 0.15), read(place, turn - 0.15)),
      )[0];
      const deployed = sign(at);
      if (deployed > 0) continue;
      const form = sign((p, t) => tube.at(p, t));
      const direct = sign((p, t) => carry(tube.at(p, t)));
      reversed.push(JSON.stringify({ turn, place, point, gonion, form, direct, deployed }));
    }
  }
  assert.ok(checked > 0);
  assert.equal(reversed.length, 0, reversed.slice(0, 4).join("\n"));
});

test.each(["averageWoman", "averageMan", "caio", "luiza", "karim"] as const)("Locate reversed jaw cells before seating and keep full edge checks after seating — both diagonals behind the jaw angle of %s face outwards", (name) => {
  const own = subjects![name];
  const { measures, trunk } = own.base();
  const { rows } = own.head();
  const seated = prepareHumanBodyDrawing(measures).head(trunk.tube, own.head()).rows;
  const { gonion } = own.face().head.landmarks;
  // In profile the skin behind the angle is a single sheet. Both triangles
  // on either diagonal must face the observer standing to the left.
  const reversed: string[] = [];
  const inverted = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple, d: AutoMovieVector3Tuple) => {
    for (const [p, q, r] of [[a, c, b], [b, c, d], [a, c, d], [a, d, b]] as const)
      if (AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q, p), AutoMovieGeometrySolidVector.sub(r, p))[0] <= 0) return true;
    return false;
  };
  let checked = 0;
  for (let i = 1; i < rows.length; ++i) {
    const lower = rows[i - 1]!;
    const upper = rows[i]!;
    for (let j = 1; j < lower.length / 2; ++j) {
      const a = lower[j - 1]!;
      const b = lower[j]!;
      const c = upper[j - 1]!;
      const d = upper[j]!;
      // The diagonal below the ear reaches 25 mm behind the angle.
      // Include another 5 mm to cover its transition into the neck.
      if (a[1] < gonion[1] - 30 || a[1] > gonion[1] + 10 ||
        a[2] < gonion[2] - 30 || a[2] > gonion[2] + 5) continue;
      ++checked;
      const raw = inverted(a, b, c, d);
      const after = inverted(seated[i - 1]![j - 1]!, seated[i - 1]![j]!, seated[i]![j - 1]!, seated[i]![j]!);
      if (raw || after) reversed.push(JSON.stringify({ i, j, raw, after, a, b, c, d, gonion }));
    }
  }
  assert.ok(checked > 0);
  if (reversed.length === 0) return;
  const { at } = own.face().head;
  const sections = [0, 6, 12, 18, 24, 30].map((turn) => {
    const { place, border } = borderHumanJaw(turn);
    return [turn, ...Array.from({ length: 9 }, (_, i) =>
      at(place + (i - 2) * (border - place) / 6, turn).map((mm) => mm.toFixed(2)).join())].join(" ");
  });
  assert.equal(reversed.length, 0, [...reversed.slice(0, 4), ...sections].join("\n"));
});

test.each(["averageWoman", "averageMan", "heavyMan", "caio", "luiza", "karim"] as const)("the skin of %s goes over from the neck to the jaw without a crease", (name: Drawing): void => {
  const own = subjects![name];
  const { measures, trunk, face: { landmarks: { gonion } } } = own.base();
  // Only the neck rows of these two parts enter the original join.
  // The seat between the thighs affects the torso only below the hip.
  const draw = prepareHumanBodyDrawing(measures);
  const sketches: Readonly<Record<"trunk" | "head", IHumanSkinSketch>> = {
    trunk: draw.torso(trunk),
    head: draw.head(trunk.tube, own.head()),
  };
  draw.back(sketches.trunk, []);
  const near = (part: "trunk" | "head"): IHumanSkinSketch => {
    const { rows, places, detail, half } = sketches[part];
    const middles: AutoMovieVector3Tuple[] = rows.map((row) => row.reduce<AutoMovieVector3Tuple>(([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length], [0, 0, 0]));
    const kept: number[] = middles.flatMap(([, y], i) => (y > gonion[1] - 90 && y < gonion[1] + 45 ? [i] : []));
    return { detail, half, rows: kept.map((i) => rows[i]!), ...(places && { places: kept.map((i) => places[i]!) }), start: middles[kept[0]!]!, end: middles[kept.at(-1)!]! };
  };
  const join = (node: IHumanSkinNode): Exclude<IHumanSkinNode, string> | undefined => typeof node === "string" ? undefined
    : node.type === "union" && node.radius === HUMAN_SKIN_JOINS.neck ? { ...node, children: ["trunk", "head"] }
    : (node.type === "pair" ? [node.child] : node.children).reduce<Exclude<IHumanSkinNode, string> | undefined>((found, child) => found ?? join(child), undefined);
  const parts: Readonly<Record<"trunk" | "head", IHumanSkinSketch>> = { trunk: near("trunk"), head: near("head") };
  const composed = composeHumanSkin(join(HUMAN_SKIN_ASSEMBLY)!, parts);
  // Mesh without the optional face-bound diagnostic pass: the triangles and normals are identical.
  const meshed = AutoMovieGeometryLoftAssembly.mesh(composed.tree, composed.mirror);
  const { positions, normals, indices } = keepOuterSkin({
    positions: meshed.positions,
    normals: meshed.normals,
    indices: meshed.indices,
    owners: meshed.owners,
    parts: meshed.parts,
    charts: meshed.charts,
    notes: [],
  });
  const read = (values: Float64Array, i: number): AutoMovieVector3Tuple => [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!];
  const faces = Array.from({ length: indices.length / 3 }, (_, i) => {
    const ids: number[] = [0, 1, 2].map((k) => indices[3 * i + k]!);
    return { ids, corners: ids.map((id) => read(positions, id)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] };
  }).filter(({ corners }) => corners.some(([x]) => x > 0));
  const skin = (up: number, ahead: number): { point: AutoMovieVector3Tuple; normal: AutoMovieVector3Tuple } | undefined => {
    let most: { point: AutoMovieVector3Tuple; normal: AutoMovieVector3Tuple } | undefined;
    for (const { ids, corners: [[a, ay, az], [b, by, bz], [c, cy, cz]] } of faces) {
      if (up < Math.min(ay, by, cy) || up > Math.max(ay, by, cy) || ahead < Math.min(az, bz, cz) || ahead > Math.max(az, bz, cz)) continue;
      const area: number = (bz - az) * (cy - ay) - (by - ay) * (cz - az);
      if (area === 0) continue;
      const [v, w]: [number, number] = [((ahead - az) * (cy - ay) - (up - ay) * (cz - az)) / area, ((bz - az) * (up - ay) - (by - ay) * (ahead - az)) / area];
      const x: number = a + v * (b - a) + w * (c - a);
      if (v < 0 || w < 0 || v + w > 1 || x < (most?.point[0] ?? 0)) continue;
      most = { point: [x, up, ahead], normal: AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.combine([1 - v - w, v, w].map((share, k): [number, AutoMovieVector3Tuple] => [share, read(normals, ids[k]!)])))! };
    }
    return most;
  };
  const degrees = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.acos(Math.min(1, AutoMovieGeometrySolidVector.dot(a, b))) * 180 / Math.PI;
  // Include the whole diagonal behind the angle as well as the
  // border forward of it. Keep every original millimetre sample.
  const net = Array.from({ length: 23 }, (_, i) => Array.from({ length: 57 }, (_, k) => skin(gonion[1] + 4 - 2 * i, gonion[2] - 30 + k)));
  const turns: number[][] = net.slice(1).map((row, i) => row.slice(1).map((here, k) => {
    const [before, over] = [row[k], net[i]![k + 1]];
    return here && before && over ? Math.max(degrees(here.normal, before.normal), degrees(here.normal, over.normal) / 2) : 0;
  }));
  // ESTIMATE: a round of 4 mm turns by 14 degrees over a millimetre. A narrower one looks like a crease or the edge of a flap.
  if (turns.every((row) => row.every((turn) => turn < 15))) return;
  const head = AutoMovieGeometryLoftAssembly.prepareDistance(parts.head);
  const torso = AutoMovieGeometryLoftAssembly.prepareDistance(parts.trunk);
  const raw = AutoMovieGeometryLoftAssembly.prepareDistance(own.head());
  const { tree, mirror } = composeHumanSkin(join(HUMAN_SKIN_ASSEMBLY)!, parts);
  const blend = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  const worst = Math.max(...turns.flat());
  const i = turns.findIndex((row) => row.some((angle) => Object.is(angle, worst)));
  const k = turns[i]!.findIndex((angle) => Object.is(angle, worst));
  const samples = [net[i + 1]![k + 1]!, net[i + 1]![k]!, net[i]![k + 1]!].map(({ point, normal }) =>
    ({ point, normal, beforeSeat: raw(point), head: head(point), trunk: torso(point), joined: blend(point) }));
  // The section of the head whose border lies nearest to that place, by equal shares of its way from the neck over the border.
  const { head: { at } } = own.face();
  const off = (turn: number): number => Math.min(...Array.from({ length: 21 }, (_, k) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(1.1 + 0.02 * k, turn), samples[0]!.point))));
  const turn = Array.from({ length: 61 }, (_, k) => -90 + 3 * k)
    .map((bearing) => ({ bearing, distance: off(bearing) }))
    .reduce((best, next) => next.distance < best.distance ? next : best).bearing;
  const { place: end, border } = borderHumanJaw(turn);
  const section = [-24, -18, -12, -6, 0, 6, 12, 18, 24].map((step) => step + turn)
    .filter((bearing) => Math.abs(bearing) <= 90).map((turn) => `\n${turn}: ${Array.from({ length: 13 }, (_, k) =>
    at(end - 0.1 + (border - end + 0.3) * k / 12, turn).map((mm) => mm.toFixed(1)).join()).join(" ")}`);
  assert.fail(`Peak ${worst} degrees/mm, here, behind and above with part distances in mm: ${JSON.stringify(samples)}. ` +
    `Section at ${turn} from ${(end - 0.1).toFixed(3)} to ${(border + 0.2).toFixed(3)}, border at ${border.toFixed(3)}: ${section.join(" ")}. ` +
    `degrees over a millimetre in base 36, from ${gonion.map((v) => v.toFixed(0))} less 29 forward and from 2 over it down by 2:\n${turns.map((row) =>
    row.map((turn) => Math.min(35, Math.round(turn)).toString(36)).join("")).join("\n")}`);
});

test.each(["averageWoman", "averageMan"] as const)("the side of %s widens from the neck to the jaw without a ring", (name: Name): void => {
  const { head: { at, tragion } } = lay(name);
  const line: AutoMovieVector3Tuple[] = Array.from({ length: 40 }, (_, i) => at(0.6 + 0.025 * i, 0)).filter(([, y]) => y < tragion[1]);
  const lowest: number = line.reduce((least, [x], i) => (x < line[least]![0] ? i : least), 0);
  // From the narrowest place on the side only widens. ESTIMATE: a tenth of a millimetre is not seen.
  assert.ok(line.slice(lowest + 1).every(([x], i) => x > line[lowest + i]![0] - 0.1), line.map(([x, y]) => `${y.toFixed(0)}:${x.toFixed(1)}`).join(" "));
});
