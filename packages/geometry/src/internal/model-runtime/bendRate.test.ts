import assert from "node:assert/strict";
import { test } from "vitest";

import { findIllinoisRoot } from "../numeric-search/findIllinoisRoot";
import { bendRate } from "./bendRate";

const links = [-1, 0, 1].map((x) => ({ x, y: 0, z: 0 }));
const axis = { x: 0, y: 0, z: 1 };

/** Policy check: position/size error <= 0.5% inclusive and rotation error <= 0.5 deg inclusive. */
const passesBendPolicy = (
  sizeErr: number,
  sizeRef: number,
  rotErrDeg: number,
): boolean => sizeErr <= 0.005 * sizeRef && rotErrDeg <= 0.5;

test("one metre of chord travel turns a unit link by sixty degrees on either side", (): void => {
  for (const held of [0, 1] as const)
    assert.ok(Math.abs(bendRate(links, [0, 1], axis, held, 1) - 60) < 1e-9);
  // The bisector holds both links at half the hinge angle.
  assert.ok(Math.abs(bendRate(links, [0, 1], axis, { hinge: 1 }, 1) - 120) < 1e-9);
  assert.ok(Math.abs(bendRate(links, [0, -2], axis, { hinge: 1 }, 1) - 60) < 1e-9);
  // Both ends held measures only the height of the middle point; verify both composed tip displacement and twist.
  const bothRate: number = bendRate(links, [0, 1], axis, "both", 0.5);
  assert.ok(Math.abs(bothRate - 60) <= 0.5, `held=both rate ${bothRate} vs 60`);
  assert.ok(Math.abs(Math.sin((bothRate * Math.PI) / 360) - 0.5) <= 0.005 * 0.5);
});

