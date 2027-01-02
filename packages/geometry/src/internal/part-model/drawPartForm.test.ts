import type {
  IAutoMovieModelDrawing,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartAppearanceOptions } from "../../model/IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";

type Drawn = Parameters<typeof AutoMovieGeometryModel.drawForm>[0];

const leaf = (
  shape: IAutoMoviePartLeaf.Shape,
  drawing?: IAutoMovieModelDrawing["form"],
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: { shape, weight: { type: "density", kgPerM3: 700 } },
  ports: {},
  ...(drawing === undefined ? {} : { drawing }),
});

const cell: IAutoMoviePartLeaf.Shape = { type: "box", width: 0.2, height: 0.1, depth: 0.3 };
const eased = (inset: number): IAutoMovieModelDrawing["form"] => ({
  type: "bevel", width: 0.2, height: 0.1, depth: 0.3, inset,
});

/** Three equal blocks whose drawing stands by itself, and one whose drawing reads its cell. */
const row = (inset: number, turned: IAutoMoviePartLeaf.Shape): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "first",
  uses: {
    first: { part: leaf(cell, eased(inset)) },
    others: {
      part: leaf(cell, eased(inset)),
      copies: ["a", "b"].map((key, index) => ({ key, frame: { xyz: [1 + index, 0, 0], xyzw: [0, 0, 0, 1] } })),
    },
    cut: { part: leaf({ type: "tube", stations: [{ y: 0, outer: 0.1 }, { y: 0.1, outer: 0.1 }], segments: 6 }, { type: "truncate", share: 0.1 }), copies: [{ key: "a", frame: { xyz: [0, 1, 0], xyzw: [0, 0, 0, 1] } }] },
    wheel: { part: leaf(turned), copies: [{ key: "a", frame: { xyz: [0, 2, 0], xyzw: [0, 0, 0, 1] } }] },
  },
  joins: {},
});

/** Answer each input once and count what is asked and what is built. */
const keep = <Input, Output>(build: (input: Input) => Output) => {
  const kept: Map<string, readonly [Output, Output]> = new Map();
  const counts = { asked: 0, built: 0 };
  return {
    counts,
    kept,
    read: (input: Input): Output => {
      counts.asked += 1;
      const key: string = JSON.stringify(input);
      let found = kept.get(key);
      if (found === undefined) {
        counts.built += 1;
        const value: Output = build(input);
        kept.set(key, (found = [value, structuredClone(value)]));
      }
      return found[0];
    },
  };
};

test("a caller that keeps forms and drawings gets the same model, builds each once and has them unchanged", (): void => {
  const ring: IAutoMoviePartLeaf.Shape = { type: "tube", stations: [{ y: 0, outer: 0.2, inner: 0.1 }, { y: 0.1, outer: 0.2, inner: 0.1 }] };
  // The second case tells a wall that is thicker than its tube and a bevel wider than its block.
  const cases = [
    [0.01, ring, true],
    [0.2, { ...ring, stations: [{ y: 0, outer: 0.1, inner: 0.2 }, { y: 0.1, outer: 0.2, inner: 0.1 }] }, false],
  ] as const;
  for (const [inset, turned, sound] of cases) {
    const input: IAutoMovieGeometryPartInput = { id: "row", detail: "high", root: { part: row(inset, turned) } };
    const forms = keep(AutoMovieGeometryModel.buildForms);
    const drawings = keep<Parameters<NonNullable<IAutoMovieGeometryPartAppearanceOptions["drawingOf"]>>[0],
      ReturnType<typeof AutoMovieGeometryModel.drawForm>>(AutoMovieGeometryModel.drawForm);

    const plain = AutoMovieGeometryModel.assemblePart(input);
    const supplied = AutoMovieGeometryModel.assemblePart({ ...input, formsOf: forms.read });
    assert.equal(plain.success, sound);
    assert.deepEqual(supplied, plain);
    // All five occurrences remain. Each distinct form reaches the supplier once,
    // even when a later declaration repeats the first block in two places.
    assert.deepEqual(forms.counts, { asked: 3, built: 3 });

    assert.ok(plain.value !== null && supplied.value !== null);
    assert.equal(supplied.value.occurrences.length, 5);
    const blockIds = new Set(supplied.value.occurrences.flatMap(
      (occurrence) => occurrence.drawingForm?.type === "bevel" ? occurrence.partIds : [],
    ));
    const blocks = supplied.value.scene.parts.filter(({ id }) => blockIds.has(id));
    assert.equal(blocks.length, 3);
    assert.equal(new Set(blocks.map(({ geometry }) => geometry)).size, 1);
    const drawn = AutoMovieGeometryModel.realizePartAppearance(plain.value);
    const read = AutoMovieGeometryModel.realizePartAppearance(supplied.value, { drawingOf: drawings.read });
    assert.equal(drawn.success, sound);
    assert.deepEqual(read, drawn);
    // The mesh or failure is built once. Each occurrence applies its own path.
    assert.deepEqual(drawings.counts, { asked: 1, built: 1 });
    if (!sound) {
      assert.ok(!read.success);
      const paths = [
        ["root", "uses", "first", "drawing"],
        ["root", "uses", "others", "copies", 0, "drawing"],
        ["root", "uses", "others", "copies", 1, "drawing"],
      ];
      const expected = paths.flatMap((segments) => {
        const single = AutoMovieGeometryModel.drawForm({
          type: "bevel", width: 0.2, height: 0.1, depth: 0.3, inset,
        });
        assert.ok(!single.success && single.errors.length > 0);
        return single.errors.map((error) => ({ ...error, via: [{ segments }, ...(error.via ?? [])] }));
      });
      assert.deepEqual(read.errors.filter((error) => error.via?.[0]?.segments.at(-1) === "drawing"), expected);
    }

    for (const { kept } of [forms, drawings])
      for (const [value, before] of kept.values()) assert.deepEqual(value, before);
  }
});

