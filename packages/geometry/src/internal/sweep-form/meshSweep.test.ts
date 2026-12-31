import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieSweep,
  IAutoMovieSweepSection,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { meshSweep } from "./meshSweep";
import { prepareSweep } from "./prepareSweep";
import { prepareSweepSpine } from "./prepareSweepSpine";

/** A 2 m square section in metres. */
const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

const place = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

function round(radius: number): IAutoMovieSweepSection {
  return {
    type: "superellipse", right: radius, left: radius, up: radius, down: radius,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
  };
}

function sweep(
  section: IAutoMovieSweepSection,
  points: IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  more: Partial<IAutoMovieSweep> = {},
): IAutoMovieSweep {
  return { spine: { points, normal }, stations: [{ at: 0, section }], ...more };
}

function polygon(size: number): IAutoMovieSweepSection {
  return { type: "polygon", points: square.map(({ x, y }) => ({ x: x * size, y: y * size })) };
}

function drawn(props: IAutoMovieMeshSweep.IProps): IAutoMovieMesh {
  const result = meshSweep(props);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function corners(mesh: IAutoMovieMesh): IAutoMovieVector3[] {
  return Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
    place(mesh.positions[3 * i]!, mesh.positions[3 * i + 1]!, mesh.positions[3 * i + 2]!));
}

/** Enclosed volume by the divergence theorem: the sum of each triangle's origin tetrahedron. */
function volume(mesh: IAutoMovieMesh): number {
  const points: IAutoMovieVector3[] = corners(mesh);
  let sum: number = 0;
  for (let k: number = 0; k < mesh.indices!.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((i) => points[mesh.indices![k + i]!]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    sum += a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x);
  }
  return sum / 6;
}