test("a far bend is reached in long steps, and none passes the first place that is far enough", (): void => {
  /** Sixteen links whose hinges turn alike, each read once for a bend that is tried. */
  const count: number = 16;
  const totalWeight: number = count - 1;
  const chain = Array.from({ length: count + 1 }, (_, i) => ({ x: i / count, y: 0, z: 0 }));
  const bend = (way: number): readonly [rate: number, tries: number] => {
    let readings: number = 0;
    const weights: number[] = chain.slice(1).map((_, i) => (i ? 1 : 0));
    Object.defineProperty(weights, count - 1, {
      get: () => {
        ++readings;
        return 1;
      },
    });
    return [bendRate(chain, weights, axis, 0, way), readings];
  };
  /** How far the end of the chain has gone, from the sum of its links. */
  const end = (rate: number): number => {
    let [x, y]: [number, number] = [-1, 0];
    for (let i: number = 0; i < count; ++i) {
      x += Math.cos((i * rate * Math.PI) / 180) / count;
      y += Math.sin((i * rate * Math.PI) / 180) / count;
    }
    return Math.hypot(x, y);
  };
  /** Independent high-precision bisection oracle (1e-13) for exact first root. */
  const exactRateOf = (way: number): number => {
    let lo: number = 0;
    let hi: number = 0.5;
    while (end(hi) < way) hi += 0.5;
    for (let iter: number = 0; iter < 60; ++iter) {
      const mid: number = 0.5 * (lo + hi);
      if (end(mid) < way) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };
  let anyNonZeroApprox: boolean = false;
  let totalFastTries: number = 0;
  let totalStrictTries: number = 0;
  for (const way of [0.1, 0.5, 0.9]) {
    const [rate, readings] = bend(way);
    const exactRate: number = exactRateOf(way);
    const sizeErr: number = Math.abs(end(rate) - way);
    const rotErrDeg: number = Math.abs(rate - exactRate) * totalWeight;
    assert.ok(
      passesBendPolicy(sizeErr, way, rotErrDeg),
      `way=${way}: sizeErr=${sizeErr} (${(100 * sizeErr / way).toFixed(4)}%), rotErr=${rotErrDeg.toFixed(4)} deg`,
    );
    if (sizeErr > 1e-10 * way) anyNonZeroApprox = true;
    for (let share: number = 0.05; share < 0.99; share += 0.05)
      assert.ok(end(share * rate) < way);
    // Discriminating control: count evaluations of the prior 1e-12 Illinois loop on the exact same chain.
    let strictCalls: number = 1; // initial scan
    const last: number = 360 / totalWeight;
    const step: number = last / 72;
    const speed: number = (totalWeight * Math.PI) / 180;
    let low: number = 0;
    let short: number = -way;
    while (low < last) {
      const high: number = Math.min(last, low + Math.max(step, -short / speed));
      ++strictCalls;
      const past: number = end(high) - way;
      if (past >= 0) {
        findIllinoisRoot(
          (r) => {
            if (r === low) return short;
            if (r === high) return past;
            ++strictCalls;
            return end(r) - way;
          },
          low,
          high,
          way * 1e-12,
          60,
        );
        break;
      }
      low = high;
      short = past;
    }
    totalFastTries += readings;
    totalStrictTries += strictCalls;
    assert.ok(readings <= 10, `${readings} tries for ${way} m, ${rate * totalWeight} degrees`);
  }
  assert.ok(anyNonZeroApprox, "expected nonzero approximation within 0.5%/0.5 deg instead of 1e-12 refinement");
  assert.ok(
    totalFastTries < totalStrictTries,
    `expected reduced work vs 1e-12 control (${totalFastTries} vs ${totalStrictTries})`,
  );
});

test("finds the first root inside a narrow double-root peak, resolves tangency and rejects unreachable neighbor", (): void => {
  // Long fixed link (length 40) + two unit moving links:
  // farthest tip travel squared is 10 - 2*cos(rate) - 8*cos^2(rate), peak sqrt(10.125) at rate = acos(-1/8) (~97.18 deg).
  const witness = [0, 40, 41, 42].map((x) => ({ x, y: 0, z: 0 }));
  const weights: readonly number[] = [0, 1, 1];
  const tipTravel = (rate: number): number => {
    const rad: number = (rate * Math.PI) / 180;
    const dx: number = Math.cos(rad) + Math.cos(2 * rad) - 2;
    const dy: number = Math.sin(rad) + Math.sin(2 * rad);
    return Math.hypot(dx, dy);
  };
  const peakWay: number = Math.sqrt(10.125);
  const peakRate: number = (Math.acos(-1 / 8) * 180) / Math.PI;

  // 1. way = 3.1813 lies inside (95 deg, 100 deg): both 95 deg and 100 deg miss, while first root is ~95.84 deg.
  const target: number = 3.1813;
  let lo: number = 90;
  let hi: number = peakRate;
  for (let i: number = 0; i < 64; ++i) {
    const mid: number = 0.5 * (lo + hi);
    if (tipTravel(mid) < target) lo = mid;
    else hi = mid;
  }
  const exactFirstRate: number = 0.5 * (lo + hi);
  const foundRate: number = bendRate(witness, weights, axis, 0, target);
  assert.ok(foundRate <= peakRate, `jumped past peak ${peakRate} to second root ${foundRate}`);
  assert.ok(Math.abs(foundRate - exactFirstRate) * 2 <= 0.5, `total twist err ${Math.abs(foundRate - exactFirstRate) * 2} deg`);
  assert.ok(Math.abs(tipTravel(foundRate) - target) <= 0.005 * target, `tip err ${Math.abs(tipTravel(foundRate) - target)}`);

  // 2. Near-tangency peak is reachable without throwing.
  const tangentRate: number = bendRate(witness, weights, axis, 0, peakWay - 1e-9);
  assert.ok(Math.abs(tangentRate - peakRate) * 2 <= 0.5, `tangent rate ${tangentRate} vs peak ${peakRate}`);

  // 3. True unreachable neighbor strictly above sqrt(10.125) throws.
  assert.throws(() => bendRate(witness, weights, axis, 0, peakWay + 1e-6), /too short/u);
});

test("a chain of uneven links and hinges between two held ends bends to the first place that is far enough", (): void => {
  const sizes: readonly number[] = [0.5, 1, 0.25, 0.75];
  const weights: readonly number[] = [0, 1, 2, 0.5];
  const total: number = 3.5;
  const chain = [0, 0.5, 1.5, 1.75, 2.5].map((x) => ({ x, y: 0, z: 0 }));
  /** The farthest that a joint of the bent chain stands off the straight line between its ends. */
  const aside = (rate: number): number => {
    const places: [x: number, y: number][] = [[0, 0]];
    let angle: number = 0;
    for (const [i, size] of sizes.entries()) {
      angle += (weights[i]! * rate * Math.PI) / 180;
      const [x, y] = places.at(-1)!;
      places.push([x + size * Math.cos(angle), y + size * Math.sin(angle)]);
    }
    const [ex, ey] = places.at(-1)!;
    return Math.max(...places.map(([x, y]) => Math.abs(x * ey - y * ex))) / Math.hypot(ex, ey);
  };
  for (const way of [0.1, 0.4, 0.7]) {
    let exact: number = 0;
    while (aside(exact) < way) exact += 1e-3;
    const rate: number = bendRate(chain, weights, axis, "both", way);
    assert.ok(
      passesBendPolicy(Math.abs(aside(rate) - way), way, Math.abs(rate - exact) * total),
      `${way} m: ${rate} instead of ${exact}`,
    );
  }
});

test("a peak between two steps is found, and one just out of reach is refused past the place where the ends meet", (): void => {
  // Three unit links whose last two hinges turn by the rate form a trapezoid of the height
  // sin(rate). Its ends meet at 120 degrees. The first weight only turns the whole chain.
  const chain = [0, 1, 2, 3].map((x) => ({ x, y: 0, z: 0 }));
  const weights: readonly number[] = [0.1, 1, 1];
  const total: number = 2.1;
  // Steps of 5 degrees of turn in all read 88.1 and 90.5 degrees, both below this height.
  const way: number = 1 - 1e-5;
  const step: number = 5 / total;
  const before: number = Math.floor(90 / step) * step;
  for (const read of [before, before + step]) assert.ok(Math.sin((read * Math.PI) / 180) < way);
  const exact: number = (Math.asin(way) * 180) / Math.PI;
  const rate: number = bendRate(chain, weights, axis, "both", way);
  assert.ok(
    passesBendPolicy(Math.abs(Math.sin((rate * Math.PI) / 180) - way), way, Math.abs(rate - exact) * total),
    `${rate} instead of ${exact}`,
  );
  assert.throws(() => bendRate(chain, weights, axis, "both", 1 + 1e-4), /too short/u);
});

test("refuses coincident ends, a rigid chain and an unreachable travel", (): void => {
  assert.throws(() => bendRate([links[0]!, links[1]!, links[0]!], [0, 1], axis, "both", 1), /apart/u);
  assert.throws(() => bendRate(links, [0, 0], axis, 0, 1), /one link/u);
  assert.throws(() => bendRate(links, [0, 1], axis, 0, 2 + 2 * Number.EPSILON), /too short/u);
});

test("hoists rest point offsets once instead of re-reading points on every trial", (): void => {
  const count: number = 16;
  let pointXReads: number = 0;
  const chain = Array.from({ length: count + 1 }, (_, i) => {
    const px: number = i / count;
    return {
      get x(): number {
        ++pointXReads;
        return px;
      },
      y: 0,
      z: 0,
    };
  });
  const weights: number[] = Array.from({ length: count }, (_, i) => (i ? 1 : 0));
  const rate: number = bendRate(chain, weights, axis, 0, 0.5);
  assert.ok(rate > 0);
  // Old farthest() re-read points[i] and points[anchor] on every step and Illinois evaluation (> 300 reads);
  // hoisting rest offsets once reads points[i].x <= 80 times.
  assert.ok(pointXReads <= 80, `expected <= 80 point.x reads, got ${pointXReads}`);
});

test("solves single-hinge link-held and bisector-held bends in closed form without iterative weight re-reads", (): void => {
  const nonUnitAxis = { x: 0, y: 0, z: 3 };
  const chain = [
    { x: -1.5, y: 0.2, z: 0.4 },
    { x: 0, y: 0, z: 0 },
    { x: 0.6, y: 0.8, z: -0.5 },
    { x: 1.2, y: 1.6, z: 0.7 },
  ];
  // Active hinge is index 1 (pivot at (0,0,0)):
  // moving side for held=0 has points 2 (r=1.0) and 3 (r=2.0) perpendicular to z -> R_max = 2.0.
  const expectRate = (way: number, weight: number, bisector: boolean): number => {
    const rMax: number = 2;
    return (2 * (bisector ? 2 : 1) * Math.asin(way / (2 * rMax)) * (180 / Math.PI)) / Math.abs(weight);
  };
  for (const [held, weight, way, bisector] of [
    [0, 1, 1.5, false],
    [0, -2.5, 2.0, false],
    [{ hinge: 1 }, 1.25, 1.5, true],
    [{ hinge: 1 }, -2, 3.2, true],
    [{ hinge: 2 }, 1, 1.0, false],
  ] as const) {
    let reads: number = 0;
    const weights: number[] = [0, 0, 0];
    Object.defineProperty(weights, 1, {
      enumerable: true,
      get: () => {
        ++reads;
        return weight;
      },
    });
    const rate: number = bendRate(chain, weights, nonUnitAxis, held, way);
    const expected: number =
      typeof held === "object" && held.hinge === 2
        ? (2 * Math.asin(way / (2 * Math.hypot(-1.5, 0.2))) * (180 / Math.PI)) / Math.abs(weight)
        : expectRate(way, weight, bisector);
    assert.ok(Math.abs(rate - expected) < 1e-11, `got ${rate}, expected ${expected}`);
    // Pre-fix iterative bracket + Illinois search reads weights[1] >= 10 times; closed form reads it once.
    assert.equal(reads, 1, `expected 1 weight read, got ${reads}`);
  }
  // Boundary preservation right around 2 * R_max = 4:
  // immediate binary64 predecessor is 4 - 2*EPSILON; 4 + 2*EPSILON rounds to 4; first representable above 4 is 4 + 4*EPSILON.
  assert.equal(4 + 2 * Number.EPSILON, 4);
  assert.notEqual(4 - 2 * Number.EPSILON, 4);
  assert.throws(() => bendRate(chain, [0, 1, 0], nonUnitAxis, 0, 4 + 4 * Number.EPSILON), /too short/u);
  const nearMax: number = bendRate(chain, [0, 1, 0], nonUnitAxis, 0, 4 - 1e-12);
  assert.ok(Math.abs(nearMax - 180) <= 0.1, `expected within 0.1 deg of 180, got ${nearMax}`);
  const exactMax: number = bendRate(chain, [0, 1, 0], nonUnitAxis, 0, 4);
  assert.ok(Math.abs(exactMax - 180) <= 1e-9, `expected 180 deg at diameter 4, got ${exactMax}`);
  for (const nearWay of [
    4 - 2 * Number.EPSILON,
    4 - 4 * Number.EPSILON,
    4 - 14 * Number.EPSILON,
  ] as const) {
    let nearReads: number = 0;
    const nearWeights: number[] = [0, 0, 0];
    Object.defineProperty(nearWeights, 1, {
      enumerable: true,
      get: () => {
        ++nearReads;
        return 1;
      },
    });
    const belowMax: number = bendRate(chain, nearWeights, nonUnitAxis, 0, nearWay);
    assert.ok(belowMax <= 180 && Math.abs(belowMax - 180) <= 0.1, `way=${nearWay}: got ${belowMax}`);
    // 1 initial scan + 1 exact peak reachability check = 2 reads (0 Illinois fallback iterations).
    assert.equal(nearReads, 2, `way=${nearWay}: expected 2 weight reads (1 scan + 1 peak check), got ${nearReads}`);
  }
  // Positive control: held === "both" keeps chord-height semantics within 0.5 deg and 0.5% sag.
  const bothCtrl: number = bendRate(links, [0, 1], axis, "both", 0.5);
  assert.ok(Math.abs(bothCtrl - 60) <= 0.5, `held=both ${bothCtrl} vs 60`);
  assert.ok(Math.abs(Math.sin((bothCtrl * Math.PI) / 360) - 0.5) <= 0.005 * 0.5);
});

test("single-hinge closed form reads only pivot and moving-side points at N=8 and N=16", (): void => {
  for (const count of [8, 16]) {
    const active: number = count - 2;
    let fixedReads: number = 0;
    let movingReads: number = 0;
    const chain = Array.from({ length: count + 1 }, (_, i) => {
      const px: number = i;
      return {
        get x(): number {
          if (i < active) ++fixedReads;
          else ++movingReads;
          return px;
        },
        y: 0,
        z: 0,
      };
    });
    const weights: number[] = Array.from({ length: count }, (_, i) => (i === active ? 1 : 0));
    const rate: number = bendRate(chain, weights, axis, 0, 2);
    // Moving side has pivot at x=active and moving points active+1, active+2 -> R_max = 2, way = 2 -> 60 deg.
    assert.ok(Math.abs(rate - 60) <= 1e-11, `N=${count}: got ${rate}`);
    // Closed form skips all fixed-side points (0..active-1); pre-fix copied all N+1 points up front.
    assert.equal(fixedReads, 0, `N=${count}: expected 0 fixed-side point reads, got ${fixedReads}`);
    assert.equal(movingReads, count - active + 1, `N=${count}: expected ${count - active + 1} pivot+moving reads, got ${movingReads}`);

    // Positive control: multi-hinge chain reads fixed-side points too.
    fixedReads = 0;
    const multiWeights: number[] = Array.from({ length: count }, (_, i) => (i >= active - 1 ? 1 : 0));
    assert.ok(bendRate(chain, multiWeights, axis, 0, 1) > 0);
    assert.ok(fixedReads > 0, "multi-hinge positive control must read all points");
  }
});

test("avoids 2*R_max overflow at 1e308 and rejects large on-axis points without perpendicular cancellation", (): void => {
  // 1. R_max = 1e308, way = 1e308 -> exact 60 deg without overflowing 2 * R_max.
  const hugeRate: number = bendRate(
    [{ x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1e308, y: 0, z: 0 }],
    [0, 1],
    { x: 0, y: 0, z: 1 },
    0,
    1e308,
  );
  assert.ok(Math.abs(hugeRate - 60) <= 1e-11, `expected 60 deg at 1e308, got ${hugeRate}`);

  // 2. Point (2^54, 2^54, 0) lies exactly on diagonal axis (1, 1, 0) and cannot move.
  const big: number = 2 ** 54;
  assert.throws(
    () =>
      bendRate(
        [{ x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: big, y: big, z: 0 }],
        [0, 1],
        { x: 1, y: 1, z: 0 },
        0,
        1,
      ),
    /too short/u,
  );
});
