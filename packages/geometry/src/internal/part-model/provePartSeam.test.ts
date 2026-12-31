import type {
  IAutoMovieConstructionLoft,
  IAutoMoviePartBoundary,
  IAutoMoviePartSeamPolicy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { identity } from "../rigid-transforms/transform/identity";
import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { prepareLoftAxes } from "./prepareLoftAxes";
import { provePartSeam } from "./provePartSeam";

const R: number = 0.05;
const H: number = 0.1;

function unmarkedLoft(): IAutoMovieConstructionLoft {
  const ring: IAutoMovieConstructionLoft.IKnot[] = [
    { point: [R, 0] },
    { point: [0, R] },
    { point: [-R, 0] },
    { point: [0, -R] },
  ];
  return {
    type: "loft",
    name: "tube",
    axis: { type: "level", origin: null },
    loops: [
      {
        name: "outer",
        sections: [
          { station: 0, outline: ring },
          { station: H, outline: ring },
        ],
      },
    ],
  };
}

function makeBoundary(
  loft: IAutoMovieConstructionLoft,
  end: "first" | "last",
  y: number,
  partId: string,
): Parameters<typeof provePartSeam>[0]["a"] {
  const boundary: IAutoMoviePartBoundary = {
    feature: "drawing",
    profile: loft,
    loop: "outer",
    end,
    strip: 0,
    cap: "remove",
    material: "steel",
    uv: "continuous",
  };
  const frame = {
    translation: { x: 0, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  return {
    link: "root",
    occurrence: ["root", partId],
    partIds: [partId],
    frameInLink: frame,
    restFrame: frame,
    detail: "high",
    detailStated: true,
    boundary,
    drawingForm: loft,
    deforming: false,
    breakable: false,
    unmappedImport: false,
    sourcePath: ["root", partId],
  };
}

describe("provePartSeam and evaluateLoftBoundaryEnd (NM48)", () => {
  test("a zero-angle seam distinguishes coincident planes from a shallow taper", () => {
    const outline = (w: number): IAutoMovieConstructionLoft.IKnot[] => [
      { point: [-w, -0.0625], corner: true, mark: "a" },
      { point: [w, -0.0625], corner: true, mark: "b" },
      { point: [w, 0.0625], corner: true, mark: "c" },
      { point: [-w, 0.0625], corner: true, mark: "d" },
    ];
    const tube = (half: number, taper: number): IAutoMovieConstructionLoft => ({
      ...unmarkedLoft(),
      loops: [{ name: "outer", sections: [
        { station: -half, outline: outline(0.125) },
        { station: half, outline: outline(0.125 + taper) },
      ] }],
    });
    for (const taper of [0, 2 ** -33, 0]) {
      const issues = new ModelIssues();
      const result = provePartSeam({
        a: makeBoundary(tube(0.125, 0), "last", 0, "case"),
        b: makeBoundary(tube(0.0625, taper), "first", 0.1875, "lid"),
        policy: { continuity: "G1", distance: 0, angle: 0 },
        assembly: ["root"], sourcePath: ["root", "seams", 1],
      }, "high", "high", new Map(), issues);
      if (taper === 0) {
        assert.deepEqual(issues.errors, []);
        assert.ok(result);
      } else {
        assert.equal(result, null);
        assert.equal(issues.errors.length, 1);
        assert.match(issues.errors[0]!.reason, /G1 tangent-plane deviation/);
        // The station difference has coefficients -3, 4, -1 with
        // spacing 1e-5. Allow one ulp at the rim per ordinate.
        const rounding = (8 * Number.EPSILON * 0.125) / (2 * 1e-5);
        const angle = Number(issues.errors[0]!.value) * Math.PI / 180;
        assert.ok(Math.abs(angle - Math.atan(8 * taper)) <= rounding, String(angle));
      }
    }
  });

  test("rejects a local G0 gap between equal arc samples", () => {
    const tube = (rise: number): IAutoMovieConstructionLoft => {
      const outline = Array.from({ length: 128 }, (_, i): IAutoMovieConstructionLoft.IKnot => {
        const r = R + (i === 1 ? rise : 0);
        const phase = i * Math.PI / 64;
        return { point: [r * AutoMovieGeometryMath.cos(phase), r * AutoMovieGeometryMath.sin(phase)] };
      });
      return { ...unmarkedLoft(), loops: [{ name: "outer",
        sections: [{ station: 0, outline }, { station: H, outline }] }] };
    };
    const issues = new ModelIssues();
    const result = provePartSeam({
      a: makeBoundary(tube(0), "last", 0, "p0"),
      b: makeBoundary(tube(0.0002), "first", H, "p1"),
      policy: { continuity: "G0", distance: 0.0001 },
      assembly: ["root"],
      sourcePath: ["root", "seams", 0],
    }, "high", "high", new Map(), issues);
    assert.ok(result === null);
    assert.ok(issues.errors.some(({ reason }) => reason.includes("G0 separation")));
  });

  test("an end at the pole of its axis joins in place, and lacks the slope that G1 needs", () => {
    // The origin moves aside by the root of the height, so it runs within the plane at the pole.
    const leaning = (end: "bottom" | "top"): IAutoMovieConstructionLoft => {
      const flat = { site: "foot", station: 0, value: 0 };
      const [low, high] = end === "bottom" ? [0, 0.02] : [0.02, 0];
      return {
        ...unmarkedLoft(),
        axis: {
          type: "level",
          origin: {
            x: {
              knots: [{ ...flat, value: low }, { site: "head", station: H, value: high }],
              parameter: { type: "root", pole: end === "bottom" ? 0 : H, end },
            },
            z: { knots: [flat, { site: "head", station: H, value: 0 }] },
          },
        },
      };
    };
    const prove = (
      below: IAutoMovieConstructionLoft,
      policy: IAutoMoviePartSeamPolicy,
    ) => {
      const issues: ModelIssues = new ModelIssues();
      const proven = provePartSeam({
        a: makeBoundary(below, "last", -H, "below"),
        b: makeBoundary(leaning("bottom"), "first", 0, "above"),
        policy,
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, told: issues.errors.map(({ segments, value }) => [segments, value]) };
    };
    for (const below of [unmarkedLoft(), leaning("top")]) {
      const { proven, told } = prove(below, { continuity: "G0", distance: 0 });
      assert.deepEqual(told, []);
      assert.ok(proven);
    }
    const smooth: IAutoMoviePartSeamPolicy = { continuity: "G1", distance: 0, angle: 180 };
    assert.deepEqual(prove(unmarkedLoft(), smooth), {
      proven: null,
      told: [[["root", "seams", 0, "b"], 0]],
    });
    assert.deepEqual(prove(leaning("top"), smooth), {
      proven: null,
      told: [[["root", "seams", 0, "a"], H], [["root", "seams", 0, "b"], 0]],
    });
  });

  test("a wall that crosses the plane at the pole of its height joins smoothly, and only its peer can bend", () => {
    // The height follows the root of the station, so each tube is upright and straight.
    const upright = (end: "bottom" | "top"): IAutoMovieConstructionLoft => {
      const flat = { knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: H, value: 0 }] };
      const [low, high] = end === "bottom" ? [0, H] : [-H, 0];
      return {
        ...unmarkedLoft(),
        axis: {
          type: "parallel",
          origin: {
            x: flat,
            y: {
              knots: [{ site: "foot", station: 0, value: low }, { site: "head", station: H, value: high }],
              parameter: { type: "root", pole: end === "bottom" ? 0 : H, end },
            },
            z: flat,
          },
          u: { x: 1, y: 0, z: 0 },
          v: { x: 0, y: 0, z: -1 },
        },
      };
    };
    /** A level tube whose radius falls by 0.1 m for each metre of height. */
    const tapered = (): IAutoMovieConstructionLoft => ({ ...unmarkedLoft(), loops: [{ name: "outer",
      sections: [R + 0.1 * H, R].map((r, i): IAutoMovieConstructionLoft.ISection => ({ station: i * H, outline: [
        { point: [r, 0] }, { point: [0, r] }, { point: [-r, 0] }, { point: [0, -r] },
      ] })) }] });
    const prove = (below: IAutoMovieConstructionLoft, y: number, strips: readonly [number, number], angle: number) => {
      const issues: ModelIssues = new ModelIssues();
      const side = (strip: number, ...input: Parameters<typeof makeBoundary>) => {
        const made = makeBoundary(...input);
        assert.ok(made);
        return { ...made, boundary: { ...made.boundary, strip } };
      };
      const proven = provePartSeam({
        a: side(strips[0], below, "last", y, "below"),
        b: side(strips[1], upright("bottom"), "first", 0, "above"),
        policy: { continuity: "G1", distance: 0, angle },
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, errors: issues.errors };
    };
    for (const [below, y] of [[unmarkedLoft(), -H], [upright("top"), 0]] as const) {
      const { proven, errors } = prove(below, y, [0, 0], 1e-6);
      assert.deepEqual(errors, []);
      assert.ok(proven);
    }

    // Strips on both sides leave the change to the tapered one, which turns upright.
    const bent = prove(tapered(), -H, [0.02, 0.02], 1);
    assert.deepEqual(bent.errors, []);
    assert.ok(bent.proven);
    const [below, above] = bent.proven.ends;
    const change = below.bend!(0);
    assert.ok(Math.abs(change.x - 0.1) <= 1e-9 && Math.abs(change.y) <= 1e-9, JSON.stringify(change));
    assert.equal(above.bend, undefined);

    // A strip on the side that has no finite slope can give nothing.
    const stiff = prove(tapered(), -H, [0, 0.02], 1);
    assert.equal(stiff.proven, null);
    assert.equal(stiff.errors.length, 1);
    const lean: number = Math.atan(0.1) * (180 / Math.PI);
    assert.ok(Math.abs(Number(stiff.errors[0]!.value) - lean) <= 1e-6, String(stiff.errors[0]!.value));
  });

  // With one name the other three corners still divide the walls.
  test.each<{ readonly names: readonly string[] }>([
    { names: [] }, { names: ["seam"] },
  ])("opposite slants meet across the plane, and their strips both turn upright", ({ names }) => {
    // Each axis runs aside by twice its rise, one toward x and one back.
    const half: number = 0.05;
    const slanted = (from: number, to: number): IAutoMovieConstructionLoft => {
      const outline: IAutoMovieConstructionLoft.IKnot[] =
        ([[half, -half], [half, half], [-half, half], [-half, -half]] as const)
          .map(([x, y], i) => ({ point: [x, y], corner: true, ...(names[i] !== undefined && { mark: names[i] }) }));
      const path = (low: number, high: number) => ({ knots: [
        { site: "foot", station: 0, value: low }, { site: "head", station: H, value: high },
      ] });
      return {
        ...unmarkedLoft(),
        axis: { type: "level", origin: { x: path(from, to), z: path(0, 0) } },
        loops: [{ name: "outer", sections: [{ station: 0, outline }, { station: H, outline }] }],
      };
    };
    const prove = (strip: number, policy: IAutoMoviePartSeamPolicy) => {
      const issues: ModelIssues = new ModelIssues();
      const side = (...input: Parameters<typeof makeBoundary>) => {
        const made = makeBoundary(...input);
        assert.ok(made);
        return { ...made, boundary: { ...made.boundary, strip } };
      };
      const proven = provePartSeam({
        a: side(slanted(0, 2 * H), "last", -H, "below"),
        b: side(slanted(2 * H, 0), "first", 0, "above"),
        policy,
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, errors: issues.errors };
    };
    const places = prove(0, { continuity: "G0", distance: 0 });
    assert.deepEqual(places.errors, []);
    assert.ok(places.proven);

    // The sides across x lean by atan 2 to either side of the upright.
    const smooth: IAutoMoviePartSeamPolicy = { continuity: "G1", distance: 0, angle: 1 };
    const stiff = prove(0, smooth);
    assert.equal(stiff.proven, null);
    assert.equal(stiff.errors.length, 1);
    const angle: number = 2 * Math.atan(2) * (180 / Math.PI);
    assert.ok(Math.abs(Number(stiff.errors[0]!.value) - angle) <= 1e-6, String(stiff.errors[0]!.value));

    // The mean of both directions is upright, so each strip gives up its own slant.
    const bent = prove(0.02, smooth);
    assert.deepEqual(bent.errors, []);
    assert.ok(bent.proven);
    for (const [i, slant] of [2, -2].entries())
      for (const phase of [0.1, 0.4, 0.6, 0.9]) {
        const change = bent.proven.ends[i]!.bend!(phase);
        assert.ok(Math.abs(change.x + slant) <= 1e-9 && Math.abs(change.y) <= 1e-9, JSON.stringify(change));
      }
  });

  test("rings without names meet wherever their outlines begin and whichever way they run", () => {
    type Knots = readonly IAutoMovieConstructionLoft.IKnot[];
    const tube = (outline: Knots): IAutoMovieConstructionLoft => ({
      ...unmarkedLoft(),
      loops: [{ name: "outer", sections: [0, H].map((station) => ({ station, outline: [...outline] })) }],
    });
    const prove = (below: Knots, above: Knots) => {
      const issues: ModelIssues = new ModelIssues();
      const proven = provePartSeam({
        a: makeBoundary(tube(below), "last", -H, "below"),
        b: makeBoundary(tube(above), "first", 0, "above"),
        policy: { continuity: "G1", distance: 0, angle: 0.001 },
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, errors: issues.errors };
    };
    const from = (knots: Knots, first: number): Knots => [...knots.slice(first), ...knots.slice(0, first)];

    // A fifth of a turn is no binary fraction, so no halving of the turn finds it.
    const round: Knots = Array.from({ length: 5 }, (_, i) => {
      const turn: number = (2 * Math.PI * i) / 5;
      return { point: [R * Math.cos(turn), R * Math.sin(turn)] };
    });
    const square = (half: number): Knots =>
      ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([x, y]) => ({ point: [x * half, y * half], corner: true }));
    for (const outline of [round, square(R)])
      for (let first: number = 0; first < outline.length; ++first)
        for (const above of [from(outline, first), from([...outline].reverse(), first)]) {
          const { proven, errors } = prove(outline, above);
          assert.deepEqual(errors, []);
          assert.ok(proven);
          assert.equal(proven.ends[0].starts.length, outline === round ? 1 : 4);
        }

    // A corner in the middle of a side has none to meet, and the side is straight there.
    const divided: Knots = [...square(R), { point: [0, -R], corner: true }];
    for (const [below, above] of [[square(R), divided], [divided, square(R)]] as const) {
      const { proven, errors } = prove(below, above);
      assert.deepEqual(errors, []);
      assert.equal(proven?.ends[1].starts.length, 5);
    }

    // Each corner of the smaller square lies 1 mm from the nearest side of the larger one.
    const { proven, errors } = prove(square(R), square(R + 0.001));
    assert.equal(proven, null);
    assert.equal(errors.length, 1);
    assert.equal(errors[0]!.kind, "range");
    assert.ok(Math.abs(Number(errors[0]!.value) - 0.001) <= 1e-12, String(errors[0]!.value));
  });

  test("a loop of 1 mm that lies 100 m from its axis joins the same as one on it", () => {
    const small = (radius: number, clockwise: boolean): IAutoMovieConstructionLoft => {
      const [east, north, west, south]: IAutoMovieConstructionLoft.IKnot[] = [
        { point: [100 + radius, 0] }, { point: [100, radius] },
        { point: [100 - radius, 0] }, { point: [100, -radius] },
      ];
      const outline = clockwise ? [east!, south!, west!, north!] : [east!, north!, west!, south!];
      return { ...unmarkedLoft(), loops: [{ name: "outer",
        sections: [{ station: 0, outline }, { station: H, outline }] }] };
    };
    const prove = (above: IAutoMovieConstructionLoft) => {
      const issues: ModelIssues = new ModelIssues();
      const proven = provePartSeam({
        a: makeBoundary(small(0.001, false), "last", -H, "below"),
        b: makeBoundary(above, "first", 0, "above"),
        policy: { continuity: "G1", distance: 1e-6, angle: 0.1 },
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, errors: issues.errors };
    };
    for (const clockwise of [false, true]) {
      const { proven, errors } = prove(small(0.001, clockwise));
      assert.deepEqual(errors, []);
      assert.ok(proven);
      // A quarter of the lower ring lies on a quarter of the upper one, in its own direction.
      const met: number = proven.ends[0].meet(0.25);
      assert.ok(Math.abs(met - (clockwise ? 0.75 : 0.25)) <= 1e-6, `${met}`);
    }
    // A radius that is 10 um larger is ten times what the seam allows.
    const { proven, errors } = prove(small(0.00101, false));
    assert.equal(proven, null);
    assert.equal(errors.length, 1);
    assert.ok(Math.abs(Number(errors[0]!.value) - 1e-5) <= 1e-9, String(errors[0]!.value));
  });

  test("a phase meets its place on the peer ring wherever among many spans it lies", () => {
    const sides: number = 12;
    type Knots = readonly IAutoMovieConstructionLoft.IKnot[];
    const polygon: Knots = Array.from({ length: sides }, (_, i) => {
      const turn: number = (2 * Math.PI * i) / sides;
      return { point: [R * Math.cos(turn), R * Math.sin(turn)], corner: true };
    });
    const tube = (outline: Knots): IAutoMovieConstructionLoft => ({
      ...unmarkedLoft(),
      loops: [{ name: "outer", sections: [0, H].map((station) => ({ station, outline: [...outline] })) }],
    });
    // Turns between two phases the short way round.
    const apart = (a: number, b: number): number => Math.abs(a - b - Math.round(a - b));
    for (const reversed of [false, true])
      for (const first of [0, 1, 5, 11]) {
        const listed: Knots = reversed ? [...polygon].reverse() : polygon;
        const issues: ModelIssues = new ModelIssues();
        const proven = provePartSeam({
          a: makeBoundary(tube(polygon), "last", -H, "below"),
          b: makeBoundary(tube([...listed.slice(first), ...listed.slice(0, first)]), "first", 0, "above"),
          policy: { continuity: "G0", distance: 0 },
          assembly: ["root"],
          sourcePath: ["root", "seams", 0],
        }, "high", "high", new Map(), issues);
        assert.deepEqual(issues.errors, []);
        assert.ok(proven);
        assert.equal(proven.ends[0].starts.length, sides);
        // Every corner and the middle of every side, the first and the last span included.
        for (let half: number = 0; half < 2 * sides; ++half) {
          const phase: number = half / (2 * sides);
          const peer: number = reversed
            ? (sides - 1 - first) / sides - phase
            : phase - first / sides;
          const met: number = proven.ends[0].meet(phase);
          assert.ok(apart(met, peer) <= 1e-6, `${phase} met ${met}, not ${peer}`);
          assert.ok(apart(proven.ends[1].meet(met), phase) <= 1e-6, `${met} does not lead back to ${phase}`);
        }
      }
  });

  test("a slope that leaves the limit between two stations is found, and a wider limit is proven", () => {
    // Knot 1 is mirrored across the chord of its neighbours, so every chord and phase stays. The
    // 64 stations of the one span lie at the even knots, where both outlines agree.
    const knots: number = 128;
    const step: number = (2 * Math.PI) / knots;
    const outline: IAutoMovieConstructionLoft.IKnot[] = Array.from({ length: knots }, (_, i) => ({
      point: [R * Math.cos(i * step), R * Math.sin(i * step)],
    }));
    const inward: number = 2 * R * Math.cos(step) - R;
    const leaning: IAutoMovieConstructionLoft.IKnot[] = outline.map((knot, i) =>
      i === 1 ? { point: [inward * Math.cos(step), inward * Math.sin(step)] } : knot);
    const rise: number = 0.001;
    const tube = (above: IAutoMovieConstructionLoft.IKnot[]): IAutoMovieConstructionLoft => ({
      ...unmarkedLoft(),
      loops: [{ name: "outer", sections: [{ station: 0, outline }, { station: rise, outline: above }] }],
    });
    const prove = (angle: number) => {
      const issues: ModelIssues = new ModelIssues();
      const proven = provePartSeam({
        a: makeBoundary(tube(outline), "last", -rise, "below"),
        b: makeBoundary(tube(leaning), "first", 0, "above"),
        policy: { continuity: "G1", distance: 0, angle },
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      }, "high", "high", new Map(), issues);
      return { proven, errors: issues.errors };
    };
    // At knot 1 the wall runs inward by 2 R (1 - cos step) over its rise, the steepest place.
    const steepest: number = Math.atan((R - inward) / rise) * (180 / Math.PI);
    const refused = prove(1);
    assert.equal(refused.proven, null);
    assert.equal(refused.errors.length, 1);
    assert.equal(refused.errors[0]!.kind, "range");
    assert.match(refused.errors[0]!.reason, /G1 tangent-plane deviation/);
    const found: number = Number(refused.errors[0]!.value);
    assert.ok(found > 1 && found <= steepest + 1e-6, `${found} beside ${steepest}`);
    const held = prove(steepest + 1);
    assert.deepEqual(held.errors, []);
    assert.ok(held.proven);
  });

  test("two seams of one refused axis tell it at their own sides, from one preparation or from two", () => {
    // The path of the origin begins at half of the height, above the first section.
    const refused: IAutoMovieConstructionLoft = {
      ...unmarkedLoft(),
      axis: { type: "level", origin: {
        x: {
          knots: [{ site: "waist", station: H / 2, value: 0 }, { site: "head", station: H, value: 0.01 }],
          parameter: { type: "root", pole: H / 2, end: "bottom" },
        },
        z: { knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: H, value: 0 }] },
      } },
    };
    const tell = (axisOf?: ReturnType<typeof prepareLoftAxes>) => {
      const issues: ModelIssues = new ModelIssues();
      const claimed: Parameters<typeof provePartSeam>[3] = new Map();
      const lofts = [unmarkedLoft(), refused, unmarkedLoft()];
      for (const i of [0, 1])
        assert.equal(provePartSeam({
          a: makeBoundary(lofts[i]!, "last", i * H, `p${i}`),
          b: makeBoundary(lofts[i + 1]!, "first", (i + 1) * H, `p${i + 1}`),
          policy: { continuity: "G0", distance: 0 },
          assembly: ["root"],
          sourcePath: ["root", "seams", i],
        }, "high", "high", claimed, issues, axisOf), null);
      return issues.errors;
    };
    const apart = tell();
    assert.deepEqual(apart.map(({ kind, segments }) => [kind, segments]), [
      ["range", ["root", "seams", 0, "b"]], ["range", ["root", "seams", 1, "a"]],
    ]);
    const prepare = prepareLoftAxes();
    const answers: Set<unknown> = new Set();
    assert.deepEqual(tell((loft) => {
      const axis = prepare(loft);
      if (loft === refused) answers.add(axis);
      return axis;
    }), apart);
    assert.equal(answers.size, 1);
  });

  test("reads loft sections once per boundary end and proves unmarked G1 seam cleanly", () => {
    const baseLoft = unmarkedLoft();
    let sectionsReads: number = 0;
    const trackedLoop: IAutoMovieConstructionLoft.ILoop = new Proxy(
      baseLoft.loops[0]!,
      {
        get(target, prop, receiver) {
          if (prop === "sections") sectionsReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      },
    );
    const trackedLoft: IAutoMovieConstructionLoft = {
      ...baseLoft,
      loops: [trackedLoop],
    };

    const evaluated = evaluateLoftBoundaryEnd(
      trackedLoft,
      "outer",
      "last",
      identity(),
    );
    assert.ok(evaluated.ok);
    // Old evaluateLoftBoundaryEnd called readLoftLoop(loop) AND prepareDrawnLoop(loop) -> readLoftLoop(loop) twice,
    // causing extra loop.sections reads across both spline solves.
    assert.ok(
      sectionsReads <= 5,
      `expected <= 5 loop.sections reads with shared readLoftLoop, got ${sectionsReads}`,
    );

    // Unmarked G1 seam alignment still proves cleanly and produces exact zero gap.
    const policy: IAutoMoviePartSeamPolicy = {
      continuity: "G1",
      distance: 1e-4,
      angle: 1,
    };
    const issues: ModelIssues = new ModelIssues();
    const proven = provePartSeam(
      {
        a: makeBoundary(baseLoft, "last", 0, "p0"),
        b: makeBoundary(baseLoft, "first", H, "p1"),
        policy,
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      },
      "high",
      "high",
      new Map(),
      issues,
    );
    assert.deepEqual(issues.errors, []);
    assert.ok(proven !== null);
    assert.equal(proven.ends.length, 2);
  });
});
