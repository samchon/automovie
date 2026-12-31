import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieHumanTongueRest } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_FACES } from "../../test/skin-rig/HUMAN_TEST_FACES";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanTongueSections } from "./humanTongueSections";
import { readHumanTongueSection } from "./readHumanTongueSection";
import { sketchHumanTongue } from "./sketchHumanTongue";

/** The same tongue of another size. */
function resize(tongue: IAutoMovieHumanTongueRest, size: number): IAutoMovieHumanTongueRest {
  return {
    back: size * tongue.back, tip: size * tongue.tip, floor: size * tongue.floor,
    tipTop: size * tongue.tipTop, dorsum: size * tongue.dorsum, molars: size * tongue.molars,
    margin: tongue.margin.map(([x, half]): [number, number] => [size * x, size * half]),
  };
}

test.each([16, 32])("Read only tongue half width once per distinct floor share across %i spans", (n) => {
  let widths = 0;
  const rows: IHumanTongueSection[] = Array.from({ length: n + 1 }, (_, i) => ({
    share: i / n,
    get centre(): number { throw new Error("centre unused"); },
    get up(): number { throw new Error("up unused"); },
    get down(): number { throw new Error("down unused"); },
    get half() {
      ++widths;
      return i === n ? 0 : i;
    },
  }));
  for (const x of [0, n, 0.5, n - 0.5, n / 2, n - 1, n / 2, 0, n]) {
    widths = 0;
    const expected = x === n ? 0 : x === 0.5 ? Math.sqrt(0.75)
      : x === n - 0.5 ? (n - 1) * Math.sqrt(0.75) : x;
    assert.equal(readHumanTongueSection(rows, x / n, "half"), expected);
    assert.equal(widths, x === 0 || x === n ? 1 : 2);
  }
});

test("reads the enclosing interval on uneven tongue sections including both round ends", () => {
  const knots = [0, 1, 2, 3, 7, 11, 15, 16];
  const rows: IHumanTongueSection[] = knots.map((k, i) => {
    const half = k === 0 || k === 16 ? 0 : i;
    return { share: k / 16, centre: 3 * i, half, up: 2 * half, down: 4 * half };
  });
  for (const [i, row] of rows.entries()) {
    assert.deepEqual(readHumanTongueSection(rows, row.share), row);
    if (!i) continue;
    const share = (row.share + rows[i - 1]!.share) / 2;
    const half = i === 1 ? Math.sqrt(0.75) : i === rows.length - 1 ? 6 * Math.sqrt(0.75) : i - 0.5;
    assert.deepEqual(readHumanTongueSection(rows, share), {
      share, centre: 3 * (i - 0.5), half, up: 2 * half, down: 4 * half,
    });
  }
  assert.deepEqual(readHumanTongueSection(rows, -1), { ...rows[0], share: -1 });
  assert.deepEqual(readHumanTongueSection(rows, 2), { ...rows.at(-1), share: 2 });
});

test.each([16, 32])("locates a tongue point among %i uniform spans using its two bounding knots", (n) => {
  const rows: IHumanTongueSection[] = Array.from({ length: n + 1 }, (_, i) => ({
    share: i / n, centre: 2 * i, up: 3 * i, down: 2 * i, half: i === n ? 0 : i,
  }));
  let visits = 0;
  const sections = new Proxy(rows, {
    get(target, property, receiver) {
      if (typeof property === "string" && /^\d+$/u.test(property)) ++visits;
      return Reflect.get(target, property, receiver);
    },
  });
  const reads: number[] = [];
  for (const x of [n - 1.5, n - 1, 0.5, n - 0.5, 1, n - 1.5]) {
    visits = 0;
    const share = x / n;
    const got = readHumanTongueSection(sections, share);
    const nearEnd = x < 1 || x > n - 1;
    const base = x < 1 ? 1 : n - 1;
    const scale = nearEnd ? Math.sqrt(0.75) * base : x;
    assert.deepEqual(got, {
      share, centre: 2 * x, up: nearEnd ? Math.sqrt(0.75) * (3 * base) : 3 * x,
      down: 2 * scale, half: scale,
    });
    reads.push(visits);
  }
  assert.ok(reads.every((count) => count <= 2 + Math.ceil(Math.log2(n))), JSON.stringify(reads));
  assert.ok(reads.every((count) => count <= 4), JSON.stringify(reads));
});