const near = (a: number, b: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} against ${b}`);

describe("meshSweep", () => {
  test("a group repeats duplicate spine findings for each use of one form", () => {
    const a = place(0, 0, 0);
    const form = { type: "sweep" as const, sweep: sweep(polygon(0.02), [a, a, place(0, 0, 1)], place(1, 0, 0)) };
    const result = AutoMovieGeometryModel.drawForm({
      type: "group", bodies: [{ form }, { form, offset: { x: 1 } }],
    });
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ segments }) => segments),
      [0, 1].map((i) => ["bodies", i, "form", "sweep", "spine", "points", 1]));
  });

  test("drawForm rejects proportional station axes before normalization", () => {
    for (const factor of [5, -5]) {
      const result = AutoMovieGeometryModel.drawForm({
        type: "sweep",
        sweep: {
          spine: { normal: place(1, 0, 0), points: [place(0, 0, 0), place(0, 0, 4)] },
          stations: [{ at: 0.3, section: polygon(0.02), rotation: {
            axes: [place(1, 1, 5), place(factor, factor, 5 * factor)],
          } }],
        },
      });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
        ["range", ["sweep", "stations", 0, "rotation", "axes"]],
      ]);
    }
  });

  test("station axes retain a representable plane one ulp away from collinearity", () => {
    for (const factor of [1, 2 ** 600, 2 ** -600]) {
      const a = place(factor, factor, 7 * factor);
      const b = place(factor, factor, (7 + 4 * Number.EPSILON) * factor);
      const result = prepareSweep({ sweep: {
        spine: { normal: place(1, 0, 0), points: [place(0, 0, 0), place(0, 0, 4)] },
        stations: [{ at: 0, section: polygon(0.01), rotation: { axes: [a, b] } }],
      } });
      assert.ok(result.success);
      const frame = result.value.place(0).frame;
      near(frame.normal.x, Math.SQRT1_2);
      near(frame.normal.y, -Math.SQRT1_2);
      near(frame.normal.z, 0);
      near(frame.x.z, 7 / Math.sqrt(51));
    }
  });

  test("uneven stations interpolate normalized relative turns on each local interval", () => {
    const section = polygon(0.05);
    const result = prepareSweep({ sweep: {
      orientation: "fixed",
      spine: { normal: place(1, 0, 0), points: [place(0, 0, 0), place(0, 0, 4)] },
      stations: [
        { at: 0.1, section },
        { at: 0.3, section, rotation: { axes: [place(-1, Math.sqrt(3), 0), place(-1, 0, 0)] } },
        { at: 0.9, section, rotation: { x: 0, y: 0, z: 0, w: -1 } },
      ],
    } });
    assert.ok(result.success);
    for (const [at, share] of [[0, 0], [0.15, 0.25], [0.3, 1], [0.45, 0.75], [1, 0]] as const) {
      const angle = 2 * Math.atan2(Math.sqrt(3) * share, 2 - share);
      const { x } = result.value.place(at).frame;
      near(x.x, Math.cos(angle));
      near(x.y, Math.sin(angle));
    }
  });

  for (const corners of ["round", "mitred"] as const)
    test(`reports duplicate spine points at the authored spine index after an arc (${corners})`, () => {
      const arc = { center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 90, to: 0, segments: 3 };
      const stations = [{ at: 0, section: polygon(0.01) }, { at: 0.3, section: polygon(0.02) }];
      const spine = { corners, normal: place(0, 0, 1), points: [arc, place(1, 0, 0), place(1, -1, 0)] };
      const result = meshSweep({ sweep: { spine, stations } });
      assert.ok(result.success);
      assert.deepEqual(result.warnings?.map(({ path }) => path), ["$input.spine.points[1]"]);
      const draw = AutoMovieGeometryModel.drawForm({ type: "sweep", sweep: { spine, stations } });
      assert.ok(draw.success);
      assert.deepEqual(draw.warnings?.map(({ segments }) => segments), [["sweep", "spine", "points", 1]]);
    });

  test("an elliptic spine expands before round or mitred transport of variable sections", () => {
    const arc = { center: { x: 1, y: 0 }, radii: { x: 2, y: 1 }, from: 180, to: 0, segments: 2 };
    const normal = place(0, 0, 1);
    for (const corners of ["round", "mitred"] as const) {
      const draw = (points: IAutoMovieSweep["spine"]["points"]) => meshSweep({
        sweep: {
          spine: { normal, corners, points },
          stations: [{ at: 0, section: round(0.03) }, { at: 1, section: round(0.08) }],
        },
        caps: false,
      });
      const explicit = draw([place(-1, 0, 0), place(1, 1, 0), place(3, 0, 0)]);
      assert.ok(explicit.success);
      const expanded = draw([arc]);
      assert.ok(expanded.success);
      assert.deepEqual(expanded, explicit);
      const invalid = draw([place(0, 0, 0), { ...arc, to: 180 }]);
      assert.ok(!invalid.success);
      assert.deepEqual(invalid.errors.map(({ path }) => path), ["$input.spine.points[1]"]);
    }
  });

  test("sweep station axes remove the longitudinal component of Y and reject missing planes", () => {
    const draw = (rotation: NonNullable<IAutoMovieSweep.IStation["rotation"]>) => prepareSweep({
      sweep: {
        spine: { normal: place(1, 0, 0), points: [place(0, 0, 0), place(0, 0, 4)] },
        stations: [{ at: 0, section: { type: "polygon", points: square }, rotation }],
      },
    });
    const expected = draw({ x: 0, y: 0, z: 1, w: 0 });
    assert.ok(expected.success);
    const byAxes = draw({ axes: [place(-2, 0, 0), place(1, -3, 0)] });
    assert.ok(byAxes.success);
    for (const at of [0, 0.5, 1])
      assert.deepEqual(byAxes.value.place(at).frame, expected.value.place(at).frame);
    for (const y of [place(0, 0, 0), place(2, 0, 0)]) {
      const invalid = draw({ axes: [place(1, 0, 0), y] });
      assert.ok(!invalid.success);
      assert.deepEqual(invalid.errors.map(({ path }) => path), ["$input.sweep.stations[0].rotation.axes"]);
    }
  });

  test("draws a ring of a circle on a circle within the stated deviation", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 33 }, (_, k) =>
      place(Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32), 0));
    const mesh = drawn({
      sweep: sweep(round(0.1), points, place(0, 0, 1), {
        spine: { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } },
      }),
      deviation: 1e-4, caps: false, shading: "smooth",
    });
    const off = ({ x, y, z }: IAutoMovieVector3): number => Math.abs(Math.hypot(Math.hypot(x, y) - 1, z) - 0.1);
    const at: IAutoMovieVector3[] = corners(mesh);
    let worst: number = Math.max(...at.map(off));
    for (let k: number = 0; k < mesh.indices!.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((i) => at[mesh.indices![k + i]!]!) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      worst = Math.max(worst, off(place((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)));
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const)
        worst = Math.max(worst, off(place((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)));
    }
    assert.ok(worst <= 1e-4, `${worst}`);
  });

  test("encloses the section times the spine length, less its hole", () => {
    const up: IAutoMovieVector3[] = [place(0, 0, 0), place(0, 2, 0)];
    near(volume(drawn({ sweep: sweep(polygon(1), up, place(1, 0, 0)) })), 8);
    const pipe: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      stations: [{ at: 0, section: polygon(1), holes: [polygon(0.5)] }],
    });
    // 4 m² less 1 m² over 2 m.
    near(volume(drawn({ sweep: pipe })), 6);
  });

  test("runs straight between sections, and a scale swells a rim", () => {
    const up: IAutoMovieVector3[] = [place(0, 0, 0), place(0, 0, 1)];
    const waist: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      stations: [{ at: 0, section: polygon(1) }, { at: 0.5, section: polygon(0.5) }, { at: 1, section: polygon(1) }],
    });
    // Two frustums: h / 3 (A + B + √(A B)) with 4 m² and 1 m² over half a metre.
    near(volume(drawn({ sweep: waist })), 2 * (0.5 / 3) * (4 + 1 + 2));
    const rim: IAutoMovieSweep = sweep(polygon(1), up, place(1, 0, 0), {
      scale: [{ at: 0, value: 1 }, { at: 0.9, value: 1 }, { at: 1, value: 1.2 }],
    });
    near(Math.max(...corners(drawn({ sweep: rim })).map(({ x }) => x)), 1.2);
    near(volume(drawn({ sweep: rim })), 0.9 * 4 + (0.1 / 3) * (4 + 5.76 + 4.8));
  });

  test("mitres the corners of a rail and keeps its whole section", () => {
    const points: IAutoMovieVector3[] = [place(0, 0, 0), place(3, 0, 0), place(3, 2, 0)];
    const rail: IAutoMovieSweep = sweep(polygon(0.1), points, place(0, 0, 1), {
      spine: { points, normal: place(0, 0, 1), corners: "mitred" },
    });
    const mesh = drawn({ sweep: rail });
    // Mitred lengths balance outside and inside, so the volume is the section times 5 m.
    near(volume(mesh), 0.04 * 5);
    const corner: IAutoMovieVector3[] = corners(mesh).filter(({ x, y }) => x > 2.5 && y < 0.5);
    for (const { x, y } of corner) near(x - 3, -y);
  });

  test("hands a tail to its joints from root to tip", () => {
    const names: string[] = Array.from({ length: 20 }, (_, k) => `tail${k}`);
    const mesh = drawn({
      sweep: sweep(round(0.05), Array.from({ length: 20 }, (_, k) => place(0, 0, 0.05 * k)), place(1, 0, 0), {
        scale: [{ at: 0, value: 1 }, { at: 1, value: 0.2 }],
      }),
      joints: { names, stations: names.map((_, k) => ({ at: k / 19, weights: names.map((__, j) => (j === k ? 1 : 0)) })) },
    });
    const { influences = 4, joints, boneIndices, weights } = mesh.skin!;
    assert.deepEqual(joints, names);
    for (const [i, { z }] of corners(mesh).entries()) {
      const own: number[] = Array.from({ length: influences }, (_, s) => weights[i * influences + s]!);
      near(own.reduce((a, b) => a + b, 0), 1);
      const joint: number = own.reduce((sum, w, s) => sum + w * boneIndices[i * influences + s]!, 0);
      near(joint, z / 0.05, 1e-9);
    }
  });

  test("draws a bend tighter than its section and names the place and the size that fits", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 17 }, (_, k) =>
      place(0.1 * Math.cos((k * Math.PI) / 16), 0.1 * Math.sin((k * Math.PI) / 16), 0));
    const spine = { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } };
    const bent = (radius: number): ReturnType<typeof meshSweep> =>
      meshSweep({ sweep: sweep(round(radius), points, place(0, 0, 1), { spine }) });
    assert.ok(bent(0.095).success);
    const folded = bent(0.2);
    assert.ok(!folded.success && folded.value);
    const { path, value, reason } = folded.errors[0]!;
    assert.equal(path, "$input.sweep.spine");
    assert.ok(typeof value === "number" && value >= 0 && value < 1);
    // A section of 0.2 m on a bend of 0.1 m fits at half of its size.
    near(Number(/where ([\d.]+) of its size fits/.exec(reason)![1]), 0.5, 0.01);
  });

  /** Section axes at the start of the path, with X cross Y as the normal. */
  const turned = (x: IAutoMovieVector3, y: IAutoMovieVector3, size: number = 0.1): Partial<IAutoMovieSweep> => ({
    stations: [{ at: 0, section: polygon(size), rotation: { axes: [x, y] } }],
  });

  test("tells where a fixed section moves within its plane or back through it, and gives a model form no drawing", () => {
    for (const [points, corners, at, warned] of [
      // The second length lies in the section plane and starts after one of two metres.
      [[place(0, 0, 0), place(0, 0, 1), place(1, 0, 1)], "mitred", 1 / 2, undefined],
      // Lengths of 2, √2 and 2 metres. The section faces along the first two and back on the third.
      [[place(0, 0, 0), place(0, 0, 2), place(1, 0, 3), place(1, 0, 1)], "mitred", (2 + Math.SQRT2) / (4 + Math.SQRT2), undefined],
      [[place(0, 0, 0), place(0, 0, 3), place(0, 0, 1)], "round", 3 / 5, ["$input.spine.points[1]"]],
    ] as const) {
      const form: IAutoMovieSweep = {
        orientation: "fixed",
        spine: { points: [...points], normal: place(1, 0, 0), corners },
        stations: [{ at: 0, section: polygon(0.1) }],
      };
      const result = meshSweep({ sweep: form });
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ path }) => path), ["$input.sweep.orientation"]);
      near(result.errors[0]!.value as number, at);
      assert.deepEqual(result.warnings?.map(({ path }) => path), warned);
      const drawing = AutoMovieGeometryModel.drawForm({ type: "sweep", sweep: form });
      assert.ok(!drawing.success);
      assert.equal(drawing.value, null);
      assert.deepEqual(drawing.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["sweep", "orientation"]]]);
      near(drawing.errors[0]!.value as number, at);
    }
  });

  test("tells station axes that lie along the spine or face back, and gives a model form no drawing", () => {
    const up: IAutoMovieVector3[] = [place(0, 0, 0), place(0, 0, 1)];
    // X cross Y is -Y and -Z, while the path runs along +Z.
    for (const y of [place(0, 0, 1), place(0, -1, 0)]) {
      const form: IAutoMovieSweep = sweep(polygon(0.1), up, place(1, 0, 0), turned(place(1, 0, 0), y));
      const result = meshSweep({ sweep: form });
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.sweep.stations", 0]]);
      const drawing = AutoMovieGeometryModel.drawForm({ type: "sweep", sweep: form });
      assert.ok(!drawing.success);
      assert.equal(drawing.value, null);
      assert.deepEqual(drawing.errors.map(({ kind, segments, value }) => [kind, segments, value]), [["range", ["sweep", "stations"], 0]]);
    }
  });

  test("tells a section that faces back before a bend too tight for it", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 17 }, (_, k) =>
      place(0.1 * Math.cos((k * Math.PI) / 16), 0.1 * Math.sin((k * Math.PI) / 16), 0));
    const spine = { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } };
    // The path starts along +Y, and Z cross -X is -Y.
    const result = meshSweep({ sweep: { spine, stations: [
      { at: 0, section: round(0.2), rotation: { axes: [place(0, 0, 1), place(-1, 0, 0)] } },
    ] } });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.sweep.stations", "$input.sweep.spine"]);
  });

  test("draws fixed and turned sections that keep facing along the spine", () => {
    // A slant of 45 degrees leaves its cosine of the 0.04 m² across a path of 1 m.
    const slant: IAutoMovieSweep = sweep(polygon(0.1), [place(0, 0, 0), place(0, 0, 1)], place(1, 0, 0),
      turned(place(1, 0, 0), place(0, 1, -1)));
    near(volume(drawn({ sweep: slant })), 0.04 * Math.SQRT1_2);
    // A fixed section of 0.04 m² rises by 2 m, however far it moves aside.
    const rising: IAutoMovieSweep = sweep(polygon(0.1), [], place(1, 0, 0), {
      orientation: "fixed",
      spine: { points: [place(0, 0, 0), place(0, 0, 1), place(1, 0, 2)], normal: place(1, 0, 0), corners: "mitred" },
    });
    const mesh: IAutoMovieMesh = drawn({ sweep: rising });
    near(volume(mesh), 0.04 * 2);
    // Every ring stays in its own horizontal plane, the one at the corner too.
    for (const { z } of corners(mesh)) near(z, Math.round(z));
    for (const form of [slant, rising])
      assert.ok(AutoMovieGeometryModel.drawForm({ type: "sweep", sweep: form }).success);
    // A turn within the plane goes back with a carried section.
    const back = meshSweep({ sweep: sweep(polygon(0.1), [place(0, 0, 0), place(0, 0, 3), place(0, 0, 1)], place(1, 0, 0),
      turned(place(0, 1, 0), place(-1, 0, 0))) });
    assert.ok(back.success, JSON.stringify(back));
  });

  test("lets chosen rows span a half circle of a carried section", () => {
    const points: IAutoMovieVector3[] = Array.from({ length: 33 }, (_, k) =>
      place(Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32), 0));
    // Both planes hold the diameter from one ring to the other.
    drawn({ rows: [0, 1], sweep: sweep(round(0.1), points, place(0, 0, 1), {
      spine: { points, normal: place(0, 0, 1), tangents: { start: place(0, 1, 0), end: place(0, -1, 0) } },
    }) });
  });

  test("mitres a slanted section in the plane that halves the turn", () => {
    const points: IAutoMovieVector3[] = [place(0, 0, 0), place(3, 0, 0), place(3, 2, 0)];
    const mesh = drawn({ sweep: sweep(polygon(0.1), [], place(0, 0, 1), {
      spine: { points, normal: place(0, 0, 1), corners: "mitred" },
      // Z cross (-1, -1, 0) is (1, -1, 0), at 45 degrees to the path.
      ...turned(place(0, 0, 1), place(-1, -1, 0)),
    }) });
    // The cosine of the slant leaves its share of 0.04 m² across the 5 m of the centre line.
    near(volume(mesh), 0.04 * Math.SQRT1_2 * 5);
    const corner: IAutoMovieVector3[] = corners(mesh).filter(({ x, y }) => x > 2.5 && y < 0.5);
    assert.ok(corner.length > 0);
    for (const { x, y } of corner) {
      near(x - 3, -y);
      // The walls of the first length stand where the slanted section puts them.
      near(Math.abs(y), 0.1 * Math.SQRT1_2);
    }
  });

  test("runs its texture in metres along the spine and rebuilds alike", () => {
    const props: IAutoMovieMeshSweep.IProps = { sweep: sweep(polygon(0.1), [place(0, 0, 0), place(2, 0, 0), place(2, 2, 0)], place(0, 0, 1)) };
    assert.deepEqual(drawn(props), drawn(props));
    const mesh = drawn({ sweep: sweep(polygon(0.5), [place(0, 0, 0), place(0, 0, 3)], place(1, 0, 0)) });
    assert.equal(mesh.uvs!.length, (mesh.positions.length / 3) * 2);
    near(Math.max(...Array.from(mesh.uvs!).filter((_, i) => i % 2 === 1)), 3);
  });

  test("draws a path that turns back and one with a doubled point, and tells the point", () => {
    for (const [heights, at] of [[[0, 3, 1], 1], [[0, 1, 1, 3], 2]] as const) {
      const result = meshSweep({ sweep: sweep(polygon(1), heights.map((z) => place(0, 0, z)), place(1, 0, 0)) });
      assert.ok(result.value);
      assert.deepEqual(result.warnings?.map(({ path }) => path), [`$input.spine.points[${at}]`]);
    }
  });

  test("refuses what gives no form at its own place", () => {
    const base: IAutoMovieSweep = sweep(polygon(1), [place(0, 0, 0), place(0, 0, 1)], place(1, 0, 0));
    for (const [props, path, reason] of [
      [{ sweep: { ...base, spine: { ...base.spine, points: [place(0, 0, 0)] } } }, "$input.spine.points", /at least two points/],
      [{ sweep: { ...base, spine: { ...base.spine, points: [place(0, 0, 0), place(0, 0, 0)] } } }, "$input.spine.points", /all coincide/],
      [{ sweep: base, rows: [0, 0.5] }, "$input.rows", /must run from 0 to 1/],
      [{ sweep: base, rows: [0, 0.5, 0.5, 1] }, "$input.rows[2]", /row 2 must follow row 1/],
      [{ sweep: base, columns: 2 }, "$input.columns", /at least 3/],
      [{ sweep: { ...base, stations: [] } }, "$input.sweep.stations", /at least one station/],
      [{ sweep: { ...base, scale: [{ at: 0, value: 1 }, { at: 1, value: 0 }] } }, "$input.sweep.scale", /values must be positive/],
      [{ sweep: { ...base, stations: [...base.stations, { at: 0, section: polygon(1) }] } }, "$input.sweep.stations[1].at", /does not follow/],
      [{ sweep: { ...base, stations: [...base.stations, { at: 1, section: round(1) }] } }, "$input.sweep.stations", /polygon of 4 corners/],
      [{ sweep: { ...base, stations: [{ at: 0, section: { type: "polygon", points: square.slice(0, 2) } }] } }, "$input.sweep.stations", /at least three points/],
    ] satisfies [IAutoMovieMeshSweep.IProps, string, RegExp][]) {
      const result = meshSweep(props);
      assert.ok(!result.success && result.value === null);
      assert.equal(result.errors[0]!.path, path);
      assert.match(result.errors[0]!.reason, reason);
    }
  });

  test("prepareSweepSpine builds a mitred spine in one mitreRings pass and locates next via binary search", () => {
    const raw: IAutoMovieVector3[] = Array.from({ length: 64 }, (_, k) =>
      place(k * 0.5, (k % 2) * 0.2, 0),
    );
    let pointReads: number = 0;
    const points: IAutoMovieVector3[] = new Proxy(raw, {
      get: (target, key) => {
        if (typeof key === "string" && key !== "length" && /^\d+$/.test(key)) ++pointReads;
        return Reflect.get(target, key, target) as unknown;
      },
    });
    const prepared = prepareSweepSpine({ points, normal: place(0, 0, 1), corners: "mitred" });
    assert.ok(prepared.success);
    assert.equal(prepared.value.points.length, 64);
    assert.ok(prepared.value.next(prepared.value.points[32]!) !== null);
    assert.equal(prepared.value.next(prepared.value.points[0]!), null);
    assert.equal(prepared.value.next(prepared.value.points[63]!), null);
    // Pre-fix ran mitreRings twice over all 64 points (1012 element reads).
    assert.ok(pointReads <= 600, `expected <= 600 spine.points reads in single mitreRings pass, got ${pointReads}`);
  });
});