test("an edited hole, taper or support builds its own form alone, and its return builds none", (): void => {
  const at = (x: number) => [{ key: "a", frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } }] as const;
  type State = readonly [hole: number, taper: number, foot: number];
  const input = ([hole, taper, foot]: State): IAutoMovieGeometryPartInput => ({
    id: "stand", root: { part: {
      type: "assembly", base: "plate", joins: {},
      uses: {
        plate: { part: leaf({ type: "extrusion", depth: 0.1,
          outer: [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.5 }],
          rectangularHoles: [{ x: 0, y: 0, width: 0.2, height: hole }] }) },
        spring: { copies: at(2), part: leaf({ type: "path", radius: 0.01, round: true, points: [{ x: 0, y: 0, z: 0 }],
          helix: { start: 0, turns: 2, radius: 0.1, rise: 0.4, segmentsPerTurn: 8, taper } }) },
        post: { copies: at(4), part: leaf({ type: "strut", radius: 0.02,
          from: { part: null, offset: { x: 0, y: foot, z: 0 } }, to: { part: null, offset: { x: 0, y: 1, z: 0 } } }) },
      },
    } },
  });
  const forms = keep(AutoMovieGeometryModel.buildForms);
  const masses: number[] = [];
  // Each state differs from the first in one shape. The last is the first again.
  const states: readonly (readonly [state: State, built: number])[] =
    [[[0.2, 1, 0], 3], [[0.4, 1, 0], 1], [[0.2, 0.5, 0], 1], [[0.2, 1, 0.3], 1], [[0.2, 1, 0], 0]];
  for (const [state, built] of states) {
    const before: number = forms.counts.built;
    const read = AutoMovieGeometryModel.assemblePart({ ...input(state), formsOf: forms.read });
    assert.equal(forms.counts.built - before, built, `${state}`);
    assert.ok(read.success);
    assert.deepEqual(read, AutoMovieGeometryModel.assemblePart(input(state)));
    masses.push(read.value.model.properties!.mass);
  }
  const [first, holed, tapered, shorter, back] = masses;
  // The hole grows by 0.2 m by 0.2 m through 0.1 m of a density of 700 kg/m3.
  assert.ok(Math.abs(first! - holed! - 700 * 0.2 * 0.2 * 0.1) < 1e-9);
  assert.ok(tapered! < first! && shorter! < first!);
  assert.equal(back, first);
  for (const [value, stored] of forms.kept.values()) assert.deepEqual(value, stored);
});

type Point = readonly [number, number, number];

const apart = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const size = (a: Point): number => Math.hypot(...a);

/** The mesh of a form without the triangles that a flat end holds. */
const wall = (form: Drawn, flat: (corners: readonly Point[]) => boolean = () => false) => {
  const drawn = AutoMovieGeometryModel.drawForm(form);
  assert.ok(drawn.success, JSON.stringify(drawn));
  const { positions, normals, indices } = drawn.value;
  assert.ok(normals !== null && indices !== null);
  const at = (values: ArrayLike<number>, i: number): Point => [values[3 * i]!, values[3 * i + 1]!, values[3 * i + 2]!];
  const triangles = Array.from({ length: indices.length / 3 }, (_, i) => [0, 1, 2].map((k) => ({
    point: at(positions, indices[3 * i + k]!), normal: at(normals, indices[3 * i + k]!),
  })));
  return { count: triangles.length, triangles: triangles.filter((corners) => !flat(corners.map(({ point }) => point))) };
};