test.each([0.8, 1, 1.2])("a raised blade of size %s keeps its underside below the widest point", (size: number): void => {
  const tongue: IAutoMovieHumanTongueRest = resize({
    back: 0,
    tip: 50,
    floor: 0,
    tipTop: 16,
    dorsum: 20,
    molars: 32.5,
    margin: [[4, 17], [47, 8]],
  }, size);
  for (const molars of [tongue.molars, 20 * size])
    for (const tipTop of [tongue.tipTop, 10 * size, 4 * size, tongue.floor]) {
      const sections: IHumanTongueSection[] = humanTongueSections({ ...tongue, molars, tipTop });
      for (const section of sections.slice(1, -1)) {
        const { centre, down, up, share }: IHumanTongueSection = section;
        assert.ok(up > 0 && down > 0 && centre - down >= tongue.floor,
          `section ${share}, molar ${molars}, tip ${tipTop}: up ${up}, down ${down} mm`);
      }
    }
});

test.each([0.8, 1, 1.2])("keeps a non-increasing anterior width scale when a mid-blade lingual bound clamps a tongue of size %s", (size: number): void => {
  // Narrow the lingual bound sharply at the premolars while leaving the
  // region ahead of them wider; clamping must not leave
  // an anterior section wider in law-ratio than the clamped section behind it.
  const tongue: IAutoMovieHumanTongueRest = resize({
    back: 0,
    tip: 50,
    floor: 0,
    tipTop: 10,
    dorsum: 20,
    molars: 25,
    margin: [
      [5, 22],
      [25, 19],
      [33, 12.5],
      [40, 14.5],
      [48, 12],
    ],
  }, size);
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const byShare: Map<number, IHumanTongueSection> = new Map(
    sections.map((s): [number, IHumanTongueSection] => [s.share, s]),
  );
  let prevRatio: number = Infinity;
  for (let i: number = 0; i < HUMAN_MOUTH_PRIOR_TONGUE.shares.length; ++i) {
    const share: number = HUMAN_MOUTH_PRIOR_TONGUE.shares[i]!;
    const lawWidth: number = HUMAN_MOUTH_PRIOR_TONGUE.width[i]!;
    const section: IHumanTongueSection = byShare.get(share)!;
    const ratio: number = section.half / lawWidth;
    assert.ok(
      ratio <= prevRatio + 1e-9,
      `share ${share} law-ratio ${ratio.toFixed(4)} exceeded posterior ratio ${prevRatio.toFixed(4)}`,
    );
    prevRatio = ratio;
  }
});

