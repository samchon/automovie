import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { drawHumanHead } from "../profile-loft/face/drawHumanHead";
import { layHumanFace } from "../profile-loft/face/layHumanFace";
import { HUMAN_HEAD_SITES } from "../profile-loft/limb/HUMAN_HEAD_SITES";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { layHumanTestNeck } from "../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanLipOpening } from "./prepareHumanLipOpening";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";
import { registerHumanSkinFace } from "./registerHumanSkinFace";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanLipOpening on a %s face", (_size, { mouth }): void => {
  /** The front of the lips, their line, the border's depth under it and the corners' way aside, metres. */
  const x: number = mouth.front / 1000;
  const y: number = mouth.stomion / 1000;
  const depth: number = mouth.lower / 1000;
  const corner: number = mouth.width / 1000;

  test.each([0, 0.1])("each corner keeps its own half travel under rim refinement at asymmetry %s", (offset): void => {
    const gap: number = 2 * (mouth.upper + mouth.lower) / 1000;
    const left: number = -(1 - offset) * corner;
    const right: number = (1 + offset) * corner;
    const points: number[] = [left, right, 0, 0, left + 0.00025, right - 0.00025];
    const bind = (extra: number[], travel: number = gap): Float64Array => {
      const zs: number[] = [...points, ...extra];
      const sides: Int8Array = Int8Array.from(zs, (_, i) => i === 3 ? -1 : 1);
      const positions: number[] = zs.flatMap((z) => [x, y, z]);
      const apply = prepareHumanLipOpening(
        mouth, sides, () => mouth.stomion, positions, new Uint8Array(zs.length), () => {},
      )({
        channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
        rotation: [0, 0, 0, 1], residual: [0, -travel, 0], incisorShift: [0, 0, 0],
      });
      const soft = new Float64Array(positions.length);
      zs.forEach((z, i) => apply(i, [x, y, z], [x, y, z], soft));
      return soft;
    };
    const open: Float64Array = bind([]);
    // No corner rounding at rest or while the rims still meet for speech.
    for (const travel of [0, gap / 4]) {
      const held = bind([], travel);
      for (const i of [0, 1, 4, 5]) {
        assert.ok(nclose(held[3 * i + 1]!, -travel / 2, HUMAN_SKIN_ACCURACY));
        assert.ok(nclose(held[3 * i + 2]!, 0, HUMAN_SKIN_ACCURACY));
      }
    }
    const near: number[] = [left + 0.000125, right - 0.000125];
    const refined: Float64Array = bind(near);
    assert.deepEqual(refined.slice(0, open.length), open);
    for (const i of [0, 1]) {
      assert.ok(nclose(open[3 * i + 1]!, -gap / 2, HUMAN_SKIN_ACCURACY));
      assert.ok(nclose(open[3 * i + 2]!, 0, HUMAN_SKIN_ACCURACY));
      const j: number = 3 * (4 + i);
      const inset: number = Math.abs(points[i]!) - Math.abs(points[4 + i]! + open[j + 2]!);
      const rise: number = open[j + 1]! + gap / 2;
      // The free edge turns up into the corner. It cannot fold past it.
      assert.ok(0 < inset && inset < rise, JSON.stringify({ inset, rise }));
      // At a vertical tangent the lateral inset shrinks faster than
      // the distance along the rim. A straight V halves both together.
      const half: number = Math.abs(points[i]!) - Math.abs(near[i]! + refined[open.length + 3 * i + 2]!);
      assert.ok(0 < half && half < inset / 2, JSON.stringify({ half, inset }));
    }
    assert.ok(nclose(open[7]!, 0, HUMAN_SKIN_ACCURACY) && nclose(open[10]!, -gap, HUMAN_SKIN_ACCURACY));
  });

  test.each(["translation", "flexion"] as const)("the free edge turns into the corner after transfer through the cheek in %s", (motion): void => {
    // Two sheets of skin meet along the cheek outside the corner. Along
    // their free edges the two rows coincide at rest but open separately.
    // Leave 10 mm round the corner, beyond the oral grid's 9 mm support.
    const gap = 2 * (mouth.upper + mouth.lower) / 1000;
    const pivot = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0];
    const failures: unknown[] = [];
    for (const count of [20, 40]) {
      const step = 0.01 / count;
      const points: AutoMovieVector3Tuple[] = [[x, y, -corner], [x, y, 0], [x, y, 0]];
      const sides = [1, 1, -1];
      const indices: number[] = [];
      const rims: number[][] = [];
      for (const sign of [1, -1]) {
        let previous: number[] = [];
        for (let j = 0; j <= count; ++j) {
          const row: number[] = [];
          for (let i = 0; i <= 2 * count; ++i) {
            if (sign < 0 && j === 0 && i >= count) row.push(rims[0]![i]!);
            else {
              row.push(points.length);
              points.push([x, y + j * sign * step, corner + (i - count) * step]);
              sides.push(j === 0 && i <= count ? sign : 0);
            }
            if (i > 0 && j > 0) {
              const a = previous[i - 1]!;
              const b = previous[i]!;
              const c = row[i - 1]!;
              const d = row[i]!;
              if (sign > 0) indices.push(a, c, b, b, c, d);
              else indices.push(a, b, c, b, d, c);
            }
          }
          if (j === 0) rims.push(row);
          previous = row;
        }
      }
      const positions = points.flat();
      const lining = new Uint8Array(sides.length);
      const opening = new Float64Array(positions.length);
      let limit = 1;
      if (motion === "translation") {
        const apply = prepareHumanLipOpening(
          mouth, Int8Array.from(sides), () => mouth.stomion, positions, lining, () => {}, pivot,
        )({
          channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
          rotation: [0, 0, 0, 1], residual: [0, -gap, 0], incisorShift: [0, 0, 0],
        });
        points.forEach((p, v) => apply(v, p, p, opening));
      } else {
        // The open target is driven past one at the jaw limit. Isolate
        // the corrective on fixed skin. A turn about Z cannot reverse
        // the order of points along Z, even with different jaw weights.
        const jaw = deriveHumanJawRig(mouth);
        const open = jaw.channels.find((channel) => channel.channel === "jawOpen")!;
        const [target] = prepareHumanJawTargets({
          jaw: { ...jaw, channels: [open] }, mouth, accuracy: HUMAN_SKIN_ACCURACY,
          positions, lining: [], jawWeights: new Float64Array(sides.length),
          rimSides: Int8Array.from(sides), lipContact: () => mouth.stomion,
          shape: (shift, moved) => ({
            indices: [...moved],
            positions: moved.flatMap((v) => [shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!]),
            normals: moved.flatMap(() => [0, 0, 0]),
          }),
        }).articulation;
        assert.equal(target!.name, "jaw_open_corrective");
        const peak = target!.weight!.factors[0]!.curve.points.at(-1)!;
        assert.equal(peak.source, jaw.flexionLimit);
        limit = peak.output;
        assert.ok(limit > 1);
        target!.indices!.forEach((v, i) => {
          for (let k = 0; k < 3; ++k) opening[3 * v + k] = target!.positions[3 * i + k]!;
        });
      }
      const transfer = prepareHumanOralTransfer({
        positions, indices, mouth, lining, attached: lining, pivot, jawWeights: new Float64Array(sides.length), opening,
      });
      assert.ok(transfer);
      const measure = () => {
        // One millimetre in from the shared endpoint, compare how
        // much each lip has risen or fallen with its lateral inset.
        const end = rims[0]![count]!;
        return rims.map((rim, i) => {
          const v = rim[count - count / 10]!;
          const rise = limit * (i ? -1 : 1) * (opening[3 * v + 1]! - opening[3 * end + 1]!);
          const inset = corner + limit * opening[3 * end + 2]! - (points[v]![2] + limit * opening[3 * v + 2]!);
          return { rise, inset };
        });
      };
      // Both fans are wound towards +X. The cheek and rim may stretch,
      // but every triangle must still face forward at intermediate gapes
      // and after the opening reaches its endpoint.
      const check = (stage: string) => {
        const weights = [0, 0.25, 0.5, 0.75, 1];
        if (limit > 1) weights.push((1 + limit) / 2, limit);
        for (const share of weights) {
          let turned = 0;
          let worst = 0;
          let first: number[][] | undefined;
          const moved = (v: number, k: 1 | 2) => points[v]![k] + share * opening[3 * v + k]!;
          for (let t = 0; t < indices.length; t += 3) {
            const a = indices[t]!;
            const b = indices[t + 1]!;
            const c = indices[t + 2]!;
            const dy = moved(b, 1) - moved(a, 1);
            const dz = moved(b, 2) - moved(a, 2);
            const area = dy * (moved(c, 2) - moved(a, 2)) - dz * (moved(c, 1) - moved(a, 1));
            if (area > 0) continue;
            ++turned;
            worst = Math.min(area, worst);
            first ??= [a, b, c].map((v) => [points[v]![1] - y, corner - points[v]![2]]);
          }
          if (turned) failures.push({ count, stage, share, turned, worst, first });
        }
      };
      const raw = measure();
      check("rim");
      transfer.apply(opening);
      const filtered = measure();
      check("cheek");
      if (![...raw, ...filtered].every(({ rise, inset }) => 0 < inset && inset < rise))
        failures.push({ count, raw, filtered });
    }
    assert.deepEqual(failures, []);
  });

  test.each([
    [2, 2], [1, 2], [2, 1.5], [1, 1.5],
  ] as const)("the opening of %s leaves no ridge on the chin at %s lip heights", (travel, station) => {
    // A transverse strip below the lower border rides a rigid vertical
    // translation of the mandible. Moving the lip above it should leave
    // a smooth field through the lateral station of either commissure.
    const gap = travel * (mouth.upper + mouth.lower) / 1000;
    const below = y - station * depth;
    const levels: number[] = [0, -1, 1, 0];
    for (const side of [-1, 1]) for (const n of [16, 32])
      levels.push(side * (1 - 1 / n), side, side * (1 + 1 / n));
    const positions = levels.flatMap((s, i) => [x, i < 4 ? y : below, s * corner]);
    const sides = new Int8Array(levels.length);
    sides.set([-1, 1, 1, 1]);
    const apply = prepareHumanLipOpening(
      mouth, sides, () => mouth.stomion, positions, new Uint8Array(sides.length), () => {},
    )({
      channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: [0, -gap, 0], incisorShift: [0, 0, 0],
    });
    const soft = new Float64Array(positions.length);
    const heights = levels.map((s, i) => {
      if (i < 4) return 0;
      apply(i, [x, below, s * corner], [x, below - gap, s * corner], soft);
      return soft[3 * i + 1]!;
    });
    const bend = (start: number) => Math.abs(heights[start]! - 2 * heights[start + 1]! + heights[start + 2]!);
    for (const start of [4, 10]) {
      // Halving the spacing quarters a smooth second difference but
      // only halves a corner's. Use the midpoint between those ratios.
      // Halfway through the release, verify that this is still a moving
      // part of the field, not a strip skipped by the opening.
      if (station < 2) assert.ok(heights[start + 1]! > HUMAN_SKIN_ACCURACY);
      const coarse = bend(start);
      const fine = bend(start + 3);
      assert.ok(fine <= Math.max(HUMAN_SKIN_ACCURACY, 3 * coarse / 8),
        JSON.stringify({ coarse, fine, strip: heights.slice(start, start + 6) }));
    }
  });

  test("the end of the speech opening leaves no ridge across either vermilion border", () => {
    // The free edges of a partially open mouth touch towards the
    // corners. That point of contact is not a crease in either border.
    const gap = (mouth.upper + mouth.lower) / 1000;
    const ridges = [];
    for (const sign of [-1, 1]) {
      const level = y + sign * (sign > 0 ? mouth.upper : mouth.lower) / 1000;
      const points: AutoMovieVector3Tuple[] = [[x, y, -corner], [x, y, corner], [x, y, 0]];
      for (let i = -64; i <= 64; ++i) points.push([x, level, i * corner / 64]);
      const sides = new Int8Array(points.length);
      sides.set([1, 1, -1]);
      const apply = prepareHumanLipOpening(
        mouth, sides, () => mouth.stomion, points.flat(), new Uint8Array(points.length), () => {},
      )({
        channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
        rotation: [0, 0, 0, 1], residual: [0, -gap, 0], incisorShift: [0, 0, 0],
      });
      const soft = new Float64Array(3 * points.length);
      points.forEach((p, v) => apply(v, p, p, soft));
      const heights = points.slice(3).map((_, i) => soft[3 * (i + 3) + 1]!);
      assert.ok(Math.abs(heights[64]! - heights[0]!) > HUMAN_SKIN_ACCURACY);
      // At less than half a millimetre spacing, even a 3 mm round
      // has a second difference below one skin accuracy.
      for (let i = 1; i < heights.length - 1; ++i) {
        const change = heights[i + 1]! + heights[i - 1]! - 2 * heights[i]!;
        if (Math.abs(change) > HUMAN_SKIN_ACCURACY) ridges.push({ sign, i, change });
      }
    }
    assert.deepEqual(ridges, []);
  });

  test("a rigid translation under the lip carries the chin without two raised shoulders", () => {
    // Isolate the path from flexion, incisor sink and the oral transfer.
    // A rigid strip one lip height below the vermilion border may not
    // acquire a second high point from the corner share of the free edge.
    const strip = Array.from({ length: 21 }, (_, k) => (k - 10) / 10 * corner);
    const below = y - 2 * depth;
    const positions = [x, y, -corner, x, y, corner, x, y, 0, ...strip.flatMap((z) => [x, below, z])];
    const sides = new Int8Array(positions.length / 3);
    sides.set([1, 1, -1]);
    const bind = prepareHumanLipOpening(
      mouth, sides, () => mouth.stomion, positions, new Uint8Array(sides.length), () => {},
    );
    for (const gap of [1, 2].map((k) => k * (mouth.upper + mouth.lower) / 1000)) {
      const apply = bind({
        channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
        rotation: [0, 0, 0, 1], residual: [0, -gap, 0], incisorShift: [0, 0, 0],
      });
      const soft = new Float64Array(positions.length);
      strip.forEach((z, i) => apply(i + 3, [x, below, z], [x, below - gap, z], soft));
      assert.ok(soft.every((d) => Math.abs(d) <= HUMAN_SKIN_ACCURACY), JSON.stringify({ gap, soft }));
    }
  });

  test("preparing a rim reads its lateral coordinates once for the bounds and once for the path", (): void => {
    for (const count of [40, 80]) {
      const zs: number[] = Array.from({ length: count }, (_, i) => corner * (2 * i / (count - 1) - 1));
      let reads: number = 0;
      const positions: number[] = zs.flatMap((z) => [x, y, z]);
      for (const [i, z] of zs.entries())
        Object.defineProperty(positions, 3 * i + 2, { get: () => { ++reads; return z; } });
      const included: number[] = [];
      prepareHumanLipOpening(
        mouth, Int8Array.from(zs, (_, i) => i % 2 ? -1 : 1), () => mouth.stomion, positions,
        new Uint8Array(count), (i) => { included.push(i); },
      );
      assert.deepEqual(included, zs.map((_, i) => i));
      assert.ok(reads > 0 && reads <= 2 * count, JSON.stringify({ reads, count }));
    }
  });

  test("the lower lip turns and sinks with the jaw, the upper one stays and the corners share the way", (): void => {
    // Both corners, the centres of both rims, the lower rim halfway to a corner,
    // a vertex of the lining, and the border of the lower lip.
    const points: readonly AutoMovieVector3Tuple[] = [
      [x, y, -corner], [x, y, corner], [x, y, 0], [x, y, 0],
      [x, y, 0.5 * corner], [x, y, 0], [x, y - depth, 0],
    ];
    const positions: number[] = points.flat();
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, -1, 0, 0);
    const lining: Uint8Array = Uint8Array.of(0, 0, 0, 0, 0, 1, 0);
    const [pivotX, pivotY]: readonly [number, number] = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000];
    const pivot: number[] = [pivotX, pivotY, 0];
    const included: number[] = [];
    const bind: ReturnType<typeof prepareHumanLipOpening> = prepareHumanLipOpening(
      mouth, sides, (): number => mouth.stomion, positions, lining,
      (v: number): void => { included.push(v); }, pivot,
    );
    assert.deepEqual(included, [0, 1, 2, 3, 4, 6]);
    // The opening keeps what it was given.
    positions.fill(99);
    sides.fill(0);
    lining.fill(1);
    pivot.fill(99);

    const [retreat, fall]: readonly [number, number] = [-0.008, -0.020];
    // The condyles slide forward and down.
    const slide: AutoMovieVector3Tuple = [0.018, -0.008, 0];
    const flexion: number = 20;
    const apply: ReturnType<typeof bind> = bind({
      channel: "jawOpen", flexion, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: slide, incisorShift: [retreat, fall, 0],
    });
    const soft: Float64Array = new Float64Array(3 * points.length);
    for (const v of [6, 5, 4, 2, 3]) apply(v, points[v]!, points[v]!, soft);
    const near = (v: number, expected: AutoMovieVector3Tuple): void =>
      expected.forEach((value, k): void =>
        assert.ok(nclose(soft[3 * v + k]!, value, 1e-12), `vertex ${v} on axis ${k}: ${soft[3 * v + k]} for ${value}`));

    // A point of the lower lip turns about the jaw's joint, and sinks past the mandible by a share of the incisors' way.
    const angle: number = flexion * Math.PI / 180;
    const way: number = AutoMovieGeometryMath.hypot(retreat, fall);
    const sunk = (height: number, share: readonly [number, number]): [number, number] => {
      const [rx, ry]: readonly [number, number] = [x - pivotX, height - pivotY];
      return [
        rx * (AutoMovieGeometryMath.cos(angle) - 1) + ry * AutoMovieGeometryMath.sin(angle) + slide[0] + share[0] * way,
        ry * (AutoMovieGeometryMath.cos(angle) - 1) - rx * AutoMovieGeometryMath.sin(angle) + slide[1] + share[1] * way,
      ];
    };
    // The lower edge sinks by 15% of incisor travel and recedes by 10%.
    const [dx, dy]: [number, number] = sunk(y, [-0.1, -0.15]);
    near(5, [0, 0, 0]);
    near(2, [0, 0, 0]);
    near(3, [dx, dy, 0]);
    near(6, [...sunk(y - depth, [-0.1, -0.1]), 0]);
    // At a wide gape the mid-column takes a quarter of the corner's
    // half-travel and three quarters of the centre's whole travel.
    near(4, [7 * dx / 8, 7 * dy / 8, 0]);
  });

  test("the lips stay together beside the corners, over a longer part the less the mouth opens", (): void => {
    // Both rims in columns a fortieth of the half width apart, the corners shared.
    const columns: number[] = Array.from({ length: 81 }, (_, k): number => (k - 40) / 40);
    const inner: number[] = columns.slice(1, -1);
    const positions: number[] = [...columns, ...inner].flatMap((s): number[] => [x, y, s * corner]);
    const sides: Int8Array = Int8Array.from([...columns.map(() => 1), ...inner.map(() => -1)]);
    const bind: ReturnType<typeof prepareHumanLipOpening> = prepareHumanLipOpening(
      mouth, sides, (): number => mouth.stomion, positions, new Uint8Array(sides.length), (): void => {},
    );
    /** The width and the area of the opening between the rims, over the distance of the corners. */
    const openBy = (height: number): [width: number, area: number] => {
      const apply: ReturnType<typeof bind> = bind({
        channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
        rotation: [0, 0, 0, 1], residual: [0, -2 * corner * height, 0], incisorShift: [0, 0, 0],
      });
      const soft: Float64Array = new Float64Array(positions.length);
      sides.forEach((_, v): void => {
        const at: number[] = positions.slice(3 * v, 3 * v + 3);
        apply(v, at, at, soft);
      });
      const gaps: number[] = inner.map((_, k): number =>
        (soft[3 * (k + 1) + 1]! - soft[3 * (columns.length + k) + 1]!) / (2 * corner));
      assert.ok(nclose(gaps[39]!, height, 1e-12), `${gaps[39]} in the middle for ${height}`);
      // A contour is drawn where the lips part by about half a millimetre of a mouth of 51 mm.
      return [gaps.filter((gap): boolean => gap > 0.01).length / 80, gaps.reduce((sum, gap): number => sum + gap, 0) / 80];
    };
    // Bonneau et al. 2009 (doi:10.21437/Interspeech.2009-167), table 1, ten speakers: the inner width, height and
    // area and the distance of the corners in the vowels /a/ and /i/, with the deviations of width and area.
    const widths: number[] = [[41, 14.9, 492, 51, 3.4, 118], [41.1, 10.4, 326, 53.6, 4.7, 86]].map(
      ([width, height, area, apart, spread, share]): number => {
        const [open, wide]: [number, number] = openBy(height! / apart!);
        assert.ok(Math.abs(open - width! / apart!) <= spread! / apart!, `${open} open, measured ${width! / apart!}`);
        assert.ok(Math.abs(wide - area! / apart! / apart!) <= share! / apart! / apart!, `area ${wide}, measured ${area! / apart! / apart!}`);
        return open;
      },
    );
    assert.ok(widths[1]! < widths[0]! && openBy(0.05)[0] < widths[1]!, `${widths.join(", ")} and ${openBy(0.05)[0]}`);
  });

  test("a vertex off the rims moves with the lip it belongs to, not with the side of the contact line", (): void => {
    // Two corners, both centres and a vertex of the lower lip half a millimetre over the contact line.
    const positions: number[] = [x, y, -corner, x, y, corner, x, y, 0, x, y, 0, x, y + 0.0005, 0];
    const sides: Int8Array = Int8Array.of(1, 1, 1, -1, 0);
    const motion: IHumanJawRig.IMotion = {
      channel: "jawOpen", flexion: 0, abduction: 0, twist: 0,
      rotation: [0, 0, 0, 1], residual: [0, 0, 0], incisorShift: [-0.004, -0.01, 0],
    };
    const moved = (near?: Int8Array): number => {
      const soft: Float64Array = new Float64Array(positions.length);
      const rest: number[] = positions.slice(12);
      prepareHumanLipOpening(
        mouth, sides, (): number => mouth.stomion, positions, new Uint8Array(5), (): void => {}, undefined, near,
      )(motion)(4, rest, rest, soft);
      return soft[13]!;
    };
    assert.ok(moved(Int8Array.of(1, 1, 1, -1, -1)) < -0.001);
    assert.ok(nclose(moved(), 0, 1e-12));
  });
});