/** Compare every face with the points at one distance from a centre line. */
const follows = (
  triangles: ReturnType<typeof wall>["triangles"], radius: number, centre: (point: Point) => Point,
): void => {
  let worst: number = 0;
  for (const corners of triangles) {
    for (const { point, normal } of corners) {
      const out: Point = apart(point, centre(point));
      const cosine: number = (out[0] * normal[0] + out[1] * normal[1] + out[2] * normal[2]) / size(out);
      // Two neighbouring faces turn by 20 degrees at most.
      assert.ok(cosine >= Math.cos(Math.PI / 9), `a normal leans by ${Math.acos(cosine)} radians`);
    }
    const [a, b, c] = corners.map(({ point }) => point);
    for (let i: number = 0; i <= 8; ++i)
      for (let j: number = 0; i + j <= 8; ++j) {
        const on = (axis: 0 | 1 | 2): number => (i * a![axis] + j * b![axis] + (8 - i - j) * c![axis]) / 8;
        const point: Point = [on(0), on(1), on(2)];
        worst = Math.max(worst, Math.abs(size(apart(point, centre(point))) - radius));
      }
  }
  assert.ok(worst <= DRAWN_DEVIATION, `a face lies ${worst} m off`);
};

/** The fewest equal edges of an arc that turn by 20 degrees at most and miss it by half of the deviation. */
const fewest = (radius: number, degrees: number, multiple: number): number => {
  let count: number = multiple;
  while (degrees / count > 20 || radius * (1 - Math.cos(degrees / count * Math.PI / 360)) > DRAWN_DEVIATION / 2)
    count += multiple;
  return count;
};

test("a bent tube lies within the deviation of its round at each size and in each reflection, with the fewest edges", (): void => {
  for (const k of [1 / 8, 1, 8])
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      const { count, triangles } = wall({
        type: "tube", start: { x: 0, y: 0, z: 0 }, radius: 0.02 * k, setback: 0.125 * k,
        runs: [{ toward: { x: sx, y: 0, z: 0 }, length: k }, { toward: { x: 0, y: sy, z: 0 }, length: 0.5 * k }],
      }, (corners) => corners.every(([x]) => Math.abs(x) <= 1e-12) ||
        corners.every(([, y]) => Math.abs(sy * y - 0.5 * k) <= 1e-12));
      follows(triangles, 0.02 * k, ([x, y]) => {
        const [a, b] = [sx * x, sy * y];
        if (a <= 0.875 * k) return [x, 0, 0];
        if (b >= 0.125 * k) return [sx * k, y, 0];
        // The bend turns about this place on a radius of 0.125.
        const [u, v] = [a - 0.875 * k, b - 0.125 * k];
        const share: number = 0.125 * k / Math.hypot(u, v);
        return [sx * (0.875 * k + share * u), sy * (0.125 * k + share * v), 0];
      });
      const round: number = fewest(0.02 * k, 360, 4);
      const steps: number = fewest(0.145 * k, 90, 1);
      // Each straight length is one row, and each end a fan.
      assert.equal(count, 2 * round * (steps + 2) + 2 * (round - 2));
      // Rows as close as in the bend, all along the tube.
      const rows: number = steps + Math.ceil(1.25 / (0.125 * Math.PI / 2 / steps));
      assert.ok(count < 2 * round * rows);
    }
});

test("a turned ring lies within the deviation although its section and its turn both miss their rounds", (): void => {
  for (const k of [1, 10]) {
    const { count, triangles } = wall({
      type: "revolve", profile: [{ center: { x: 0.3 * k, y: 0 }, radii: { x: 0.1 * k, y: 0.1 * k }, from: 0, to: 360 }],
    });
    follows(triangles, 0.1 * k, ([x, , z]) => {
      const share: number = 0.3 * k / Math.hypot(x, z);
      return [share * x, 0, share * z];
    });
    assert.equal(count, 2 * fewest(0.1 * k, 360, 4) * fewest(0.4 * k, 360, 4));
  }
});

test("a group draws the form that its bodies share once", (): void => {
  const block = () => {
    const counts = { reads: 0 };
    return { counts, form: { type: "bevel", width: 0.2, height: 0.1, depth: 0.3,
      get inset(): number { counts.reads += 1; return 0.01; } } as const };
  };
  const single = block();
  AutoMovieGeometryModel.drawForm(single.form);
  assert.ok(single.counts.reads > 0);
  for (const count of [8, 16]) {
    const shared = block();
    const own = Array.from({ length: count }, block);
    const group = (form: (i: number) => ReturnType<typeof block>["form"]) => AutoMovieGeometryModel.drawForm({
      type: "group", bodies: Array.from({ length: count }, (_, i) => ({ form: form(i), offset: { x: i } })),
    });
    assert.deepEqual(group(() => shared.form), group((i) => own[i]!.form));
    assert.equal(shared.counts.reads, single.counts.reads);
    assert.equal(own.reduce((sum, { counts }) => sum + counts.reads, 0), count * single.counts.reads);
  }
});

