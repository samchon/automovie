import assert from "node:assert/strict";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHeadIdentity, IAutoMovieHumanMouth } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanMouthAccuracy } from "../../head/mouth/humanMouthAccuracy";
import { humanMouthCreate } from "../../head/mouth/humanMouthCreate";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_LIP_STATIONS } from "./HUMAN_LIP_STATIONS";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { drawHumanLipSlit } from "./drawHumanLipSlit";
import { drawHumanLips } from "./drawHumanLips";
import { sealHumanLips } from "./sealHumanLips";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

const WIDTH: number = 50;
const HEAD: Pick<IHumanHead, "front" | "stomion" | "landmarks"> = {
  front: () => 140, stomion: 1500,
  landmarks: {
    labraleSuperius: [0, 1508, 140], stomion: [0, 1500, 140], labraleInferius: [0, 1490, 140],
  } as unknown as IHumanHead["landmarks"],
};

function close(mouth: Partial<IAutoMovieHumanMouth> = {}): IHumanMouth {
  return closeHumanLips(HEAD, {
    face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10, ...mouth } },
  } as IAutoMovieHumanHeadIdentity);
}

/** Height of the line between the lips under stomion. */
function below(mouth: IHumanMouth, side: number): number {
  return 1500 - mouth.contact(side)[0];
}

/** Heights of the upper border over its middle from there to halfway out. */
function bow(mouth: IHumanMouth): number[] {
  const middle = mouth.border(0, "upper")[0];
  return Array.from({ length: 51 }, (_, i) => mouth.border(i / 100, "upper")[0] - middle);
}

