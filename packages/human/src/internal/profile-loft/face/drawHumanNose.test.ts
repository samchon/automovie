import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import type { IHumanNose } from "./IHumanNose";
import { drawHumanNose } from "./drawHumanNose";
import { layHumanNose } from "./layHumanNose";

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
    { width, height: root, protrusion: M.hypot(rise, run) }, (left) => -0.045 * left * left,
  );
}

/** The parts of the nose as the whole skin joins them. */
const PARTS: IHumanSkinNode = {
  type: "union", radius: { share: 0.3, of: ["nose"] },
  children: [
    { type: "union", radius: { share: 0.2, of: ["nose"] }, children: ["nose", "columella"] },
    { type: "pair", radius: 0, child: "noseWing" },
  ],
};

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
      return Math.max(...line.slice(i + 1, i + 2 + k).map((left, at) => from + lean * (at + 1) - left)) / M.hypot(1, lean / (0.05 * nose.long));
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
  const [middle, pole] = flat(parts.nose.end!);
  // The two sections between the nostrils. The seventh point of an oval is its lowest.
  for (const row of parts.columella.rows.slice(3, 5)) {
    const [ahead, out] = flat(row[6]!);
    // The line through the subnasale and this point passes the middle of the ball at its radius.
    const away: number = Math.abs(ahead * (pole - radius) - out * middle) / M.hypot(ahead, out);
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
    const leans: number[] = line.slice(1).map((out, i) => M.atan2(out - line[i]!, step) * 180 / Math.PI);
    const turns: number[] = leans.slice(1).map((lean, i) => lean - leans[i]!);
    return turns.every((turn) => Math.abs(turn) < 14 * step) ? []
      : [`${share} of half the width aside: ${line.map((out) => out.toFixed(2)).join(" ")}; turns ${turns.map((turn) => turn.toFixed(0)).join(" ")}`];
  });
  assert.deepEqual(found, []);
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
      { width, height: root, protrusion: M.hypot(rise, run) },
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
      return M.bracketedRoot((z) => read([x, up, z]), behind, before, 0.005);
    };
    const leanAt = (x: number, step: number): number =>
      M.atan2(surfaceZ(x - step) - surfaceZ(x + step), 2 * step) * 180 / Math.PI;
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