test("a drawing that is changed and set back equals a fresh one, with its warnings", (): void => {
  const bent = (radius: number): Drawn => ({
    type: "tube", start: { x: 0, y: 0, z: 0 }, radius, setback: 0.125,
    runs: [{ toward: { x: 1, y: 0, z: 0 }, length: 1 }, { toward: { x: 0, y: 1, z: 0 }, length: 0.5 }],
  });
  // The second point of this path repeats the first, which is told.
  const doubled = (half: number): Drawn => ({
    type: "sweep", sweep: {
      spine: { points: [0, 0, 1].map((z) => ({ x: 0, y: 0, z })), normal: { x: 1, y: 0, z: 0 } },
      stations: [{ at: 0, section: { type: "polygon", points: [[-1, -1], [1, -1], [1, 1], [-1, 1]]
        .map(([x, y]) => ({ x: x! * half, y: y! * half })) } }],
    },
  });
  for (const [make, warnings] of [[bent, 0], [doubled, 1]] as const) {
    const form: Drawn = make(0.02);
    const before = structuredClone(form);
    const first = AutoMovieGeometryModel.drawForm(form);
    assert.ok(first.success);
    assert.equal(first.warnings?.length ?? 0, warnings);
    const kept = structuredClone(first);
    assert.notDeepEqual(AutoMovieGeometryModel.drawForm(make(0.03)), kept);
    assert.deepEqual(AutoMovieGeometryModel.drawForm(form), kept);
    assert.deepEqual(AutoMovieGeometryModel.drawForm(make(0.02)), kept);
    assert.deepEqual([first, form], [kept, before]);
  }
});

test("a refusal names its place in the form, alone and in a group of groups", (): void => {
  // The axis is read over a root that begins at its pole, 0.2 m above the first section.
  const post = (pole: number): Drawn => ({
    type: "loft", name: "post",
    axis: { type: "level", origin: {
      x: { knots: [0.2, 1].map((station) => ({ site: `x.${station}`, station, value: 0 })), parameter: { type: "root", end: "bottom", pole } },
      z: { knots: [0, 1].map((station) => ({ site: `z.${station}`, station, value: 0 })) },
    } },
    loops: [{ name: "skin", sections: [0, 1].map((station) => ({ station,
      outline: ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([x, y]) => ({ point: [x / 10, y / 10], corner: true })) })) }],
  });
  const block = (inset: number): Drawn => ({ type: "bevel", width: 0.2, height: 0.1, depth: 0.3, inset });
  const cases: readonly (readonly [form: Drawn, place: readonly (string | number)[], reason: RegExp])[] = [
    [post(0.2), ["axis", "origin", "x", "parameter"], /level origin x/],
    [block(0.2), [], /inset/],
  ];
  for (const [form, place, reason] of cases) {
    const inner: Drawn = { type: "group", bodies: [{ form }] };
    for (const [drawn, before] of [
      [form, []],
      [{ type: "group", bodies: [{ form: block(0.01) }, { form }] }, ["bodies", 1, "form"]],
      [{ type: "group", bodies: [{ form: inner }] }, ["bodies", 0, "form", "bodies", 0, "form"]],
    ] satisfies [Drawn, (string | number)[]][]) {
      const result = AutoMovieGeometryModel.drawForm(drawn);
      assert.ok(!result.success);
      assert.ok(result.errors.length > 0);
      for (const { kind, segments, reason: told } of result.errors) {
        assert.equal(kind, "range");
        assert.deepEqual(segments, [...before, ...place]);
        assert.match(told, reason);
      }
    }
  }
  // Through an assembly the finding keeps the path of the part as well.
  const part = AutoMovieGeometryModel.assemblePart({ id: "post", root: { part: leaf(cell, { type: "group", bodies: [{ form: block(0.01) }, { form: block(0.2) }] }) } });
  assert.ok(part.success);
  assert.ok(AutoMovieGeometryModel.realizePartAppearance(part.value, { detail: "low" }).success);
  const shown = AutoMovieGeometryModel.realizePartAppearance(part.value, { detail: "high" });
  assert.ok(!shown.success);
  assert.deepEqual(shown.errors.map(({ via, segments }) => [via, segments]), [
    [[{ segments: ["root", "drawing"] }, { segments: [] }], ["bodies", 1, "form"]],
  ]);
});

test("a space reads the forms that its caller supplies", (): void => {
  const forms = keep(AutoMovieGeometryModel.buildForms);
  const made = AutoMovieGeometryModel.resolvePartSpace({
    space: {
      type: "space",
      id: "room",
      places: [{ name: "block", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: leaf(cell) } }],
    },
    formsOf: forms.read,
  });
  assert.ok(made.success, JSON.stringify(made));
  assert.deepEqual(forms.counts, { asked: 1, built: 1 });
});
