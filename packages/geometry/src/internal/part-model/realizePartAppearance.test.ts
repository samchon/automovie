import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelShapeStrut,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { rotateVector } from "../rotation/quaternion";

const axis = {
  type: "strut",
  from: { part: null, offset: { x: 1, y: 2, z: 3 } },
  to: { part: null, offset: { x: 4, y: 6, z: 3 } },
} as const;

// Read the published drawing in the original span's axes after reversing the use transform.
function draw(
  shape: IAutoMovieModelShapeStrut,
  drawing: NonNullable<IAutoMoviePartLeaf["drawing"]>,
  factor = 1,
  mirror?: "y",
) {
  const result = AutoMovieGeometryModel.assemblePart({
    id: "bar", detail: "high",
    root: {
      scale: factor, mirror,
      part: {
        type: "leaf", ports: {},
        element: { shape, color: "#888888", roughness: 0.4, weight: { type: "measured", kg: 1 } },
        drawing,
      },
    },
  });
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  const base = result.value.scene.parts[0]!;
  const appearance = AutoMovieGeometryModel.realizePartAppearance(result.value);
  assert.ok(appearance.success, JSON.stringify(appearance.success || appearance.errors));
  assert.deepEqual(appearance.warnings ?? [], []);
  const part = appearance.value.parts[0]!;
  assert.ok(part.geometry.type === "mesh" && part.transform);
  const { positions } = part.geometry.mesh;
  const { translation, rotation } = part.transform;
  const points: { along: number; across: number; depth: number; radius: number }[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const point = rotateVector(rotation, { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! });
    const x = (point.x + translation.x) / factor - 1;
    const y = (point.y + translation.y) / (mirror ? -factor : factor) - 2;
    const across = (point.z + translation.z) / factor - 3;
    const depth = 0.8 * x - 0.6 * y;
    points.push({ along: 0.6 * x + 0.8 * y, across, depth, radius: Math.sqrt(across * across + depth * depth) });
  }
  assert.ok(points.length > 0);
  assert.deepEqual(part.transform, base.transform);
  assert.equal(result.value.scene.parts[0], base);
  return points;
}

test("places a rectangular strut finish along its trimmed section axes", () => {
  const points = draw({
    ...axis, section: { width: 0.4, depth: 0.2, across: { x: 0, y: 0, z: 1 } }, rim: "both",
  }, { type: "finish", bodies: [{ form: { type: "block", edge: 0.01, cut: true } }] }, 2, "y");
  assert.ok(nclose(Math.max(...points.map((p) => p.across)), 0.2, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.depth)), 0.1, 1e-12));
  assert.ok(nclose(Math.min(...points.map((p) => p.along)), 0.075, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.along)), 4.925, 1e-12));
});

test("keeps a tapered strut bore and the extended rim in a mirrored wall finish", () => {
  const points = draw({ ...axis, wall: {
    from: { outer: 0.2, inner: 0.15 }, to: { outer: 0.1, inner: 0.06 },
    overlap: { normal: { x: 0, y: 1, z: 0 }, depth: 0.05 },
  } }, { type: "finish", bodies: [{ form: {
    type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
  } }] }, 2, "y");
  for (const [end, inner, outer] of [[-0.2, 0.15, 0.2], [5, 0.06, 0.1]] as const) {
    const rim = points.filter((p) => nclose(p.along, end, 1e-12)).map((p) => p.radius);
    assert.ok(rim.length > 0);
    assert.ok(nclose(Math.min(...rim), inner, 1e-12));
    assert.ok(nclose(Math.max(...rim), outer, 1e-12));
  }
});