describe("closeHumanLips", () => {
  test.each([
    { width: 46.25, commissureDrop: -0.6, tubercleHeight: 0.85 },
    { width: 57.75, commissureDrop: 1.2, tubercleHeight: 0.45 },
  ])("the skin and the slit follow the same contact between sections at $width mm", (input) => {
    const mouth = close(input);
    const skin = drawHumanLips({ front: HEAD.front, steep: () => 1 }, mouth);
    const slit = drawHumanLipSlit(mouth);
    const offset = (skin.rows.length - slit.rows.length) / 2;
    const row = skin.rows[offset]!;
    // Measure the contact's chart coordinate by the mean chords of
    // the drawn outlines, independently of the spline evaluator.
    const chords = row.map((_, j) => skin.rows.reduce((total, section) => {
      const a = section[j]!;
      const b = section[(j + 1) % row.length]!;
      return total + Math.hypot(b[1] - a[1], b[2] - a[2]);
    }, 0));
    const length = chords.reduce((a, b) => a + b, 0);
    const turns = [11, 12, 13].map((j) => chords.slice(0, j).reduce((a, b) => a + b, 0) / length);
    const red: number[] = [];
    const cut: number[] = [];
    for (const [i, section] of slit.rows.entries()) {
      const [x, y, front] = section[0]!;
      const side = Math.abs(x) / mouth.half;
      const contact = skin.rows[offset + i]![12]!;
      assert.equal(contact[0], x);
      assert.equal(contact[1], y);
      assert.ok(contact[2] < front);
      assert.ok(Math.abs(y - mouth.middle(side)) < 1e-9);
      const parts = i === slit.rows.length - 1 ? 1 : 8;
      for (let k = 0; k < parts; ++k) {
        const station = i + k / 8;
        cut.push(station, 0);
        for (const turn of turns) red.push(offset + station, turn);
      }
    }
    const drawn = AutoMovieGeometryLoftAssembly.sample(skin, Float64Array.from(red));
    const cutter = AutoMovieGeometryLoftAssembly.sample(slit, Float64Array.from(cut));
    // These two lofts need not use the same rate along their own
    // chords. Compare them at physical abscissas on the contact.
    let worst = 0;
    for (let i = 0; i < cut.length / 2; ++i) {
      const j = 9 * i + 3;
      const x = drawn[j]!;
      const cutX = cutter[3 * i]!;
      worst = Math.max(worst,
        Math.abs(drawn[j + 1]! - mouth.middle(Math.abs(x) / mouth.half)),
        Math.abs(cutter[3 * i + 1]! - mouth.middle(Math.abs(cutX) / mouth.half)));
      assert.ok(drawn[j - 2]! > drawn[j + 1]! && drawn[j + 1]! > drawn[j + 4]!);
      if (!i) continue;
      assert.ok(x > drawn[j - 9]! && cutX > cutter[3 * i - 3]!);
      // Both diagonals of the projected strip must point forward.
      const forward = (a: number, b: number, c: number) =>
        (drawn[b]! - drawn[a]!) * (drawn[c + 1]! - drawn[a + 1]!) -
        (drawn[c]! - drawn[a]!) * (drawn[b + 1]! - drawn[a + 1]!);
      for (const b of [j, j + 3]) {
        const a = b - 9;
        assert.ok(forward(a, b, a - 3) > 0 && forward(b, b - 3, a - 3) > 0);
        assert.ok(forward(a, b, b - 3) > 0 && forward(a, b - 3, a - 3) > 0);
      }
    }
    assert.ok(worst < HUMAN_SKIN_ACCURACY * 1000, `contact deviation ${worst} mm`);
  });

  test("the omitted corner drop and tubercle each reach the contact, lip surface and slit independently", () => {
    const draw = (input: Partial<IAutoMovieHumanMouth>) => {
      const mouth = close(input);
      return {
        drop: below(mouth, 1),
        inside: below(mouth, 0.4),
        red: drawHumanLips({ front: HEAD.front, steep: () => 1 }, mouth),
        slit: drawHumanLipSlit(mouth),
      };
    };
    const original = draw({});
    assert.ok(Math.abs(original.drop - 0.008 * WIDTH) < 1e-12);
    assert.deepEqual(original, draw({ commissureDrop: 0.008 * WIDTH, tubercleHeight: 0.014 * WIDTH }));
    for (const commissureDrop of [0.018 * WIDTH, 0]) {
      const changed = draw({ commissureDrop });
      assert.ok(Math.abs(changed.drop - commissureDrop) < 1e-12);
      assert.notEqual(changed.inside, original.inside);
      assert.notDeepEqual(changed.red, original.red);
      assert.notDeepEqual(changed.slit, original.slit);
    }
    for (const tubercleHeight of [0.012 * WIDTH, 0]) {
      const changed = draw({ tubercleHeight });
      assert.equal(changed.drop, original.drop);
      assert.notEqual(changed.inside, original.inside);
      assert.notDeepEqual(changed.red, original.red);
      assert.notDeepEqual(changed.slit, original.slit);
    }
    assert.deepEqual(draw({}), original);
  });

  test.each([2, 4])("Prepare lip rims on demand and skip depth reads on stationary sealed points — leaves the upper rim unsampled for %i registrations and lower queries", (count) => {
    let heights = 0;
    const upper = new Proxy(HEAD.landmarks.labraleSuperius, {
      get(target, key, receiver) {
        if (key === "1") ++heights;
        return Reflect.get(target, key, receiver);
      },
    });
    const registrations: number[] = [];
    for (let i = 0; i < count; ++i) {
      const width = WIDTH + i % 2;
      const reference = close({ width });
      const start = heights;
      const mouth = closeHumanLips({
        ...HEAD, landmarks: { ...HEAD.landmarks, labraleSuperius: upper },
      }, {
        face: { mouth: { width, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
      } as IAutoMovieHumanHeadIdentity);
      assert.equal(mouth.middle(0.32), reference.middle(0.32));
      assert.equal(mouth.beside(8, 1487), reference.beside(8, 1487));
      registrations.push(heights - start);
      const distance = mouth.beside(7, 1513);
      const after = heights;
      assert.equal(distance, reference.beside(7, 1513));
      assert.equal(mouth.beside(7, 1513), distance);
      assert.equal(heights, after);
    }
    assert.deepEqual(registrations, new Array<number>(count).fill(1));
  });

  test("a lower lip continues the slope above the chin and rounds into the seal over its full height", () => {
    // With both ends at the same depth, the unique cubic in height is the
    // sum of the two endpoint slopes times their Hermite basis functions.
    // A supporting plane steeper than 0.42 exposed the flattened lower lip.
    const slope = 0.7;
    const front = (_x: number, y: number): number => 140 + slope * Math.min(0, y - 1490);
    const { rows } = drawHumanLips({ front, steep: () => Math.hypot(1, slope) }, close());
    const centre = rows.find((row) => row[0]![0] === 0)!;
    const atSeal = 1 / Math.tan(50 * Math.PI / 180);
    for (const [, y, z] of centre.slice(13, 19)) {
      const t = (y - 1490) / 10;
      const ahead = 10 * t * (1 - t) * (slope * (1 - t) + atSeal * t);
      assert.ok(Math.abs(z - 140 - ahead) < 1e-9, `lower roll at ${y} mm projects ${z - 140} mm`);
    }
  });

  test("both reds leave the contact on the prescribed tangent", () => {
    const lips = close();
    const { rows } = drawHumanLips({ front: HEAD.front, steep: () => 1 }, lips);
    const centre = rows.find((row) => row[0]![0] === 0)!;
    // For a cubic, each chord from the contact divided by its parameter
    // interval is quadratic. Extrapolate the three nearest chords to zero
    // to recover the tangent without reading the Bezier controls.
    const steps = [0.05, 0.14, 0.3];
    for (const direction of [-1, 1]) {
      const tangent = (axis: 1 | 2): number => steps.reduce((sum, step, i) => {
        const chord = centre[12 + direction * (i + 1)]![axis] - centre[12]![axis];
        const weight = steps.reduce((factor, other) =>
          other === step ? factor : factor * other / (other - step), 1);
        return sum + weight * chord / step;
      }, 0);
      const angle = AutoMovieGeometryMath.atan2(-direction * tangent(1), tangent(2)) * 180 / Math.PI;
      // Subtracting metre-scale positions before extrapolating amplifies
      // binary64 roundoff by the reciprocal of the shortest step.
      assert.ok(Math.abs(angle - 50) < 1e-8, `The lip rises ${angle} degrees.`);
    }
  });

  test.each([42, 55, 61])("the skin outside both borders follows the supporting plane on a %i mm mouth", (width) => {
    for (const slope of [-0.25, 0, 0.25]) {
      const front = (_x: number, y: number): number =>
        140 + slope * Math.max(0, y - 1508, 1490 - y);
      const support = { ...HEAD, front };
      const mouth = closeHumanLips(support, {
        face: { mouth: { width, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
      } as IAutoMovieHumanHeadIdentity);
      const { rows } = drawHumanLips({ front, steep: () => Math.sqrt(1 + slope * slope) }, mouth);
      const middle = rows.find((row) => row[0]![0] === 0)!;
      for (const [border, sign] of [[1508, 1], [1490, -1]] as const) {
        const i = middle.findIndex(([, y]) => y === border);
        assert.ok(i >= 0);
        // Two consecutive steps towards the face have its slope. On
        // the other side the red has its own fullness and turns forward.
        assert.equal(middle[i]![2], 140);
        assert.ok(middle[i + sign]![2] > 140);
        for (const step of [1, 2]) {
          const [, y, z] = middle[i - step * sign]!;
          const outward = (y - border) * sign;
          assert.ok(outward > 0 && outward < mouth.lap);
          assert.equal(z, 140 + slope * outward);
        }
      }
      // The outer skin already carries the cheek in the common strip,
      // even though the commissure itself still has a dimple.
      const [corner, ahead] = mouth.contact(1);
      assert.ok(ahead < front(mouth.half, corner));
      const shared = rows.map((row) => row[12]!).filter(([x, y]) =>
        y === corner && Math.abs(x) > mouth.half + mouth.under && Math.abs(x) < mouth.half + mouth.lap);
      assert.equal(shared.length, 2);
      for (const [x, y, z] of shared) assert.equal(z, front(x, y));
    }
  });

  test.each([10, 16])("the slit enters the lining on both sides beneath a %i mm lip and stays open behind the seal", (upperLipThickness) => {
    const lips = close();
    // A short section of the dental arch spans both central incisors.
    // Use the actual mouth construction and its independent lining loft.
    const { mouth } = humanMouthCreate({
      stomion: 1500, width: 25, upper: 8, lower: 10, subnasale: 1520,
      menton: [125, 1445], cervical: [95, 1445], sex: 0, accuracy: 0.00025,
      gonion: 40, jaw: [50, 1520], contact: lips.middle, front: HEAD.front,
      dentition: { upperLipThickness },
    });
    const inside = AutoMovieGeometryLoftAssembly.prepareDistance(sketchHumanOralLining(mouth, 0.00025));
    const slit = drawHumanLipSlit(lips, upperLipThickness);
    for (const x of [-2.5, 0, 2.5]) {
      const row = slit.rows.find((points) => points[0]![0] === x)!;
      assert.ok(inside(row[0]!) > 0);
      assert.ok(inside(row[row.length / 2]!) < 0, `No connection at ${x} mm`);
      const positions = Float64Array.from(row.flatMap(([left, up, ahead]) => [ahead / 1000, up / 1000, -left / 1000]));
      const separation = (i: number): number =>
        1000 * (positions[3 * i + 1]! - positions[3 * (row.length - i) + 1]!);
      const back = separation(5);
      assert.ok(back > separation(2));
      sealHumanLips(lips, positions);
      assert.ok(separation(2) > 0 && separation(2) < 0.01);
      assert.equal(separation(5), back);
    }
  });

  test.each([137, 140, 143])("the loft and both vermilion chords share stomion at depth %i", (ahead) => {
    const upperVermilionHeight = ahead === 140 ? 8 : Math.sqrt(73);
    const lowerVermilionHeight = ahead === 140 ? 10 : Math.sqrt(109);
    const mouth = closeHumanLips({
      ...HEAD, landmarks: { ...HEAD.landmarks, stomion: [0, HEAD.stomion, ahead] },
    }, { face: { mouth: { width: WIDTH, upperVermilionHeight, lowerVermilionHeight } } } as IAutoMovieHumanHeadIdentity);
    const [up, z] = mouth.contact(0);
    assert.deepEqual([up, z], [HEAD.stomion, ahead]);
    for (const [name, height] of [["upper", upperVermilionHeight], ["lower", lowerVermilionHeight]] as const) {
      const [y, front] = mouth.border(0, name);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(y - up, front - z) - height) < 1e-9);
    }
    const { rows } = drawHumanLips({ front: HEAD.front, steep: () => 1 }, mouth);
    const centre = rows.find((row) => row[0]![0] === 0)!;
    assert.equal(centre.filter(([, y, front]) => y === up && front === z).length, 1);
    const shifted = drawHumanLips({ front: () => 141, steep: () => 1 }, mouth);
    const moved = shifted.rows.find((row) => row[0]![0] === 0)!;
    for (const site of [HEAD.landmarks.labraleSuperius, HEAD.landmarks.labraleInferius])
      for (const ring of [centre, moved])
        assert.ok(ring.some(([, y, front]) => y === site[1] && front === site[2]));
    assert.notDeepEqual(moved[0], centre[0]);
    for (const section of drawHumanLipSlit(mouth).rows) {
      const [x, y, front] = section[0]!;
      const lip = rows.find((row) => row[0]![0] === x)!;
      assert.ok(lip.some(([, level, depth]) => level === y && depth < front));
      const roof = section.slice(0, section.length / 2 + 1);
      assert.ok(roof.every(([, , at], i) => !i || at < roof[i - 1]![2]));
    }
  });

  test.each([8, 16])("registration reads %i intervals of the actual contact with no face depth queries", (intervals) => {
    let reads: number = 0;
    const mouth = closeHumanLips({
      ...HEAD, stomion: 100,
      landmarks: { ...HEAD.landmarks, stomion: [0, 100, 140], labraleSuperius: [0, 108, 140], labraleInferius: [0, 90, 140] },
      front: () => { ++reads; return 140; },
    }, { face: { mouth: { width: WIDTH, commissureDrop: 4, tubercleHeight: 0 } } } as IAutoMovieHumanHeadIdentity);
    const heights: number[] = Array.from({ length: intervals + 1 }, (_, i) => mouth.middle(i / intervals));
    assert.equal(reads, 0);
    for (const [i, y] of heights.entries()) {
      const side: number = i / intervals;
      assert.equal(y, 100 - 4 * side * side);
      assert.equal(mouth.contact(side)[0], y);
    }
    assert.ok(reads > 0);
  });

  test("a deeper incisor extends the parted slit without changing the seal", () => {
    const mouth = close();
    const shallow = drawHumanLipSlit(mouth, 10);
    const deep = drawHumanLipSlit(mouth, 16);
    const centre = (sketch: typeof deep) => sketch.rows.find((row) => row[0]![0] === 0)!;
    const row = centre(deep);
    assert.deepEqual(row.slice(0, 5), centre(shallow).slice(0, 5));
    assert.deepEqual(row.slice(-4), centre(shallow).slice(-4));
    assert.equal(row[row.length / 2]![2], mouth.border(0, "upper")[1] - 16);
    assert.deepEqual(deep.start, shallow.start);
    assert.deepEqual(deep.end, shallow.end);
  });

  test("drops the corners by the way the person states, whatever the tubercle", () => {
    for (const commissureDrop of [-4, 0, 6]) for (const tubercleHeight of [0, 0.6, 3])
      assert.ok(Math.abs(below(close({ commissureDrop, tubercleHeight }), 1) - commissureDrop) < 1e-6, `${commissureDrop}`);
  });

  test("hangs the middle of the upper lip by the way the person states", () => {
    const [flat, full] = [close({ tubercleHeight: 0 }), close({ tubercleHeight: 2 })];
    assert.equal(below(flat, 0), 0);
    assert.equal(below(full, 0), 0);
    // Beside the tubercle the line stands higher by its height, less the way that the fall to the corners takes back.
    assert.ok(Math.abs(below(flat, 0.5) - below(full, 0.5) - 2 * (1 - 0.25)) < 0.03);
  });

  test("the lower border yields less than the contact to a raised tubercle and keeps both anchors", () => {
    const accuracy = humanMouthAccuracy(HUMAN_SKIN_ACCURACY);
    for (const commissureDrop of [-2, 0, 2]) {
      const flat = close({ commissureDrop, tubercleHeight: 0 });
      const raised = close({ commissureDrop, tubercleHeight: 2 });
      for (const side of [0, 1]) {
        const up = side ? HEAD.stomion - commissureDrop : HEAD.landmarks.labraleInferius[1];
        assert.ok(Math.abs(raised.border(side, "lower")[0] - up) <= accuracy);
      }
      for (const side of [0.1, 0.2, 0.3, 0.5]) {
        const contact = raised.middle(side) - flat.middle(side);
        const border = raised.border(side, "lower")[0] - flat.border(side, "lower")[0];
        assert.ok(border > accuracy && contact - border > accuracy,
          JSON.stringify({ side, commissureDrop, contact, border }));
      }
    }
  });

  test("raises the peaks of the bow over its middle by the height the person states", () => {
    for (const cupidsBowHeight of [0, 1, 3]) {
      const heights: number[] = bow(close({ cupidsBowHeight }));
      assert.ok(Math.abs(heights[20]! - cupidsBowHeight) < 1e-9, `${cupidsBowHeight}`);
      assert.ok(Math.max(...heights) - cupidsBowHeight < 0.15, `${cupidsBowHeight}: ${Math.max(...heights)}`);
    }
    assert.ok(Math.max(...bow(close())) > 0);
  });

  test("the bow stays level at the midline and at both measured peaks as the tubercle grows", () => {
    for (const width of [42, 50, 61]) for (const cupidsBowHeight of [0, 1, 3]) {
      const mouth = close({ width, cupidsBowHeight, commissureDrop: 0.9, tubercleHeight: 3 });
      const height = (side: number): number => mouth.border(side, "upper")[0];
      const peak = 1508 + cupidsBowHeight;
      assert.equal(height(0.2), peak);
      for (let i = 0; i <= 100; ++i) {
        const side = i / 100;
        assert.ok(height(side) <= peak && height(side) >= mouth.middle(side));
      }
      // A horizontal tangent leaves only a quadratic height difference.
      for (const at of [0, 0.2]) {
        const step = 1e-5;
        const fall = (h: number) => Math.abs(height(at + h) - height(at));
        assert.ok(fall(step) <= 0.26 * fall(2 * step));
      }
      const { rows } = drawHumanLips({ front: HEAD.front, steep: () => 1 }, mouth);
      for (const sign of [-1, 1])
        assert.ok(rows.some((row) => Math.abs(row[0]![0] - sign * width / 10) < 1e-9 &&
          row.some(([, y]) => y === peak)));
    }
  });

  test("lays the skin round the red and the line of a person who states neither fall nor tubercle by the width of the mouth", () => {
    const [own, large]: [IHumanMouth, IHumanMouth] = [close(), close({ width: 1.2 * WIDTH })];
    for (const [now, then] of [
      [large.breadth, own.breadth], [large.lap, own.lap], [large.slit.behind(0), own.slit.behind(0)], [below(large, 1), below(own, 1)], [below(large, 0.3), below(own, 0.3)],
    ] as const)
      assert.ok(Math.abs(now - 1.2 * then) < 1e-9);
  });

  test("leaves the lower border and the middle of the upper one to their own measures", () => {
    for (const mouth of [close(), close({ cupidsBowHeight: 3 }), close({ tubercleHeight: 2 })]) {
      assert.equal(mouth.border(0, "upper")[0], 1508);
      assert.equal(mouth.border(0, "lower")[0], 1490);
    }
  });

  test.each([8, 16])("contact and slit share the two border depths at each of %i lateral stations", (count) => {
    const identity = {
      face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
    } as IAutoMovieHumanHeadIdentity;
    let reads = 0;
    const depth = (x: number, y: number) => 140 - 0.01 * x * x + 0.02 * (y - HEAD.stomion);
    const measured = closeHumanLips({
      ...HEAD,
      front: (x, y) => {
        ++reads;
        return depth(x, y);
      },
    }, identity);
    const fresh = () => closeHumanLips({ ...HEAD, front: depth }, identity);
    const other = closeHumanLips({ ...HEAD, front: (x, y) => depth(x, y) + 3 }, identity);
    let repeated = 0;
    // Beyond the philtrum each contact reads both borders. Interleave
    // another head at the same place and query the borders again.
    for (let i = 0; i < count; ++i) {
      const side = 0.5 + 0.45 * i / count;
      const before = reads;
      assert.deepEqual(measured.contact(side), fresh().contact(side));
      const sampled = reads;
      assert.ok(sampled > before && sampled - before <= 2);
      const front = fresh().slit.front(side);
      assert.equal(other.slit.front(side), front + 3);
      assert.equal(measured.slit.front(side), front);
      for (const lip of ["upper", "lower"] as const) {
        const [up, ahead] = measured.border(side, lip);
        assert.equal(ahead, depth(side * measured.half, up));
      }
      repeated += reads - sampled;
    }
    const contacts = reads;
    // Walk the shipped cutter too. The midline has its landmarks,
    // the far tip reads both lips and the arch needs one extra anchor.
    const slit = drawHumanLipSlit(measured);
    const cutter = reads - contacts;
    const cold = fresh();
    assert.deepEqual(slit, drawHumanLipSlit({
      ...cold,
      contact: (side) => fresh().contact(side),
      slit: { ...cold.slit, front: (side) => fresh().slit.front(side) },
    }));
    assert.ok(repeated === 0 && contacts > 0 && contacts <= 2 * count && cutter > 0 && cutter <= 2 * HUMAN_LIP_STATIONS.length + 1,
      JSON.stringify({ count, contacts, repeated, cutter }));
  });

  test("caches the upper lateral arch anchor across repeated contact and lip-seal queries", () => {
    let cachedReads: number = 0;
    const curvedFront = (x: number, y: number): number =>
      140 - 0.015 * x * x + 0.02 * (y - 1500);
    const mouth = closeHumanLips({
      ...HEAD,
      front: (x: number, y: number): number => {
        ++cachedReads;
        return curvedFront(x, y);
      },
    }, {
      face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
    } as IAutoMovieHumanHeadIdentity);
    // Zero face reads on construction alone.
    assert.equal(cachedReads, 0);

    // Query N interior stations inside the philtrum arch band (side <= 0.32); the cached
    // path reads the 0.45 upper border anchor once instead of once per query.
    const count: number = 20;
    const sides: number[] = Array.from({ length: count }, (_, i) => 0.015 * (i + 1));
    const contacts = sides.map((side) => mouth.contact(side));
    assert.equal(cachedReads, count + 1);

    // Positive control: without caching the 0.45 anchor, every interior query
    // re-samples both `border(0.45, "upper")` and `border(side, "lower")`.
    let uncachedReads: number = 0;
    const baseline = closeHumanLips({
      ...HEAD,
      front: (x: number, y: number): number => {
        ++uncachedReads;
        return curvedFront(x, y);
      },
    }, {
      face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10 } },
    } as IAutoMovieHumanHeadIdentity);
    for (let i: number = 0; i < count; ++i) {
      const side: number = sides[i]!;
      const [upper0] = [baseline.border(0, "upper")[1]];
      const anchor: number = baseline.border(0.45, "upper")[1];
      const lower: number = baseline.border(side, "lower")[1];
      const share: number = side / 0.45;
      const arch: number = upper0 + (anchor - upper0) * share * share;
      assert.ok(Math.abs((arch + lower) / 2 - contacts[i]![1]) < 0.05);
    }
    assert.equal(uncachedReads, 2 * count);
    assert.ok(cachedReads < uncachedReads);

    // Re-running `sealHumanLips` over the same interior stations reuses the
    // already-cached anchor and adds only 1 lower-border read per vertex.
    const beforeSeal: number = cachedReads;
    const positions: Float64Array = Float64Array.from(
      sides.flatMap((side) => [0.14, (mouth.middle(side) + 0.4) / 1000, (side * mouth.half) / 1000]),
    );
    sealHumanLips(mouth, positions);
    assert.equal(cachedReads - beforeSeal, count);
  });
});
