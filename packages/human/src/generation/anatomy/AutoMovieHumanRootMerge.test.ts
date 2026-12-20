import { AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionSeed,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "../../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../../internal/conic/conic-loft/humanConicLoftResolver";
import { humanCalibratedSection } from "../../internal/result/humanCalibratedSection";
import { AutoMovieHumanConicLoft } from "../body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../body/surface/AutoMovieHumanConicSection";
import { AutoMovieHumanRootMerge } from "./AutoMovieHumanRootMerge";
import type { IHumanConstructionPhaseTimer } from "../../internal/construction-cache/IHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../../internal/construction-profile/IHumanConstructionProfile";
import { createHumanConstructionPhaseTimer } from "../../internal/construction-cache/createHumanConstructionPhaseTimer";
import { createHumanConstructionProfile } from "../../internal/construction-profile/createHumanConstructionProfile";

/**
 * Synthetic parent tube along +Y with an elliptical cross section and closed
 * top tip, independent of any specimen preset.
 */
function makeParent(turn?: number): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 30, 60, 90];
  const radiusU: number[] = [28, 27, 26, 24];
  const radiusV: number[] = [20, 19.5, 19, 18];
  const values: number[][] = [
    radiusU,
    knots.map((): number => 0),
    knots.map((): number => 0),
    radiusV,
    radiusU.map((r: number): number => -r),
    knots.map((): number => 0),
    knots.map((): number => 0),
    radiusV.map((r: number): number => -r),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
    knots.map((): number => 0.42),
  ];
  return {
    name: "synthetic.parent",
    centres: [
      [0, 0, 0],
      [0, 90, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    tips: [null, { from: 90, tip: 105, rings: 8 }],
    ...(turn === undefined ? {} : { turn, pitch: 1 }),
  };
}

/**
 * Synthetic child branch starting inside the parent wall and angling outward
 * along +X/+Y so rays from its early knots intersect the parent skin.
 */
function makeChild(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 10, 25, 45];
  const radius: number[] = [8, 9, 8.5, 7.5];
  const values: number[][] = [
    radius,
    knots.map((): number => 0),
    knots.map((): number => 0),
    radius,
    radius.map((r: number): number => -r),
    knots.map((): number => 0),
    knots.map((): number => 0),
    radius.map((r: number): number => -r),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
    knots.map((): number => 0.45),
  ];
  return {
    name: "synthetic.child",
    centres: [
      [14, 55, 0],
      [42, 92, 0],
    ],
    halves: [],
    up: [0, 1, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
  };
}

describe("AutoMovieHumanRootMerge.register", (): void => {
  const places: readonly AutoMovieHumanRootMerge.IPlace[] = [
    { knot: 0, side: 0, proud: 2 },
    { knot: 1, side: 1, proud: 1.5 },
    { knot: 1, side: 0, proud: 1, arc: true },
  ];

  test("refuses missed wall constraints and retries against the current scaled parent", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = {
      ...makeChild(), centres: [[0, 30, 0], [0, 75, 0]], up: [1, 0, 0],
    };
    const parent: IAutoMovieHumanConicLoft.IFamily = makeParent();
    const distant: IAutoMovieHumanConicLoft.IFamily = {
      ...parent, centres: [[0, 180, 0], [0, 270, 0]],
    };
    for (const arc of [false, true])
      assert.throws(() => AutoMovieHumanRootMerge.register(child, distant, [
        { knot: 0, side: 0, proud: 1, arc },
      ]), /synthetic.child.*knot 0.*side 0.*synthetic.parent/);
    for (const scale of [1, 1.5]) {
      const current: IAutoMovieHumanConicLoft.IFamily = {
        ...parent,
        values: parent.values.map((row: number[], i: number): number[] =>
          i < 8 ? row.map((v: number): number => v * scale) : row),
      };
      const result: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanRootMerge.register(child, current, [{ knot: 0, side: 0, proud: 1 }]);
      // The ray crosses the positive u anchor at the second parent knot.
      assert.ok(Math.abs(result.values[0]![0]! - (27 * scale + 1)) < 1e-11);
    }
    assert.equal(child.values[0]![0], 8);
  });

  test("shares one child frame between the centre, side and arc at each knot", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const parent: IAutoMovieHumanConicLoft.IFamily = makeParent();
    const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(child);
    const reads: number[] = [];
    function unused(): never {
      return assert.fail("only the child's axis is needed to place its root");
    }
    const registered: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register({
        ...child,
        native: {
          axis: {
            ...axis,
            at(station: number): IAutoMovieLoftSectionFrame {
              reads.push(station);
              return axis.at(station);
            },
          },
          source: unused,
          part: unused,
          mirror: unused,
        },
      }, parent, places);
    assert.deepEqual(reads, [0, 10]);
    const expected: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parent, places);
    for (const [r, row] of expected.values.entries())
      for (const [k, value] of row.entries())
        assert.ok(Object.is(registered.values[r]![k], value));
  });

  test("ignores parent turn sampling bit-identically and reuses a shared parent resolver", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const parentWithTurn: IAutoMovieHumanConicLoft.IFamily = makeParent(0.1);
    const parentWithoutTurn: IAutoMovieHumanConicLoft.IFamily = makeParent();

    const resolver: IHumanConicLoftResolver =
      humanConicLoftResolver(parentWithTurn);
    // Warm the resolver with stations shared by caster's 1 mm wall grid.
    const warmStations: number[] = Array.from(
      { length: 91 },
      (_: unknown, k: number): number => k,
    );
    AutoMovieHumanConicLoft.part(
      { ...parentWithTurn, turn: undefined },
      warmStations,
      resolver,
    );
    const hitsBefore: number = resolver.hits;

    const fromTurn: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parentWithTurn, places, resolver);
    const fromPlain: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parentWithoutTurn, places);

    assert.ok(
      resolver.hits > hitsBefore,
      "register must reuse cached parent section resolutions when a shared resolver is passed",
    );
    assert.equal(fromTurn.values.length, fromPlain.values.length);
    for (let r: number = 0; r < fromTurn.values.length; ++r) {
      const a: number[] = fromTurn.values[r]!;
      const b: number[] = fromPlain.values[r]!;
      assert.equal(a.length, b.length);
      for (let c: number = 0; c < a.length; ++c)
        assert.ok(
          Object.is(a[c], b[c]),
          `values[${r}][${c}]: ${a[c]} vs ${b[c]}`,
        );
    }
  });

  test("stays pure across mirroring so memoizing one registration across sides is bit-identical", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const parent: IAutoMovieHumanConicLoft.IFamily = makeParent(0.1);

    const once: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parent, places);
    const snapshot: number[][] = once.values.map((row: number[]): number[] => [
      ...row,
    ]);
    const positivePartOnce: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      once,
      [...once.knots],
    );
    const mirroredOnce: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanConicLoft.mirror(once, once.name + ".mirror");
    const negativePartOnce: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      mirroredOnce,
      [...mirroredOnce.knots],
    );

    // Registration output must remain unmutated after lofting and mirroring.
    assert.deepEqual(once.values, snapshot);

    const independentSecond: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, parent, places);
    const positivePartTwice: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      independentSecond,
      [...independentSecond.knots],
    );
    const mirroredTwice: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanConicLoft.mirror(
        independentSecond,
        independentSecond.name + ".mirror",
      );
    const negativePartTwice: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      mirroredTwice,
      [...mirroredTwice.knots],
    );

    assert.deepEqual(positivePartOnce.front, positivePartTwice.front);
    assert.deepEqual(positivePartOnce.side, positivePartTwice.side);
    assert.deepEqual(negativePartOnce.front, negativePartTwice.front);
    assert.deepEqual(negativePartOnce.side, negativePartTwice.side);
  });

  test("lazy ray-sphere caster matches an independent brute-force full-ring ray-caster on plain and relieved parents", (): void => {
    function makeRelievedParent(): IAutoMovieHumanConicLoft.IFamily {
      const base: IAutoMovieHumanConicLoft.IFamily = makeParent();
      const rows: number = 6;
      const cols: number = 8;
      const heights: number[] = Array.from(
        { length: rows * cols },
        (_: unknown, idx: number): number => {
          const r: number = Math.floor(idx / cols);
          const c: number = idx % cols;
          if (r === 0 || r === rows - 1) return 0;
          return 1.5 * Math.sin((Math.PI * r) / (rows - 1)) * Math.cos((2 * Math.PI * c) / cols);
        },
      );
      return {
        ...base,
        reliefs: [
          {
            name: "synthetic.bump",
            stations: { start: 40, end: 88 },
            phases: { start: -Math.PI, end: Math.PI },
            axis: [1, 0, 0],
            rows,
            columns: cols,
            heights,
          },
        ],
      };
    }

    function bruteForceRayDistance(
      parent: IAutoMovieHumanConicLoft.IFamily,
      origin: AutoMovieVector3Tuple,
      direction: AutoMovieVector3Tuple,
    ): number | null {
      const tip: IAutoMovieHumanConicLoft.ITip | null = parent.tips?.[1] ?? null;
      const to: number = tip === null ? parent.knots.at(-1)! : tip.from;
      const from: number = Math.max(parent.knots[0]!, to - 130);
      const count: number = Math.ceil(to - from);
      const stations: number[] = Array.from(
        { length: count + 1 },
        (_: unknown, k: number): number =>
          k === count ? to : from + ((to - from) * k) / count,
      );
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
        { ...parent, turn: undefined },
        stations,
      );
      assert.ok(loft.chain !== null);
      const chain: IAutoMovieLoftChain = loft.chain;
      const dome: number[] =
        tip === null
          ? []
          : Array.from(
              { length: 24 },
              (_: unknown, k: number): number =>
                tip.from + ((tip.tip - tip.from) * (k + 1)) / 25,
            );
      const rings: AutoMovieVector3Tuple[][] = [...stations, ...dome].map(
        (s: number): AutoMovieVector3Tuple[] => {
          const pt: (t: number) => AutoMovieVector3Tuple =
            humanCalibratedSection(AutoMovieGeometryLoftPoint.sampler(chain, s));
          return Array.from(
            { length: 240 },
            (_: unknown, k: number): AutoMovieVector3Tuple =>
              pt((2 * Math.PI * k) / 240),
          );
        },
      );
      let best: number | null = null;
      function triHit(
        a: AutoMovieVector3Tuple,
        b: AutoMovieVector3Tuple,
        c: AutoMovieVector3Tuple,
      ): void {
        const ex: number = b[0] - a[0];
        const ey: number = b[1] - a[1];
        const ez: number = b[2] - a[2];
        const fx: number = c[0] - a[0];
        const fy: number = c[1] - a[1];
        const fz: number = c[2] - a[2];
        const qx: number = direction[1] * fz - direction[2] * fy;
        const qy: number = direction[2] * fx - direction[0] * fz;
        const qz: number = direction[0] * fy - direction[1] * fx;
        const det: number = ex * qx + ey * qy + ez * qz;
        if (det === 0) return;
        const wx: number = origin[0] - a[0];
        const wy: number = origin[1] - a[1];
        const wz: number = origin[2] - a[2];
        const u: number = (wx * qx + wy * qy + wz * qz) / det;
        if (u < 0 || u > 1) return;
        const rx: number = wy * ez - wz * ey;
        const ry: number = wz * ex - wx * ez;
        const rz: number = wx * ey - wy * ex;
        const v: number =
          (direction[0] * rx + direction[1] * ry + direction[2] * rz) / det;
        if (v < 0 || u + v > 1) return;
        const h: number = (fx * rx + fy * ry + fz * rz) / det;
        if (h > 0 && (best === null || h < best)) best = h;
      }
      for (let i: number = 0; i + 1 < rings.length; ++i) {
        const low: AutoMovieVector3Tuple[] = rings[i]!;
        const high: AutoMovieVector3Tuple[] = rings[i + 1]!;
        for (let k: number = 0; k < 240; ++k) {
          const j: number = (k + 1) % 240;
          triHit(low[k]!, high[k]!, high[j]!);
          triHit(low[k]!, high[j]!, low[j]!);
        }
      }
      return best;
    }

    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const childAxis: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanConicLoft.axis(child);
    const nonArcPlaces: readonly AutoMovieHumanRootMerge.IPlace[] = [
      { knot: 0, side: 0, proud: 2 },
      { knot: 1, side: 1, proud: 1.5 },
    ];
    const at: number[] = AutoMovieHumanConicSection.offsets(child.layout).at;

    for (const parent of [makeParent(), makeRelievedParent()]) {
      const reg: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanRootMerge.register(child, parent, nonArcPlaces);
      for (const place of nonArcPlaces) {
        const f: number = at[place.side]!;
        const u0: number = child.values[f]![place.knot]!;
        const v0: number = child.values[f + 1]![place.knot]!;
        const size0: number = Math.hypot(u0, v0);
        const frame: IAutoMovieLoftSectionFrame = childAxis.at(
          child.knots[place.knot]!,
        );
        const dir: AutoMovieVector3Tuple = [
          (u0 * frame.u[0] + v0 * frame.v[0]) / size0,
          (u0 * frame.u[1] + v0 * frame.v[1]) / size0,
          (u0 * frame.u[2] + v0 * frame.v[2]) / size0,
        ];
        const expectedHit: number | null = bruteForceRayDistance(
          parent,
          frame.origin,
          dir,
        );
        assert.ok(expectedHit !== null, `${parent.name} knot=${place.knot} must hit`);
        const regSize: number = Math.hypot(
          reg.values[f]![place.knot]!,
          reg.values[f + 1]![place.knot]!,
        );
        assert.ok(
          Math.abs(regSize - (expectedHit + place.proud)) <= 1e-11,
          `${parent.name} knot=${place.knot}: registered ${regSize} vs expected ${expectedHit + place.proud}`,
        );
      }
    }
  });

  test("merge forwards an explicit seed verbatim and defaults to station-line search when omitted", (): void => {
    const explicitSeed: IAutoMovieConstructionSeed = {
      type: "point",
      partFace: "part.a",
      hostFace: "host.a",
      part: { station: 2, phase: 0 },
      host: { station: 15, phase: Math.PI },
    };
    const withSeed: IAutoMovieConstructionJoin = AutoMovieHumanRootMerge.merge({
      name: "merge.explicit",
      host: { type: "source", name: "host.a", source: "host.a" },
      hostFace: "host.a",
      part: { type: "source", name: "part.a", source: "part.a" },
      partFace: "part.a",
      chords: [1, 1, 1, 1],
      scale: 1,
      along: false,
      mirrored: false,
      seed: explicitSeed,
    });
    const withDefault: IAutoMovieConstructionJoin =
      AutoMovieHumanRootMerge.merge({
        name: "merge.default",
        host: { type: "source", name: "host.a", source: "host.a" },
        hostFace: "host.a",
        part: { type: "source", name: "part.a", source: "part.a" },
        partFace: "part.a",
        chords: [1, 1, 1, 1],
        scale: 1,
        along: false,
        mirrored: false,
      });

    assert.deepEqual(withSeed.seed, explicitSeed);
    assert.equal(withDefault.seed.type, "search");
  });

  test("caps caster work to the distal 130 mm window independent of unrelated lower parent length and skips parent turn work", (): void => {
    function makeLongParent(
      length: number,
      turn?: number,
    ): IAutoMovieHumanConicLoft.IFamily {
      // Keep the distal end at y = 90 mm regardless of total lower length so
      // the child sees identical distal world geometry while the unrelated
      // lower trunk extends below y = -40 mm.
      const baseY: number = 90 - length;
      const knots: number[] = [
        0,
        length - 150,
        length - 90,
        length - 60,
        length - 30,
        length,
      ];
      const radiusU: number[] = [30, 29, 28, 27, 26, 24];
      const radiusV: number[] = [22, 21, 20, 19.5, 19, 18];
      const values: number[][] = [
        radiusU,
        knots.map((): number => 0),
        knots.map((): number => 0),
        radiusV,
        radiusU.map((r: number): number => -r),
        knots.map((): number => 0),
        knots.map((): number => 0),
        radiusV.map((r: number): number => -r),
        knots.map((): number => 0.42),
        knots.map((): number => 0.42),
        knots.map((): number => 0.42),
        knots.map((): number => 0.42),
      ];
      return {
        name: "synthetic.longParent",
        centres: [
          [0, baseY, 0],
          [0, 90, 0],
        ],
        halves: [],
        up: [1, 0, 0],
        layout: AutoMovieHumanConicSection.limb(0),
        knots,
        values,
        ...(turn === undefined ? {} : { turn, pitch: 1 }),
      };
    }

    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const shortParent: IAutoMovieHumanConicLoft.IFamily = makeLongParent(170);
    const extendedParent: IAutoMovieHumanConicLoft.IFamily =
      makeLongParent(450);
    const turnedParent: IAutoMovieHumanConicLoft.IFamily = makeLongParent(
      450,
      0.1,
    );

    const shortResolver: IHumanConicLoftResolver =
      humanConicLoftResolver(shortParent);
    AutoMovieHumanRootMerge.register(child, shortParent, places, shortResolver);

    const extendedResolver: IHumanConicLoftResolver =
      humanConicLoftResolver(extendedParent);
    AutoMovieHumanRootMerge.register(
      child,
      extendedParent,
      places,
      extendedResolver,
    );

    // Extending the unrelated lower base from -80 mm to -360 mm must not grow
    // resolver reads past the 130 mm distal registration window (<= 131 wall
    // stations at 1 mm spacing plus hit-ring re-reads).
    assert.strictEqual(
      extendedResolver.reads,
      shortResolver.reads,
      `expected identical distal resolver reads across -80 (${shortResolver.reads}) vs -360 (${extendedResolver.reads})`,
    );
    const maxDistalReads: number = 131 * 2;
    assert.ok(
      shortResolver.reads <= maxDistalReads,
      `expected <= ${maxDistalReads} distal resolver reads (131 wall stations + hit rings), got ${shortResolver.reads}`,
    );

    // Adding unrelated `turn` on the parent must add zero extra resolver reads.
    const turnedResolver: IHumanConicLoftResolver =
      humanConicLoftResolver(turnedParent);
    AutoMovieHumanRootMerge.register(
      child,
      turnedParent,
      places,
      turnedResolver,
    );
    assert.strictEqual(
      turnedResolver.reads,
      extendedResolver.reads,
      "parent turn must not trigger extra resolver reads during registration",
    );

    // Repeated registration on the warmed resolver must achieve 100% cache hits
    // and isolate output mutations from the caller's input child family.
    const readsBefore: number = extendedResolver.reads;
    const hitsBefore: number = extendedResolver.hits;
    const registered: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(
        child,
        extendedParent,
        places,
        extendedResolver,
      );
    assert.strictEqual(
      extendedResolver.hits - hitsBefore,
      extendedResolver.reads - readsBefore,
      "second registration on the same warmed resolver must hit 100%",
    );
    const originalChildValue: number = child.values[0]![0]!;
    registered.values[0]![0] = 999999;
    assert.strictEqual(
      child.values[0]![0],
      originalChildValue,
      "mutating registered child values must not mutate the input child family",
    );
  });

  test("records exclusive rootMerge.register sub-phases with bit-identical output on plain and relieved parents", (): void => {
    const child: IAutoMovieHumanConicLoft.IFamily = makeChild();
    const plainParent: IAutoMovieHumanConicLoft.IFamily = {
      ...makeParent(),
      tips: undefined,
    };
    const rows: number = 6;
    const cols: number = 8;
    const relievedParent: IAutoMovieHumanConicLoft.IFamily = {
      ...makeParent(),
      reliefs: [
        {
          name: "synthetic.bump",
          stations: { start: 40, end: 88 },
          phases: { start: -Math.PI, end: Math.PI },
          axis: [1, 0, 0],
          rows,
          columns: cols,
          heights: Array.from(
            { length: rows * cols },
            (_: unknown, idx: number): number => {
              const r: number = Math.floor(idx / cols);
              const c: number = idx % cols;
              if (r === 0 || r === rows - 1) return 0;
              return (
                1.5 *
                Math.sin((Math.PI * r) / (rows - 1)) *
                Math.cos((2 * Math.PI * c) / cols)
              );
            },
          ),
        },
      ],
    };

    function assertValuesBitIdentical(
      a: IAutoMovieHumanConicLoft.IFamily,
      b: IAutoMovieHumanConicLoft.IFamily,
    ): void {
      assert.strictEqual(a.values.length, b.values.length);
      for (let r: number = 0; r < a.values.length; ++r) {
        const ra: number[] = a.values[r]!;
        const rb: number[] = b.values[r]!;
        assert.strictEqual(ra.length, rb.length);
        for (let c: number = 0; c < ra.length; ++c) {
          assert.ok(Object.is(ra[c], rb[c]), `values[${r}][${c}]`);
        }
      }
    }

    const plainProfile: IHumanConstructionProfile =
      createHumanConstructionProfile();
    const plainTimer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(plainProfile);
    const plainBaseline: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(child, plainParent, places);
    const plainProfiled: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(
        child,
        plainParent,
        places,
        undefined,
        plainTimer,
      );
    assertValuesBitIdentical(plainProfiled, plainBaseline);
    assert.ok(plainProfile.phases["rootMerge.register.bounds"] !== undefined);
    assert.strictEqual(plainProfile.phases["rootMerge.register.bounds"]!.calls, 1);
    assert.ok(plainProfile.phases["rootMerge.register.directRing"] !== undefined);
    assert.ok(plainProfile.phases["rootMerge.register.directRing"]!.calls >= 1);
    assert.strictEqual(
      plainProfile.phases["rootMerge.register.loftCreate"],
      undefined,
    );

    // Eight authored rings cover the last registration sample at 104.4 mm.
    // A single ring stops at 101.25 mm and requires the full pole reader.
    const sparseParent: IAutoMovieHumanConicLoft.IFamily = {
      ...relievedParent,
      tips: [null, { from: 90, tip: 105, rings: 1 }],
    };
    for (const parent of [sparseParent, relievedParent]) {
      const profile: IHumanConstructionProfile = createHumanConstructionProfile();
      const baseline: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanRootMerge.register(child, parent, places);
      const registered: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanRootMerge.register(
          child,
          parent,
          places,
          undefined,
          createHumanConstructionPhaseTimer(profile),
        );
      assertValuesBitIdentical(registered, baseline);
      for (const key of [
        "rootMerge.register.bounds",
        "rootMerge.register.partBuild",
        "rootMerge.register.loftCreate",
        "rootMerge.register.ringSample",
      ]) {
        const entry:
          | { readonly exclusiveMs: number; readonly calls: number }
          | undefined = profile.phases[key];
        if (
          key === "rootMerge.register.loftCreate" &&
          parent === relievedParent
        ) {
          assert.equal(entry, undefined);
          continue;
        }
        assert.ok(entry !== undefined, `expected phase ${key}`);
        assert.ok(entry.calls >= 1, `expected ${key}.calls >= 1`);
        assert.ok(
          Number.isFinite(entry.exclusiveMs) && entry.exclusiveMs >= 0,
          `expected finite non-negative ${key}.exclusiveMs`,
        );
      }
      assert.equal(
        profile.phases["rootMerge.register.loftCreate"]?.calls ?? 0,
        parent === sparseParent ? 1 : 0,
      );
    }
  });

  test("front-to-back ray-AABB strip pruning skips far wall strips behind a near hit", (): void => {
    // Ray starts inside the parent wall at y = 10 mm and shoots nearly along +X
    // with a slight +Y tilt so its ray intersects the wall near y = 12 mm while
    // skipping the entire distal tube [15, 90] without sampling those rings.
    const parent: IAutoMovieHumanConicLoft.IFamily = {
      ...makeParent(),
      tips: undefined,
    };
    const child: IAutoMovieHumanConicLoft.IFamily = {
      ...makeChild(),
      centres: [
        [20, 10, 0],
        [16, 40, 0],
      ],
      up: [1, 0, 0],
    };
    const singlePlace: readonly AutoMovieHumanRootMerge.IPlace[] = [
      { knot: 0, side: 0, proud: 2 },
    ];
    const profile: IHumanConstructionProfile = createHumanConstructionProfile();
    const timer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(profile);
    const registered: IAutoMovieHumanConicLoft.IFamily =
      AutoMovieHumanRootMerge.register(
        child,
        parent,
        singlePlace,
        undefined,
        timer,
      );
    const directRingCalls: number =
      profile.phases["rootMerge.register.directRing"]?.calls ?? 0;
    // Exact planar conic-hull AABBs + front-to-back termination sample only
    // the few rings around the wall exit instead of scanning all 91 rings.
    assert.ok(
      directRingCalls > 0 && directRingCalls <= 6,
      `expected front-to-back AABB pruning to sample <= 6 rings (out of 91), got ${directRingCalls}`,
    );
    // Registered knot 0 side 0 must still move outward onto the parent wall + proud.
    const origRadius: number = Math.hypot(
      child.values[0]![0]!,
      child.values[1]![0]!,
    );
    const regRadius: number = Math.hypot(
      registered.values[0]![0]!,
      registered.values[1]![0]!,
    );
    assert.ok(
      regRadius > origRadius,
      `expected registered radius ${regRadius} > original ${origRadius}`,
    );
  });
});
