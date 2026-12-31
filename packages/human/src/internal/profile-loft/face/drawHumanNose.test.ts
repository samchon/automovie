import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import type { IHumanNose } from "./IHumanNose";
import { drawHumanNose } from "./drawHumanNose";
import { drawHumanNostril } from "./drawHumanNostril";
import { humanSkinGenerator } from "./humanSkinGenerator";
import { layHumanNose } from "./layHumanNose";
import { traceHumanAlarJoin } from "./traceHumanAlarJoin";

/**
 * Noses on a cheek that falls back evenly, without a head: the mean widths of the survey that `layHumanNose` cites, the way from the
 * subnasale to the tip up and forward at the mean slopes that it states, and the root over the subnasale. ESTIMATE: both ways to the tip
 * are 20.2 and 22 mm long, and the cheek lies 13 mm behind the subnasale 17 mm aside.
 */
const NOSES = {
  woman: { sex: "female", width: 32.6, rise: 12.6, run: 15.8, root: 48 },
  man: { sex: "male", width: 36.1, rise: 12.8, run: 17.9, root: 52 },
} as const;
type Name = keyof typeof NOSES;

function lay(name: Name): IHumanNose {
  const { sex, width, rise, run, root } = NOSES[name];
  return layHumanNose(
    { sellion: [0, root, -4], subnasale: [0, 0, 0], pronasale: [0, rise, run] }, sex,
    { width, height: root, protrusion: AutoMovieGeometryMath.hypot(rise, run) }, (left) => -0.045 * left * left,
  );
}

/** The parts of the nose as the whole skin joins them. */
const PARTS = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["nose", "noseTip", "noseWing", "columella", "noseRim"]))!;

test.each(["woman", "man"] as const)("the %s alar edge and lining follow each tilted passage in both halves", (name) => {
  const nose = lay(name);
  const parts = drawHumanNose(nose);
  const passage = drawHumanNostril(nose);
  const n = passage.rows[0]!.length;
  const trace = (source: IHumanSkinSketch, right: boolean, count: number) =>
    traceHumanAlarJoin(source, parts.noseRim, parts.noseWing, parts.columella, right, count, parts.noseTip, undefined, parts.nose);
  for (const count of [12, 24]) {
    const left = trace(passage, false, count);
    const right = trace(passage, true, count);
    assert.deepEqual(left.notes, []);
    assert.deepEqual(right.notes, []);
    assert.ok(left.margin.some((site) => site.part === "noseRim"));
    assert.ok(left.margin.some((site) => site.part === "columella" || site.part === "noseTip"));
    assert.equal(left.lining.length, passage.rows.length - 1);
    assert.ok(left.rays.some((ray) => !Number.isInteger(ray)));
    for (const [i, ray] of left.rays.entries()) {
      const next = left.rays[(i + 1) % count]!;
      assert.ok(Math.abs((ray - next + n) % n - n / count) < 1e-10);
      const a = left.margin[i]!;
      const b = right.margin[i]!;
      assert.deepEqual(b.point, [-a.point[0], a.point[1], a.point[2]]);
      assert.equal(a.part, b.part);
      assert.ok(b.part !== "nostril" && b.part !== "nostril.right");
      const part = parts[b.part]!;
      const at = humanSkinGenerator(part, b.share * part.rows[0]!.length);
      const central = b.part === "columella" || b.part === "noseTip" || b.part === "nose";
      assert.ok(AutoMovieGeometrySolidVector.distance(at(b.station), central ? b.point : a.point) < 1e-9);
      const along = humanSkinGenerator(passage, ray);
      assert.ok(AutoMovieGeometrySolidVector.distance(a.point, left.lining[0]![i]!.point) > 0);
      let previous = -1;
      for (const [j, course] of left.lining.entries()) {
        const site = course[i]!;
        assert.ok(site.station > previous);
        assert.equal(site.share, ray / n);
        assert.ok(AutoMovieGeometrySolidVector.distance(site.point, along(site.station)) < 1e-10);
        const [x, y, z] = site.point;
        assert.deepEqual(right.lining[j]![i]!.point, [-x, y, z]);
        previous = site.station;
      }
      assert.equal(previous, passage.rows.length - 1);
    }
  }
  const away = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + 100, y, z];
  const missing = trace({
    ...passage, start: away(passage.start!), end: away(passage.end!),
    rows: passage.rows.map((row) => row.map(away)),
  }, true, 12);
  assert.equal(missing.notes.filter(({ node }) => node === "nostril.right").length, 12);
});