test.each(["averageWoman", "averageMan"] as const)("the measured chin of %s keeps one lower contour under the lip motion", (name) => {
  // Start with the same cut stack as the rigid chin check. Let the
  // mandible carry it in full so that only lip motion and the material
  // transfer can add a new hollow. The neck takes no part in this test.
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const face = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  const { mouth } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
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
  const lining = new Uint8Array(points.length);
  const apply = prepareHumanLipOpening(mouth, sides, contact, positions, lining, () => {}, jaw.pivot)(
    open, jaw.flexionLimit,
  );
  const angle = open.flexion * Math.PI / 180;
  const cos = AutoMovieGeometryMath.cos(angle);
  const sin = AutoMovieGeometryMath.sin(angle);
  const [px, py] = jaw.pivot;
  const shift = new Float64Array(positions.length);
  const opening = new Float64Array(positions.length);
  points.forEach(([x, y, z], i) => {
    const turned = [px + (x - px) * cos + (y - py) * sin, py + (y - py) * cos - (x - px) * sin, z];
    apply(i, [x, y, z], turned, shift);
    for (let k = 0; k < 3; ++k) opening[3 * i + k] = turned[k]! - points[i]![k]! + shift[3 * i + k]!;
  });
  const transfer = prepareHumanOralTransfer({
    positions, indices, mouth, lining, attached: lining, pivot: jaw.pivot,
    jawWeights: new Float64Array(points.length).fill(1), opening,
  });
  assert.ok(transfer);
  // A rigid turn has already been taken out. With jaw weight one
  // the field averages just the residual, as in the jaw target.
  const filtered = shift.slice();
  transfer.apply(filtered);
  const failures = [];
  for (const [stage, field] of [["raw", shift], ["transfer", filtered]] as const)
    for (const flexion of [open.flexion, jaw.flexionLimit]) for (const elevation of [0, 45]) {
      const scale = flexion / open.flexion;
      const view = (flexion + elevation) * Math.PI / 180;
      // Turn the residual back from the channel pose before applying
      // the driven weight and the actual flexion.
      const height = (i: number) => {
        const [x, y] = points[i]!;
        return 1000 * ((y - py) * AutoMovieGeometryMath.cos(view) - (x - px) * AutoMovieGeometryMath.sin(view) +
          scale * (field[3 * i + 1]! * AutoMovieGeometryMath.cos(view - angle) - field[3 * i]! * AutoMovieGeometryMath.sin(view - angle)));
      };
      const right = (i: number) => points[i]![2] + field[3 * i + 2]! * scale;
      const profile = Array.from({ length: count + 1 }, (_, k) => Math.min(...chin.map((_, j) => {
        // Intersect the posed strip again in case a lateral turn
        // reaches the uppermost stations of the chin.
        let i = extent * chin.length + j;
        const z = 0.003 * k;
        while (i < size && right(i) < z) i += chin.length;
        assert.ok(i < size);
        const a = i - chin.length;
        const t = (z - right(a)) / (right(i) - right(a));
        return height(a) + t * (height(i) - height(a));
      })));
      // A 10 mm round turns at most 17 degrees over 3 mm. Keep the
      // rigid-control limit of 0.1 mm for a second low point.
      const slopes = profile.slice(1).map((h, i) => AutoMovieGeometryMath.atan2(h - profile[i]!, 3));
      const turns = slopes.slice(1).map((a, i) => (a - slopes[i]!) * 180 / Math.PI);
      if (profile.slice(1).some((h, i) => h < profile[i]! - 0.1) || turns.some((t) => Math.abs(t) >= 17))
        failures.push({ stage, flexion, elevation, profile, turns });
    }
  assert.deepEqual(failures, []);
});