/** A leaf of 1 kg on its own frame that is drawn by one finish body. */
const finished = (
  shape: IAutoMoviePartLeaf["element"]["shape"],
  body: IAutoMovieModelDrawingFinish.IBody,
  extra: Pick<IAutoMoviePartLeaf, "layers" | "form"> = {},
): IAutoMoviePartLeaf => ({
  type: "leaf",
  ports: { seat: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  element: { shape, color: "#888888", roughness: 0.4, weight: { type: "measured", kg: 1 } },
  drawing: { type: "finish", bodies: [body] },
  ...extra,
});

const bar = { type: "box", width: 0.4, height: 0.2, depth: 0.2 } as const;
const pipe: IAutoMoviePartLeaf["element"]["shape"] = { type: "tube", stations: [
  { y: -0.1, outer: 0.1, inner: 0.08 }, { y: 0.1, outer: 0.1, inner: 0.08 },
] };
/** The whole wall of a round part, from its bore to its outside. */
const lining: IAutoMovieModelDrawingFinish.IBody = { form: {
  type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
} };

test("a finish grows and turns over with its part, its metres and its wall too", () => {
  const across = (points: readonly number[]): number[] => points.filter((_, i) => i % 3 === 0);
  const sizes = (points: readonly number[]): number[] => across(points).map(Math.abs);
  const radii = (points: readonly number[]): number[] =>
    across(points).map((x, i) => Math.hypot(x, points[3 * i + 2]!));
  // Each part with what is read of its drawing, and the least and the greatest value of that.
  const cases = [
    // An edge of 10 mm is cut from half the width of 200 mm.
    ["edge in metres", finished(bar, { form: { type: "block", edge: 0.01, cut: true } }), sizes, [0.19, 0.2]],
    // Half of the wall of 40 mm is one unit, and the edge takes half of a unit.
    ["edge in the wall of an extrusion", finished({
      type: "extrusion", depth: 0.6, wall: { thickness: 0.04 },
      outer: [{ x: -0.2, y: -0.1 }, { x: 0.2, y: -0.1 }, { x: 0.2, y: 0.1 }, { x: -0.2, y: 0.1 }],
    }, { form: { type: "block", unit: "wall", edge: 0.5, cut: true } }), sizes, [0.19, 0.2]],
    ["wall of a tube", finished(pipe, lining), radii, [0.08, 0.1]],
    // The cover of 20 mm lies round the tube and leaves its bore open.
    ["wall of a covered tube", finished(pipe, lining, {
      layers: [{ type: "cover", order: 1, thickness: 0.02, substance: "rubber" }],
    }), radii, [0.08, 0.12]],
    // The body stands off the middle, so its reflection stands on the other side.
    ["body on one side", finished(bar, {
      at: { x: 0.5 }, size: { x: 0.25 }, form: { type: "block", edge: 0.01, cut: true },
    }), across, [0.05, 0.15]],
  ] as const;
  for (const [name, part, read, [least, most]] of cases)
    for (const scale of [1, 2, 0.5])
      for (const mirror of [undefined, "x"] as const) {
        const made = AutoMovieGeometryModel.assemblePart({
          id: "trim", detail: "high", root: { part, scale, ...(mirror && { mirror }) },
        });
        assert.ok(made.success, JSON.stringify(made.success || made.errors));
        const shown = AutoMovieGeometryModel.realizePartAppearance(made.value);
        assert.ok(shown.success, JSON.stringify(shown.success || shown.errors));
        const { geometry } = shown.value.parts[0]!;
        assert.ok(geometry.type === "mesh");
        const values = read(Array.from(geometry.mesh.positions));
        const expected = mirror && read === across ? [-most, -least] : [least, most];
        for (const [value, wanted] of [
          [Math.min(...values), expected[0]!], [Math.max(...values), expected[1]!],
        ] as const)
          assert.ok(nclose(value, scale * wanted, 1e-12), `${name} at ${scale} ${mirror}: ${value}`);
      }
});

test("occurrences alike in drawing, reflection and scale share one placed mesh", () => {
  const part = finished(bar, { form: { type: "block", edge: 0.01, cut: true } });
  for (const [scale, mirror] of [[2, undefined], [1, "x"], [0.5, "x"]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "pair", detail: "high", root: {
      scale, ...(mirror && { mirror }),
      part: {
        type: "assembly", base: "a",
        uses: { a: { part }, b: { part } },
        joins: { b: { type: "fixed", from: { use: "a", name: "seat" }, to: { use: "b", name: "seat" } } },
      },
    } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const shown = AutoMovieGeometryModel.realizePartAppearance(made.value);
    assert.ok(shown.success, JSON.stringify(shown.success || shown.errors));
    const [first, second] = shown.value.parts.map(({ geometry }) => {
      assert.ok(geometry.type === "mesh");
      return geometry.mesh;
    });
    assert.equal(first, second, `two meshes at ${scale} ${mirror}`);
  }
});

test("a rigid drawing on a deforming leaf is refused in order, and its sound neighbour is drawn", () => {
  const body: IAutoMovieModelDrawingFinish.IBody = { form: { type: "block", edge: 0.01, cut: true } };
  const soft = (control: string) => finished(bar, body, {
    form: { control, rows: [{ at: 0 }, { at: 1, shape: { ...bar, height: 0.1 } }] },
  });
  const join = (use: string) =>
    ({ type: "fixed", from: { use: "a", name: "seat" }, to: { use, name: "seat" } }) as const;
  const made = AutoMovieGeometryModel.assemblePart({ id: "set", detail: "high", root: { part: {
    type: "assembly", base: "a",
    uses: { a: { part: soft("pressA") }, b: { part: finished(bar, body) }, c: { part: soft("pressC") } },
    joins: { b: join("b"), c: join("c") },
  } } });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  const shown = AutoMovieGeometryModel.realizePartAppearance(made.value);
  assert.ok(!shown.success && shown.value);
  assert.deepEqual(shown.errors.map(({ producer, kind, segments, value }) => ({ producer, kind, segments, value })),
    ["a", "c"].map((name) => ({
      producer: "model.drawing", kind: "unsupported", segments: ["root", "uses", name], value: name,
    })));
  const { scene, occurrences } = made.value;
  for (const [name, kept] of [["a", true], ["b", false], ["c", true]] as const) {
    const { partIds } = occurrences.find(({ path }) => path.at(-1) === name)!;
    const index = scene.parts.findIndex(({ id }) => id === partIds[0]);
    assert.equal(shown.value.parts[index]!.geometry === scene.parts[index]!.geometry, kept, name);
  }
});

test("a finish of a bent rod fills each of its pieces, whichever end is held", () => {
  const seat = (y: number) => ({ frame: { xyz: [0, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" }) as const;
  const rod = { type: "box", width: 0.04, height: 2, depth: 0.03 } as const;
  for (const held of ["first", "last"] as const)
    for (const placing of [{}, { scale: 2, mirror: "y" }] as const) {
      const made = AutoMovieGeometryModel.assemblePart({ id: "handle", detail: "high", root: { ...placing, part: {
        type: "assembly", base: "grip",
        uses: {
          grip: { part: finished(bar, { form: { type: "block", edge: 0.01, cut: true } }) },
          shaft: { part: {
            ...finished(rod, { form: { type: "block", edge: 0.002, cut: true } }),
            ports: { start: seat(-1), tip: seat(1) },
          } },
        },
        joins: { grip: {
          type: "fixed", from: { use: "grip", name: "seat" },
          to: { use: "shaft", name: held === "first" ? "start" : "tip" },
        } },
        bends: [{ form: "free", part: "shaft", bend: {
          id: "fold", held, about: { x: 0, y: 0, z: 1 },
          length: 1.5, longest: 0.5, halvings: 2, links: 3, turn: 30, turnPerLink: true,
        } }],
      } } });
      assert.ok(made.success, JSON.stringify(made.success || made.errors));
      const { scene, linkFrames } = made.value;
      const placed = structuredClone(linkFrames);
      const shown = AutoMovieGeometryModel.realizePartAppearance(made.value);
      assert.ok(shown.success, JSON.stringify(shown.success || shown.errors));
      assert.deepEqual(shown.value.parts.map(({ id }) => id), scene.parts.map(({ id }) => id));
      assert.equal(scene.parts.length, 4);
      for (const [i, part] of shown.value.parts.entries()) {
        assert.notEqual(part.geometry, scene.parts[i]!.geometry);
        const [own, solid] = [part, scene.parts[i]!].map((one) => AutoMovieGeometryModel.restExtent([one]));
        for (const side of ["min", "max"] as const)
          for (const axis of ["x", "y", "z"] as const)
            assert.ok(nclose(own![side][axis], solid![side][axis], 1e-12), `${held} ${part.id} ${side} ${axis}`);
      }
      assert.deepEqual(made.value.linkFrames, placed);
    }
});

test("an edited finish builds no form again, and its return draws the first one", () => {
  type Forms = typeof AutoMovieGeometryModel.buildForms;
  const kept = new Map<string, ReturnType<Forms>>();
  let requests = 0;
  const keep = (request: Parameters<Forms>[0]): ReturnType<Forms> => {
    ++requests;
    const key = JSON.stringify(request);
    const made = kept.get(key) ?? AutoMovieGeometryModel.buildForms(request);
    kept.set(key, made);
    return made;
  };
  const draw = (edge: number, formsOf?: typeof keep) => {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "trim", detail: "high", ...(formsOf && { formsOf }),
      root: { part: finished(bar, { form: { type: "block", edge, cut: true } }) },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const before = requests;
    const shown = AutoMovieGeometryModel.realizePartAppearance(made.value);
    assert.ok(shown.success);
    assert.equal(requests, before, "a drawing asks for no physical form");
    const { solids, masses, moments } = made.value;
    return { physical: { solids, masses, moments }, shown: shown.value };
  };
  const first = draw(0.01, keep);
  const [asked, built] = [requests, kept.size];
  const edited = draw(0.02, keep);
  const back = draw(0.01, keep);
  assert.ok(built > 0);
  // Without the caller's table each assembly would build its forms once more.
  assert.deepEqual([requests, kept.size], [3 * asked, built]);
  assert.deepEqual(edited.physical, first.physical);
  assert.notDeepEqual(edited.shown, first.shown);
  assert.deepEqual(back, first);
  assert.deepEqual(back, draw(0.01));
});

test("centres an explicit revolve on a round strut of stated radial length", () => {
  const points = draw({ ...axis, radius: 0.1, length: { radii: 8 } }, {
    type: "revolve", profile: [{ x: 0.1, y: -0.4 }, { x: 0.1, y: 0.4 }],
  });
  assert.ok(nclose(Math.min(...points.map((p) => p.along)), 0, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.along)), 0.8, 1e-12));
  assert.ok(nclose(Math.max(...points.map((p) => p.radius)), 0.1, 1e-12));
});