describe.each(Object.entries(HUMAN_TEST_FACES))("the tongue of a %s face", (_name, face): void => {
  const tongue: IAutoMovieHumanTongueRest = face.mouth.tongue;

  test("the median sulcus lies between two equal rises without changing the section's span", (): void => {
    const sections = humanTongueSections(tongue).slice(1, -1);
    const accuracy = humanMouthAccuracy(HUMAN_SKIN_ACCURACY);
    const { rows } = sketchHumanTongue(tongue, accuracy);
    assert.equal(rows.length, sections.length);
    for (const [i, section] of sections.entries()) {
      const row = rows[i]!;
      const top: number = section.centre + section.up;
      const peaks = row.filter(([, y]) => Math.abs(y - top) <= accuracy);
      const middle = row.find(([, y, z]) => Math.abs(z) <= accuracy && y > section.centre);
      assert.ok(middle && middle[1] < top - accuracy, JSON.stringify({ section, middle, peaks }));
      assert.equal(peaks.length, 2);
      assert.ok(peaks[0]![2] > 0 && Math.abs(peaks[0]![2] + peaks[1]![2]) <= accuracy);
      assert.ok(Math.abs(Math.max(...row.map(([, , z]) => Math.abs(z))) - section.half) <= accuracy);
      assert.ok(Math.abs(Math.min(...row.map(([, y]) => y)) - (section.centre - section.down)) <= accuracy);
    }
  });

  test("the free blade leaves the floor without a vertical step", (): void => {
    const { shares, bottom: bottoms, tip } = HUMAN_MOUTH_PRIOR_TONGUE;
    const held: Set<number> = new Set(shares);
    const height: number = tongue.dorsum - tongue.floor;
    // The steepest rise of the law's own underside from one section to the next.
    const steepest: number = Math.max(...bottoms.slice(1).map((bottom: number, i: number): number =>
      (bottom - bottoms[i]!) / (shares[i + 1]! - shares[i]!)));
    // The tip under its place in the law, on it and over it.
    for (const share of [tip / 2, tip, 1.5 * tip]) {
      const lift: number = share * height;
      const fitted: IAutoMovieHumanTongueRest = { ...tongue, tipTop: tongue.floor + lift };
      const sections: IHumanTongueSection[] = humanTongueSections(fitted).filter(
        (s: IHumanTongueSection): boolean => held.has(s.share),
      );
      // A lowered blade takes its underside down in proportion. A raised one adds a
      // smooth step from the molars on, whose greatest slope is 15/8 of its rise over its length.
      const limit: number = steepest * height * Math.min(1, share / tip) +
        Math.max(0, lift - tip * height) * (15 / 8) * (tongue.tip - tongue.back) / (tongue.tip - tongue.molars);
      let bottom: number = sections[0]!.centre - sections[0]!.down;
      for (let i: number = 1; i < sections.length; ++i) {
        const section: IHumanTongueSection = sections[i]!;
        const next: number = section.centre - section.down;
        const distance: number = section.share - sections[i - 1]!.share;
        const rise: number = next - bottom;
        assert.ok(rise <= limit * distance + 1e-9, `rise ${rise} mm at ${section.share} with lift ${lift} mm`);
        bottom = next;
      }
    }
  });

  test("the incisor must leave room for a free blade", (): void => {
    assert.throws(
      (): IHumanTongueSection[] => humanTongueSections({ ...tongue, tipTop: tongue.floor - 1 }),
      /floor/u,
    );
    assert.throws(
      (): IHumanTongueSection[] => humanTongueSections({ ...tongue, molars: tongue.tip }),
      /molar/u,
    );
  });

  test("bounds every held tongue section half width by its lingual support minus clearance within 1e-9 m", (): void => {
    const sections: IHumanTongueSection[] = humanTongueSections(tongue);
    const held: Set<number> = new Set(HUMAN_MOUTH_PRIOR_TONGUE.shares);
    const length: number = tongue.tip - tongue.back;
    const { margin } = tongue;
    const clearance: number = HUMAN_MOUTH_PRIOR_MUCOSA;
    for (const s of sections) {
      if (!held.has(s.share)) continue;
      const x: number = tongue.back + s.share * length;
      if (x < margin[0]![0] || x > margin.at(-1)![0]) continue;
      let k: number = 0;
      while (k + 2 < margin.length && margin[k + 1]![0] < x) ++k;
      const [x0, z0]: [number, number] = margin[k]!;
      const [x1, z1]: [number, number] = margin[k + 1]!;
      const bound: number = z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
      // Tolerance is 1e-9 m = 1e-6 mm.
      assert.ok(
        s.half <= bound - clearance + 1e-6,
        `share ${s.share} (x=${x.toFixed(2)}): half ${s.half} exceeds bound - clearance ${(bound - clearance)} mm`,
      );
    }
  });

  test("closes each end of the tongue round over its point", (): void => {
    const sections: IHumanTongueSection[] = humanTongueSections(tongue);
    for (const end of [0, 1]) {
      const held: IHumanTongueSection = sections.at(end === 0 ? 1 : -2)!;
      const span: number = Math.abs(held.share - end);
      const at = (share: number): number =>
        readHumanTongueSection(sections, end === 0 ? share * span : 1 - share * span).half;
      assert.equal(at(0), 0);
      // A circle's chord grows with the square root of the depth from its pole.
      assert.ok(Math.abs(at(0.0004) / at(0.0001) - 2) < 1e-3);
      assert.ok(Math.abs(at(1) - held.half) < 1e-9 * held.half);
    }
  });
});


test("a margin cannot leave a section with zero or negative half width", (): void => {
  const rest = { back: 0, tip: 50, floor: 0, tipTop: 16, dorsum: 20, molars: 32.5 };
  for (const half of [1, 2])
    assert.throws(() => humanTongueSections({
      ...rest, margin: [[0, 17], [25, half], [50, 8]],
    }), /mucosa/);
  const rows = humanTongueSections({ ...rest, margin: [[0, 17], [25, 3], [50, 8]] });
  assert.equal(rows[0]!.half, 0);
  assert.equal(rows.at(-1)!.half, 0);
  for (const row of rows.slice(1, -1)) assert.ok(row.half > 0);
  assert.ok(Math.abs(rows.find(({ share }) => share === 0.5)!.half - 1) < 1e-9);
});

test("tongue sections need space above the floor and between the two margins", (): void => {
  const tongue: IAutoMovieHumanTongueRest = {
    back: 0, tip: 50, floor: 0, tipTop: 16, dorsum: 20, molars: 32.5, margin: [[4, 17], [47, 8]],
  };
  for (const change of [{ tip: 0 }, { dorsum: 0 }])
    assert.throws(() => humanTongueSections({ ...tongue, ...change }), /positive length and height/u);
  for (const margin of [[[4, 17]], [[4, 17], [47, 0]], [[4, 17], [4, 8]]] as [number, number][][])
    assert.throws(() => humanTongueSections({ ...tongue, margin }), /positive half widths by increasing place/u);
  for (const change of [{ tipTop: -1 }, { molars: 50 }])
    assert.throws(() => humanTongueSections({ ...tongue, ...change }), /ahead of the molars and on or above the floor/u);
  assert.equal(humanTongueSections({ ...tongue, tipTop: 0 }).at(-1)!.centre, 0);
});