test.each(["woman", "man"] as const)("the %s lobule carries the tip and each vestibule removes real tissue", (name) => {
  const nose = lay(name);
  const whole = drawHumanNose(nose);
  const pieces = { ...whole, nostril: drawHumanNostril(nose) };
  const read = (names: string[]) => {
    const node = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(names))!;
    const { tree, mirror } = composeHumanSkin(node, pieces);
    return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  };
  const all = Object.keys(pieces);
  const material = all.filter((part) => part !== "nostril");
  const joined = read(material);
  const cut = read(all);
  const withoutTip = read(material.filter((part) => part !== "noseTip"));
  const withoutRoll = read(material.filter((part) => part !== "noseRim"));
  const p = NOSES[name];
  const tip: AutoMovieVector3Tuple = [0, p.rise, p.run - 0.4];
  assert.ok(joined(tip) < 0 && withoutTip(tip) > 0);
  assert.ok(cut(tip) < 0);
  assert.ok(pieces.noseRim!.rows.some((row) => row.some((at) =>
    withoutRoll(at) > 0.1 && cut(at) < withoutRoll(at) - 0.1)), "buried alar roll");
  const { rows } = pieces.nostril!;
  const middle = (i: number): AutoMovieVector3Tuple => {
    const ring = rows[i]!;
    const a = ring[0]!, b = ring[ring.length / 2]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  };
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 4; ++i) {
      const [x, y, z] = middle(i);
      const at: AutoMovieVector3Tuple = [sign * x, y, z];
      assert.ok(cut(at) > 0, `blocked passage at ${sign}, row ${i}`);
      if (i === 3) {
        assert.ok(joined(at) < 0);
        assert.ok(cut([0, y, z]) < 0, "the cuts must leave the septum in place");
      }
    }
  }
});

/** The outermost skin at shares of the length ahead of the subnasale and over the underside. */
function prepareSide(nose: IHumanNose, sketches: Readonly<Record<string, IHumanSkinSketch>>): (ahead: number, over: number) => number {
  const { tree, mirror } = composeHumanSkin(PARTS, sketches);
  const read = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  return (ahead, over) => {
    const at = (left: number): number => read(nose.place(left, ahead * nose.long, -over * nose.long));
    // The skin lies at least as far away as its distance, so the way in is walked by it.
    let left: number = nose.half + 2;
    for (let round: number = 0; round < 64 && left > 0; ++round) {
      const gap: number = at(left);
      if (gap < 0.01) return left;
      left -= gap;
    }
    throw new Error(`No nose at ${ahead}, ${over}`);
  };
}

/**
 * Millimetres that the groove over the wing is deep, by the way ahead to the tip, as in `FURROWS` of `layHumanFace.edges.test.ts`. A wing
 * that ends as a shelf over the tip is deeper, and one that has left no trace is shallower.
 */
const GROOVE: readonly (readonly [ahead: number, least: number, most: number])[] = [[0.05, 1.5, 3], [0.3, 1, 2], [0.6, 0.2, 0.4]];

test.each(["woman", "man"] as const)("the groove over the wing of a %s runs out at the side of the tip", (name): void => {
  const nose = lay(name);
  const side = prepareSide(nose, drawHumanNose(nose));
  const found: string[] = GROOVE.flatMap(([ahead, least, most]): string[] => {
    const line: number[] = Array.from({ length: 24 }, (_, i) => side(ahead, 0.1 + 0.05 * i));
    // The deepest hollow on the section of the side, square to the chord over it.
    const deep: number = Math.max(...line.flatMap((from, i) => line.slice(i + 2).map((to, k) => {
      const lean: number = (to - from) / (k + 2);
      return Math.max(...line.slice(i + 1, i + 2 + k).map((left, at) => from + lean * (at + 1) - left)) / AutoMovieGeometryMath.hypot(1, lean / (0.05 * nose.long));
    })));
    return deep > least && deep < most ? []
      : [`${ahead}: ${deep.toFixed(2)} deep, aside from 0.1 of the length up by 0.05: ${line.map((left) => left.toFixed(1)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["woman", "man"] as const)("the underside of the columella of a %s runs from the subnasale along one line that touches the tip", (name): void => {
  const nose = lay(name);
  const parts = drawHumanNose(nose);
  const flat = ([, y, z]: AutoMovieVector3Tuple): readonly [ahead: number, out: number] =>
    [y * nose.out[2] - z * nose.out[1], y * nose.out[1] + z * nose.out[2]];
  const radius: number = 0.4 * nose.long;
  const [middle, pole] = flat(parts.noseTip.end!);
  // The two sections between the nostrils. The seventh point of an oval is its lowest.
  for (const row of parts.columella.rows.slice(3, 5)) {
    const [ahead, out] = flat(row[6]!);
    // The line through the subnasale and this point passes the middle of the ball at its radius.
    const away: number = Math.abs(ahead * (pole - radius) - out * middle) / AutoMovieGeometryMath.hypot(ahead, out);
    assert.ok(nclose(away, radius, 1e-9), `${away} for ${radius}`);
  }
});

/** Bound as in the case of the columella in `layHumanFace.edges.test.ts`: a round of 4 mm turns by 14 degrees over a millimetre. */
test.each(["woman", "man"] as const)("the underside of a %s goes over from the columella into the tip without a step", (name): void => {
  const nose = lay(name);
  const { tree, mirror } = composeHumanSkin(PARTS, drawHumanNose(nose));
  const read = AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  const step: number = 0.05 * nose.long;
  const found: string[] = [0, 0.1, 0.2].flatMap((share): string[] => {
    const line: number[] = Array.from({ length: 13 }, (_, i): number => {
      let out: number = 4;
      for (let round: number = 0; round < 64; ++round) {
        const gap: number = read(nose.place(share * nose.half, (4 + i) * step, out));
        if (gap < 1e-4) return out;
        out -= gap;
      }
      throw new Error(`No underside at ${share}, ${i}`);
    });
    const leans: number[] = line.slice(1).map((out, i) => AutoMovieGeometryMath.atan2(out - line[i]!, step) * 180 / Math.PI);
    const turns: number[] = leans.slice(1).map((lean, i) => lean - leans[i]!);
    return turns.every((turn) => Math.abs(turn) < 14 * step) ? []
      : [`${share} of half the width aside: ${line.map((out) => out.toFixed(2)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
});

test.each(["woman", "man"] as const)("the %s alar arch rises outside the rotated opening without moving the sill or lining", (name) => {
  const nose = lay(name);
  // No free blade is available when the opening extends to the wing.
  // Keep both diameters, its rotation and the longitudinal support fixed.
  const flush = { ...nose, nostril: { ...nose.nostril, outer: nose.half } };
  const control = drawHumanNose(flush);
  const arched = drawHumanNose(nose);
  assert.deepEqual(arched.nose, control.nose);
  assert.deepEqual(arched.columella, control.columella);
  assert.deepEqual(drawHumanNostril(nose), drawHumanNostril(flush));
  let lifted = 0;
  for (const [i, row] of arched.noseWing.rows.entries()) {
    for (const [j, point] of row.entries()) {
      const plain = control.noseWing.rows[i]![j]!;
      assert.equal(point[0], plain[0]);
      if (point[0] <= nose.nostril.outer || j >= row.length / 2 || i <= 1 || i >= arched.noseWing.rows.length - 2) {
        assert.deepEqual(point, plain);
        continue;
      }
      const rise = point[1] - plain[1];
      const advance = point[2] - plain[2];
      assert.ok(rise >= 0);
      assert.ok(Math.abs(rise * nose.out[2] - advance * nose.out[1]) < 1e-9);
      if (rise > 0) ++lifted;
    }
  }
  assert.ok(lifted > 0);
});

test.each(["woman", "man"] as const)("the %s ridge uses one median projection for each supported section", (name) => {
  const nose = lay(name);
  const reads: number[] = [];
  const drawn = drawHumanNose({
    ...nose,
    skin: (left, out) => {
      if (left === 0) reads.push(out);
      return nose.skin(left, out);
    },
  });
  assert.deepEqual(drawn, drawHumanNose(nose));
  assert.ok(reads.length > 1);
  assert.equal(reads.length, new Set(reads).size);
  // The unobstructed tip and the buried column end are elliptic in
  // the nose frame. Compare every bearing with a direct evaluation.
  for (const row of [drawn.noseTip.rows.at(-1)!, drawn.columella.rows.at(-1)!]) {
    const diameter = Math.max(...row.map(([x]) => x)) - Math.min(...row.map(([x]) => x));
    const tip = row === drawn.noseTip.rows.at(-1);
    for (const [i, [x]] of row.entries()) {
      const angle = 2 * Math.PI * i / row.length;
      const expected = tip ? AutoMovieGeometryMath.sin(angle) : AutoMovieGeometryMath.cos(angle);
      assert.ok(Math.abs(2 * x / diameter - expected) < 1e-12);
    }
  }
});

test("the form of the nose follows from its landmarks and its width, and not from the thickness of its wing", (): void => {
  // The shares of the wing are two constants, one for women and one for men, so a form that reads them is a switch between the sexes.
  const nose = lay("woman");
  assert.deepEqual(drawHumanNose({ ...nose, rim: 0.138 / 0.145 * nose.rim }), drawHumanNose(nose));
});

test("the nasal wall return flattens into a shallow cheek without steepening the middle of the ridge", (): void => {
  // Compare a passing control (man on a flatter cheek) and an excessive-lean control (narrower bridge).
  const measureWall = (width: number, cheekDrop: number): { readonly base: number; readonly midHalf: number; readonly midQuarter: number; readonly foot: number } => {
    const { rise, run, root } = NOSES.man;
    const nose = layHumanNose(
      { sellion: [0, root, 2.5], subnasale: [0, 0, 0], pronasale: [0, rise, run] },
      "male",
      { width, height: root, protrusion: AutoMovieGeometryMath.hypot(rise, run) },
      (left) => -cheekDrop * left * left,
    );
    const { nose: ridgeSketch } = drawHumanNose(nose);
    const read = AutoMovieGeometryLoftAssembly.prepareDistance(ridgeSketch);
    const up: number = root * 0.9 + rise * 0.1;
    let base: number = 0;
    while (base < nose.half && read([base, up, -cheekDrop * base * base]) < 0) base += 0.05;
    assert.ok(base > 5, `expected positive bridge base, got ${base}`);
    const surfaceZ = (x: number): number => {
      const behind: number = -cheekDrop * x * x - 5;
      const before: number = run + 5;
      assert.ok(read([x, up, behind]) < 0 && read([x, up, before]) > 0, `No ridge crossing at x=${x}`);
      return AutoMovieGeometryMath.bracketedRoot((z) => read([x, up, z]), behind, before, 0.005);
    };
    const leanAt = (x: number, step: number): number =>
      AutoMovieGeometryMath.atan2(surfaceZ(x - step) - surfaceZ(x + step), 2 * step) * 180 / Math.PI;
    return {
      base,
      midHalf: leanAt(0.5 * base, 0.5),
      midQuarter: leanAt(0.5 * base, 0.25),
      foot: leanAt(0.9 * base, 0.5),
    };
  };
  // Steep wall on a gentle cheek activates the wall return without pushing mid-wall lean past 55 deg.
  const passing = measureWall(36.1, 0.09);
  assert.ok(passing.midHalf > 35 && passing.midHalf < 55 && passing.midQuarter < 55, JSON.stringify(passing));
  assert.ok(Math.abs(passing.midHalf - passing.midQuarter) < 0.5, JSON.stringify(passing));
  // Known excessive-lean control: a narrow, high-bridged nose must exceed 55 deg.
  const steep = measureWall(18, 0.16);
  assert.ok(steep.midHalf > 55 && steep.midQuarter > 55, JSON.stringify(steep));
});
