import { ulps } from "@automovie/config";
import type {
  IAutoMovieMesh, IAutoMovieModelShape, IAutoMovieModelShapePattern, IAutoMovieVector2, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import type { IModelForm } from "./IModelForm";
import { modelForms } from "./modelForms";
import { polygonSection } from "./polygonSection";
import { radialDirections } from "./radialDirections";
import { radialForms } from "./radialForms";
import { stretchForms } from "./stretchForms";
import { turnedMatter } from "./turnedMatter";

test("turns a physical arc into a rim across flats or the crown of a tapered profile", () => {
  const rim = build({
    type: "ring", segments: 12, profile: [{
      center: { x: 3, y: 0 }, radii: { x: 1, y: 1 }, touch: "face",
      from: 22.5, to: 382.5, segments: 8,
    }],
  });
  assert.equal(rim.length, 12);
  const heights = rim[0]!.cell!.points.map((point) => point.y + rim[0]!.frame.translation.y);
  assert.ok(Math.abs(Math.max(...heights) - 1) <= 1e-13);
  assert.ok(Math.abs(Math.min(...heights) + 1) <= 1e-13);
  const crown = build({
    type: "ring", segments: 12, profile: [
      { x: 0, y: -1 }, { x: 0.75, y: -1 },
      { center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 90, segments: 3 },
    ],
  });
  assert.ok(crown.every((form) => form.volume > 0));
  assert.ok(crown.length >= 12);
});

test("a quarter ellipse refines each physical loft interval along its station axis", () => {
  const section = (y: number, z: number) => [{ x: -1, y, z: 0 }, { x: 1, y, z: 0 }, { x: 0, y, z }];
  const outer = [section(-1, 2), section(0, 2), section(1, 1)];
  for (const quarter of ["start", "end"] as const) {
    const forms = build({ type: "loft", outer, curves: [{ after: 1, axis: "y", quarter, segments: 2 }] });
    assert.equal(forms.length, 3);
    const middle = forms[1]!.sections![1]!.points[2]!;
    const y = quarter === "start" ? Math.SQRT1_2 : 1 - Math.SQRT1_2;
    assert.ok(Math.abs(middle.y - y) <= Number.EPSILON);
    assert.ok(Math.abs(middle.z - (1 + y)) <= 2 * Number.EPSILON);
    assert.deepEqual(forms[2]!.sections![0]!.points, forms[1]!.sections![1]!.points);
  }
  const arc = { after: 1, axis: "y", quarter: "start", segments: 4 } as const;
  for (const curves of [[arc, arc], [{ ...arc, after: 2 }], [{ ...arc, segments: 2 ** 31 }]]) {
    const result = modelForms({ shape: { type: "loft", outer, curves }, physical: true });
    assert.equal(result.success, false);
  }
});

function build(shape: IAutoMovieModelShape): readonly IModelForm[] {
  const result: ReturnType<typeof modelForms> = modelForms({ shape, physical: true });
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/**
 * Measure what a closed mesh encloses as pyramids over a place, and what rounding may add to it.
 * Each triple product keeps a few rounding errors of the product of its corners' lengths.
 */
function enclosed(
  { positions, indices }: IAutoMovieMesh, from: ArrayLike<number>,
): { readonly volume: number; readonly rounding: number } {
  const count: number = indices?.length ?? positions.length / 3;
  let volume: number = 0;
  let size: number = 0;
  for (let t: number = 0; t < count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const at: number = 3 * (indices?.[t + k] ?? t + k);
      return [positions[at]! - from[0]!, positions[at + 1]! - from[1]!, positions[at + 2]! - from[2]!] as const;
    });
    volume += (a![0] * (b![1] * c![2] - b![2] * c![1]) + a![1] * (b![2] * c![0] - b![0] * c![2])
      + a![2] * (b![0] * c![1] - b![1] * c![0])) / 6;
    size += Math.hypot(...a!) * Math.hypot(...b!) * Math.hypot(...c!) / 6;
  }
  return { volume, rounding: 16 * Number.EPSILON * size };
}

/** Require the volume that closed threads of one section enclose along their summed length. */
function assertThreads(mesh: IAutoMovieMesh, section: number, length: number): void {
  const { volume, rounding } = enclosed(mesh, [0, 0, 0]);
  assert.ok(Math.abs(volume - section * length) <= rounding, `${volume} of ${section * length}`);
}

test("a reversed face through the origin cannot hide behind a positive signed volume", (): void => {
  const mesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], normals: null, uvs: null, skin: null,
  };
  assert.equal(build({ type: "mesh", mesh }).length, 1);
  mesh.indices.splice(0, 3, 0, 1, 2);
  const result = modelForms({ shape: { type: "mesh", mesh }, physical: true });
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /winding/);
  // It is drawn as it stands, without a solid.
  assert.equal(result.value?.length, 1);
  assert.equal(result.value[0]!.solid, undefined);
  assert.equal(result.value[0]!.volume, 0);
});

test("a mesh with a bad face keeps valid triangles and attributes as drawing only, while all-bad returns null", (): void => {
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const normals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1];
  const uvs: number[] = [0, 0, 1, 0, 0, 1];
  for (const [indices, pattern] of [
    [[0, 1, 2, 0, 0, 1], /Triangle 1 is degenerate/u],
    [[0, 1, 2, 0, 1, 99], /Triangle 1 has an index outside/u],
  ] as const) {
    const result = modelForms({
      shape: {
        type: "mesh",
        mesh: { positions, indices: [...indices], normals, uvs, skin: null },
      },
      physical: true,
    });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0]!.reason, pattern);
    assert.equal(result.value?.length, 1);
    const form = result.value[0]!;
    assert.equal(form.solid, undefined);
    assert.equal(form.volume, 0);
    assert.ok(form.geometry.type === "mesh");
    assert.deepEqual(Array.from(form.geometry.mesh.indices!), [0, 1, 2]);
    assert.equal(form.geometry.mesh.normals?.length, normals.length);
    assert.equal(form.geometry.mesh.uvs?.length, uvs.length);
  }
  // All-bad meshes have nothing drawable and return null.
  for (const badIndices of [[0, 0, 1], [0, 1, 99]] as const) {
    const refused = modelForms({
      shape: {
        type: "mesh",
        mesh: { positions, indices: [...badIndices], normals: null, uvs: null, skin: null },
      },
      physical: false,
    });
    assert.ok(!refused.success && refused.value === null);
  }
});

test("an outline that crosses itself is built in its parts and told once", (): void => {
  // Two triangles of one square metre each, whose loops cancel out in the sum.
  const outline: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }];
  for (const shape of [{ type: "extrusion", outer: outline, depth: 2 }, { type: "sheet", outline }] as const) {
    const result = modelForms({ shape, physical: true });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0]!.reason, /crosses itself between edge 0 and edge 2/u);
    if (shape.type === "extrusion") {
      assert.equal(result.value?.length, 2);
      assert.ok(Math.abs(result.value.reduce((sum, form) => sum + form.volume, 0) - 4) < 1e-12);
    } else {
      const geometry = result.value![0]!.geometry;
      assert.ok(geometry.type === "mesh");
      assert.equal(geometry.mesh.indices?.length, 6);
    }
  }
});

test("the central opening of a square tube removes half-width squared from the section", (): void => {
  const forms: readonly IModelForm[] = build({ type: "tube", segments: 4,
    stations: [{ y: -1, outer: 2, inner: 1 }, { y: 1, outer: 2, inner: 1 }] });
  assert.equal(forms.length, 4);
  for (const form of forms) {
    assert.ok(form.cell);
    assert.ok(Math.abs(form.volume - 3) < 1e-12);
    assert.equal(form.geometry, form.cell.geometry);
    assert.ok(form.solid?.kind === "hull");
    assert.equal(form.solid.hull, form.cell.hull);
  }
});

test("a rounded edge touches both faces and leaves the hole and the sharp edges alone", (): void => {
  const round = { radius: 0.5, segments: 16 };
  const sides: number = 32;
  const forms: readonly IModelForm[] = build({ type: "tube", segments: sides, stations: [
    { y: 0, outer: 2, inner: 1, round }, { y: 1, outer: 2, inner: 1, round },
  ] });
  const points = forms.flatMap((form) => form.cell!.points);
  const radius = (y: number): number => Math.max(...points.filter((p) => p.y === y).map((p) => Math.hypot(p.x, p.z)));
  assert.ok(Math.abs(radius(0) - 1.5) < 1e-12 && Math.abs(radius(0.5) - 2) < 1e-12 && Math.abs(radius(1) - 1.5) < 1e-12);
  assert.ok(Math.abs(Math.min(...points.map((p) => Math.hypot(p.x, p.z))) - 1) < 1e-12);
  // Pappus: a half disc of radius 1/2 on the ring from 1 to 1.5, turned about the axis.
  const half: number = Math.PI / 8;
  const turned: number = Math.PI * (1.5 ** 2 - 1) + 2 * Math.PI * (1.5 + 2 / (3 * Math.PI)) * half;
  // The turned section is a regular polygon, whose area is this share of its circle's.
  const exact: number = turned * (sides / (2 * Math.PI)) * Math.sin((2 * Math.PI) / sides);
  const volume: number = forms.reduce((sum, form) => sum + form.volume, 0);
  // A chord over the angle pi / 32 leaves out (pi / 32)² / 6 of its sector, 0.0016.
  assert.ok(volume < exact && exact - volume < 2e-3 * exact, `${volume} of ${exact}`);
  const refused: readonly { radius: number; segments: number }[] = [
    { radius: 0.51, segments: 4 }, { radius: 0, segments: 4 }, { radius: 0.1, segments: 0 },
  ];
  for (const item of refused) assert.ok(!modelForms({ physical: true, shape: { type: "tube", segments: 8, stations: [
    { y: 0, outer: 2, inner: 1, round: item }, { y: 1, outer: 2, inner: 1, round: item },
  ] } }).success);
  // Three stations on one straight wall meet at no angle.
  assert.ok(!modelForms({ physical: true, shape: { type: "tube", segments: 8, stations: [
    { y: 0, outer: 2 }, { y: 1, outer: 2, round }, { y: 2, outer: 2 },
  ] } }).success);
});

test("a box loses at its edges what the arc and the bevel leave out", (): void => {
  const [width, height, depth, radius] = [0.4, 0.3, 0.2, 0.05];
  const inner: number = (width - 2 * radius) + (height - 2 * radius) + (depth - 2 * radius);
  const volumeOf = (segments: number): number => {
    const forms = build({ type: "box", width, height, depth, edge: { radius, segments } });
    assert.equal(forms.length, 1);
    assert.ok(forms[0]!.cell);
    for (const [axis, size] of [["x", width], ["y", height], ["z", depth]] as const)
      assert.equal(Math.max(...forms[0]!.cell.points.map((point) => point[axis])), size / 2);
    return forms[0]!.volume;
  };
  // Each edge keeps a right triangle of its square, and each corner the tetrahedron of its cube.
  const bevelled: number = width * height * depth - 4 * inner * radius ** 2 / 2 - 8 * radius ** 3 * (5 / 6);
  assert.ok(Math.abs(volumeOf(1) - bevelled) < 1e-14);
  // The twelve edges are three cylinders, and the eight corners one ball.
  const round: number = width * height * depth - inner * radius ** 2 * (4 - Math.PI) - radius ** 3 * (8 - 4 * Math.PI / 3);
  const errors: number[] = [4, 8, 16].map((segments) => round - volumeOf(segments));
  // The error of chords falls with the square of their count.
  for (const [i, error] of errors.entries()) assert.ok(error > 0 && (i === 0 || errors[i - 1]! / error > 3.5));
});

test("the ends of an extrusion round off along its outline and its hole, and not along the cuts between its cells", (): void => {
  const square = (half: number): IAutoMovieVector2[] =>
    [{ x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half }];
  const [depth, radius] = [0.2, 0.02];
  const volumeOf = (shape: Partial<Extract<IAutoMovieModelShape, { type: "extrusion" }>>): number =>
    build({ type: "extrusion", outer: square(0.5), depth, edge: { radius, segments: 1 }, ...shape }).reduce((sum, form) => sum + form.volume, 0);
  const box = build({ type: "extrusion", outer: square(0.5), depth, edge: { radius, segments: 1 } });
  assert.equal(box.length, 1);
  // Each end is a frustum between the outline and the one that lies a radius within.
  const frustum = (from: number, to: number): number => (radius / 3) * (from + to + Math.sqrt(from * to));
  const outer: number = (depth - 2 * radius) + 2 * frustum(1, (1 - 2 * radius) ** 2);
  assert.ok(Math.abs(box[0]!.volume - outer) < 1e-14);
  // The opening grows toward both ends.
  const hole: number = 0.16 * (depth - 2 * radius) + 2 * frustum(0.16, (0.4 + 2 * radius) ** 2);
  assert.ok(Math.abs(volumeOf({ holes: [square(0.2)] }) - (outer - hole)) < 1e-14);
  // Along each metre of its outline an L loses half a square of the radius at both ends. Each of
  // the five corners that point outward has a pyramid of that less, and the inward one more.
  const ell: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.4 }, { x: 0.4, y: 0.4 }, { x: 0.4, y: 1 }, { x: 0, y: 1 }];
  const pyramid: number = radius ** 3 / 3;
  const rounded: number = 0.64 * depth - 2 * (4 * radius ** 2 / 2 - 5 * pyramid + pyramid);
  assert.ok(Math.abs(volumeOf({ outer: ell }) - rounded) < 1e-14);
  // An arm that is narrower than two radii has no room between its sides.
  const slight: IAutoMovieVector2[] = ell.map(({ x, y }) => ({ x: x === 0.4 ? 0.03 : x, y }));
  const close = modelForms({ shape: { type: "extrusion", outer: slight, depth, edge: { radius } }, physical: true });
  assert.ok(!close.success);
  assert.deepEqual(close.errors.map(({ segments }) => segments), [["edge"]]);
});

test("an edge that has no room stays sharp and is told", (): void => {
  for (const shape of [
    { type: "box", width: 1, height: 1, depth: 0.1, edge: { radius: 0.05 } },
    { type: "extrusion", outer: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], depth: 0.1, edge: { radius: 0.05 } },
  ] as const) {
    const result = modelForms({ shape, physical: true });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["edge"]]);
    assert.ok(Math.abs(result.value![0]!.volume - 0.1) < 1e-15);
  }
});

test("a board with a through opening uses only occupied prisms", (): void => {
  const forms: readonly IModelForm[] = build({ type: "extrusion", depth: 2,
    outer: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }],
    holes: [[{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 1, y: 2 }]],
  });
  assert.ok(Math.abs(forms.reduce((sum: number, item: IModelForm): number => sum + item.volume, 0) - 20) < 1e-12);
  for (const form of forms) assert.ok(form.cell!.hull.faces.some(({ normal, offset }) =>
    normal.x * 2 + normal.y * 1.5 > offset));
});

test("a wall keeps one thickness along a ring, and along a run that stays open", (): void => {
  const volume = (forms: readonly IModelForm[]): number => forms.reduce((sum: number, form: IModelForm): number => sum + form.volume, 0);
  const ring = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }];
  // 4 by 3 less 3 by 2, whichever way the ring goes round.
  for (const outer of [ring, [...ring].reverse()])
    assert.ok(Math.abs(volume(build({ type: "extrusion", depth: 2, outer, wall: { thickness: 0.5 } })) - 12) < 1e-12);
  // Two arms of 2 by 0.5 and the web of 2 by 0.5 between them.
  const run = [{ x: 2, y: 3 }, { x: 0, y: 3 }, { x: 0, y: 0 }, { x: 2, y: 0 }];
  const channel = build({ type: "extrusion", depth: 2, outer: run, wall: { thickness: 0.5, open: true } });
  assert.ok(Math.abs(volume(channel) - 6) < 1e-12);
  for (const refused of [
    { outer: ring, wall: { thickness: 1.5 } }, { outer: ring, wall: { thickness: 0 } },
    { outer: ring, wall: { thickness: 0.5 }, holes: [[{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }]] },
  ]) assert.ok(!modelForms({ physical: true, shape: { type: "extrusion", depth: 2, ...refused } }).success);
});

test("a square bar lies as stated about its length, however it leans", (): void => {
  const lean = (x: number, z: number, across?: IAutoMovieVector3): IModelForm => build({
    type: "strut", section: { width: 0.2, depth: 0.05, ...(across && { across }) },
    from: { part: null, offset: { x: 0, y: 1, z: 0 } }, to: { part: null, offset: { x, y: 0, z } },
  })[0]!;
  /** Local X of the bar in the model. */
  const wide = ({ frame: { rotation: { x, y, z, w } } }: IModelForm): readonly number[] => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)];
  const across: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  for (const [x, z] of [[0, 0], [1e-3, 0], [0, 1e-3], [-1e-3, 1e-3]] as const) {
    const [, , toward] = wide(lean(x, z, across));
    assert.ok(Math.abs(toward! - 1) < 1e-5, `${x}, ${z}: ${toward}`);
    assert.equal(lean(x, z, across).volume, lean(x, z).volume);
  }
  assert.ok(!modelForms({ shape: {
    type: "strut", section: { width: 0.2, depth: 0.05, across: { x: 0, y: 1, z: 0 } },
    from: { part: null, offset: { x: 0, y: 1, z: 0 } }, to: { part: null, offset: { x: 0, y: 0, z: 0 } },
  }, physical: true }).success);
});

test("a flat path keeps its width across every bar and shares the corners of its turns", (): void => {
  const section = { width: 0.5, thickness: 0.25, across: { x: 0.5, y: 0, z: 2 } };
  const square = [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 4, z: 0 }, { x: 0, y: 4, z: 0 }];
  const upright = { ...section, across: { x: 0, y: 0, z: 2 } };
  const total = (forms: readonly IModelForm[]): number => forms.reduce((sum, form) => sum + form.volume, 0);
  const hoop = build({ type: "path", points: square, closed: true, section: upright });
  assert.equal(hoop.length, 4);
  // Mitred at its four corners, the band encloses its section times the length of its centreline.
  assert.ok(Math.abs(total(hoop) - 16 * 0.125) <= ulps(2, 64, "double"));
  for (const [i, { cell }] of hoop.entries()) {
    assert.equal(cell!.points.length, 8);
    const next = hoop[(i + 1) % 4]!.cell!.points;
    assert.equal(cell!.points.filter((p) => next.some((q) => p.x === q.x && p.y === q.y && p.z === q.z)).length, 4);
  }
  // Open, it ends square, and the width leans only as far as it stays square to the bar.
  const [bar] = build({ type: "path", points: square.slice(0, 2), section });
  const { points } = bar!.cell!;
  for (const axis of ["x", "y", "z"] as const) {
    const reach: number = Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis]));
    assert.ok(Math.abs(reach - { x: 4, y: 0.25, z: 0.5 }[axis]) <= ulps(4, 8, "double"));
  }
  // The middle bar is shorter than the mitres of its turns, so all three end square.
  const hairpin = build({ type: "path", section: upright,
    points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 0.0625, z: 0 }, { x: 0, y: 0.0625, z: 0 }] });
  assert.ok(Math.abs(total(hairpin) - 8.0625 * 0.125) <= ulps(2, 64, "double"));
  for (const refused of [
    { section: upright, radius: 1 }, {}, { section: upright, round: true },
    { section: { ...section, across: { x: 1, y: 0, z: 0 } } }, { section: { ...upright, thickness: 0 } },
  ]) assert.ok(!modelForms({ physical: true, shape: { type: "path", points: square, ...refused } }).success);
});

test("primitive mass integrals follow the declared Y axis and positive cone base", (): void => {
  const cone: IModelForm = build({ type: "cone", height: 4, radius: 1 })[0]!;
  assert.equal(cone.centroid.y, 1);
  assert.equal(cone.volume, 4 * Math.PI / 3);
  assert.equal(cone.unit.y, 0.3);
  const capsule: IModelForm = build({ type: "capsule", height: 2, radius: 1 })[0]!;
  assert.ok(Math.abs(capsule.volume - 10 * Math.PI / 3) < 1e-14);
  assert.deepEqual(build({ type: "box", width: 2, height: 4, depth: 6 })[0]!.unit,
    { x: 52 / 12, y: 40 / 12, z: 20 / 12 });
});

test("a refined hoop uses the first quarter-turn split meeting the chord error", (): void => {
  const count = build({ type: "torus", radius: 1, tube: 0.02 }).length;
  assert.equal(count % 4, 0);
  assert.ok(1 - Math.cos(Math.PI / count) <= 0.001);
  assert.ok(1 - Math.cos(Math.PI / (count - 4)) > 0.001);
});

test("a round shape that states no count follows its surface within a millimetre", (): void => {
  const volume = (shape: IAutoMovieModelShape): number => build(shape).reduce((sum: number, form: IModelForm): number => sum + form.cell!.volume, 0);
  const third: number = 4 / 3 * Math.PI;
  // What a millimetre off the whole surface would take from each volume bounds it below.
  for (const [shape, exact, thinner] of [
    [{ type: "tube", stations: [{ y: 0, outer: 0.25 }, { y: 1, outer: 0.25 }] }, Math.PI * 0.25 ** 2, Math.PI * 0.249 ** 2],
    [{ type: "ellipsoid", radii: { x: 0.14, y: 0.095, z: 0.095 } }, third * 0.14 * 0.095 ** 2, third * 0.139 * 0.094 ** 2],
    [{ type: "oval", across: 0.1, along: 0.06, from: { part: null }, to: { part: null, offset: { y: 0.4 } } },
      Math.PI * 0.1 * 0.06 * 0.4, Math.PI * 0.099 * 0.059 * 0.4],
    [{ type: "extrusion", depth: 1, outer: [{ center: { x: 0, y: 0 }, radii: { x: 0.3, y: 0.1 }, from: 0, to: 360 }] },
      Math.PI * 0.3 * 0.1, Math.PI * 0.299 * 0.099],
  ] satisfies [IAutoMovieModelShape, number, number][]) {
    const found: number = volume(shape);
    assert.ok(found < exact && found > thinner, `${shape.type} encloses ${found}`);
  }
  // A square edge of 20 mm radius turns from the end face to the wall about (0.23, 0.02), and every row's chord stays by the arc.
  const radii: Map<number, number> = new Map();
  for (const form of build({ type: "tube", stations: [{ y: 0, outer: 0.25, round: { radius: 0.02 } }, { y: 1, outer: 0.25 }] }))
    for (const { x, y, z } of form.cell!.points)
      if (y < 0.5) radii.set(y, Math.max(radii.get(y) ?? 0, Math.hypot(x, z)));
  const edge = [...radii].sort(([a], [b]) => a - b);
  assert.ok(Math.abs(edge[0]![0]) < 1e-12 && Math.abs(edge[0]![1] - 0.23) < 1e-12);
  assert.ok(Math.abs(edge.at(-1)![0] - 0.02) < 1e-12 && Math.abs(edge.at(-1)![1] - 0.25) < 1e-12);
  const reach = (y: number, r: number): number => Math.hypot(r - 0.23, y - 0.02);
  for (const [i, [y, r]] of edge.entries()) {
    assert.ok(Math.abs(reach(y, r) - 0.02) < 1e-12, `row at ${y}`);
    if (i > 0) assert.ok(reach((y + edge[i - 1]![0]) / 2, (r + edge[i - 1]![1]) / 2) >= 0.019, `chord below ${y}`);
  }
  // A bar that tapers by half is 0.1 (1 - y / 2) wide at the height y. The boxes follow one another along it.
  let top: number = 0;
  for (const { geometry, frame } of build({ type: "bar", length: 1, width: 0.1, depth: 0.02, taper: 0.5 })) {
    assert.ok(geometry.type === "primitive" && geometry.shape.type === "box");
    const { width, height, depth } = geometry.shape;
    assert.ok(Math.abs(frame.translation.y - height / 2 - top) < 1e-12);
    for (const y of [top, top + height]) {
      assert.ok(Math.abs(width - 0.1 * (1 - y / 2)) / 2 <= 1e-3 + 1e-12, `${width} wide at ${y}`);
      assert.ok(Math.abs(depth - 0.02 * (1 - y / 2)) / 2 <= 1e-3 + 1e-12, `${depth} deep at ${y}`);
    }
    top += height;
  }
  assert.ok(Math.abs(top - 1) < 1e-12);
  assert.equal(build({ type: "bar", length: 1, width: 0.1, depth: 0.02 }).length, 1);
  // Sections of one loft agree, whichever of them states the count.
  const [loft] = build({ type: "loft", outer: [{ y: 0, radius: 0.1 }, { y: 0.5, radius: 0.3, segments: 12 }] });
  assert.deepEqual(loft!.sections!.map(({ points }) => points.length), [12, 12]);
});

test("coil preflight accounts for the flat triangles of every polygonal turn", (): void => {
  const shape = { type: "torus", radius: 1, tube: 0.02, segments: 4096, sides: 1024,
    winds: { turns: 32, length: 400 } } as const;
  const failed = modelForms({ shape, physical: true });
  assert.ok(!failed.success);
  assert.match(failed.errors[0]!.reason, /capacity/);
});

/** Strings over a panel, as a shape. */
const net = (rule: Omit<IAutoMovieModelShapePattern.IStrings, "type">): IAutoMovieModelShape =>
  ({ type: "pattern", rule: { type: "strings", ...rule } });

/** The corners a drawn net's triangles stand on. */
function drawn([form]: readonly IModelForm[]): { mesh: IAutoMovieMesh; points: IAutoMovieVector3[] } {
  assert.ok(form?.geometry.type === "mesh");
  assert.equal(form.solid, undefined);
  const { mesh } = form.geometry;
  // The form states what its closed strings enclose, whether that is read from the world's origin or from a corner of theirs.
  const measured = enclosed(mesh, [0, 0, 0]);
  const near = enclosed(mesh, mesh.positions.slice(0, 3));
  assert.ok(measured.volume > measured.rounding, `${measured.volume}`);
  assert.ok(Math.abs(form.volume - measured.volume) <= measured.rounding + near.rounding, `${form.volume} of ${measured.volume}`);
  return { mesh, points: Array.from({ length: mesh.positions.length / 3 }, (_, i) =>
    ({ x: mesh.positions[3 * i]!, y: mesh.positions[3 * i + 1]!, z: mesh.positions[3 * i + 2]! })) };
}

test("a string bed reaches the analytic ellipse and descends into both seats", (): void => {
  const { mesh, points } = drawn(build(net({ width: 0.02, depth: 0.01,
    panel: { outline: [{ center: { x: 0, y: 0 }, radii: { x: 2, y: 1 }, from: 0, to: 360, segments: 4 }] },
    families: [{ along: { x: 0, y: 1 }, gaps: 3, offset: -0.01 },
      { along: { x: 1, y: 0 }, gaps: 2, offset: 0.01, seat: { length: 0.1, depth: 0.03 } }] })));
  assert.ok(Math.abs(Math.max(...points.map((p) => p.y)) - Math.sqrt(8 / 9)) < 1e-12);
  // The row's end lies 0.03 under its middle at 0.01, and its lower face half its depth below.
  for (const x of [-2, 2]) assert.ok(points.some((p) => Math.abs(p.x - x) < 1e-12 && Math.abs(p.z + 0.025) < 1e-12));
  // Two columns a third of the way out, and a row across the whole ellipse. A seat only shears its thread.
  assertThreads(mesh, 0.02 * 0.01, 2 * 2 * Math.sqrt(8 / 9) + 4);
});

test("collinear boundary samples do not select winding or conceal a crossed string bed", (): void => {
  const bed = (outline: readonly IAutoMovieVector2[]): IAutoMovieModelShape => net({ width: 0.02, depth: 0.01,
    panel: { outline }, families: [{ along: { x: 0, y: 1 }, gaps: 2 }, { along: { x: 1, y: 0 }, gaps: 2 }] });
  const outline = [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
  const expected = build(bed(outline));
  for (let i = 0; i < outline.length; ++i) {
    const loop = [...outline.slice(i), ...outline.slice(0, i)];
    assert.deepEqual(build(bed(loop)), expected);
    assert.deepEqual(build(bed(loop.reverse())), expected);
  }
  const star = [{ x: 0, y: 3 }, { x: 2, y: -3 }, { x: -3, y: 1 }, { x: 3, y: 1 }, { x: -2, y: -3 }];
  assert.ok(!modelForms({ shape: bed(star), physical: false }).success);
});

test("a square net fills a hexagon, and strings leave its hole open", (): void => {
  // A whole ellipse stays analytic regardless of its drawing resolution.
  const hexagon: IAutoMovieVector2[] = [
    { x: 2, y: 0 }, { x: 1, y: Math.sqrt(3) }, { x: -1, y: Math.sqrt(3) },
    { x: -2, y: 0 }, { x: -1, y: -Math.sqrt(3) }, { x: 1, y: -Math.sqrt(3) },
  ];
  const circle = [{ center: { x: 0, y: 0 }, radii: { x: 2, y: 2 }, from: 0, to: 360, segments: 6 }];
  // The two outer strings at -1 and 1 reach the same four corners in both
  // openings. Only the circle carries the middle string the full diameter.
  for (const [outline, middle] of [[hexagon, 2 * Math.sqrt(3)], [circle, 4]] as const) {
    const strung = (holes: IAutoMovieVector2[][]): IAutoMovieMesh => drawn(build(net({ width: 0.02, depth: 0.01,
      panel: { outline, holes }, families: [{ along: { x: 0, y: 3 }, gaps: 4 }] }))).mesh;
    const length: number = 4 * Math.sqrt(3) + middle;
    assertThreads(strung([]), 0.02 * 0.01, length);
    // The square removes one unit from the middle string.
    assertThreads(strung([[{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.5 }]]),
      0.02 * 0.01, length - 1);
  }
});

test("a basket of diamonds closes round a truncated cone", (): void => {
  const sides: number = 12;
  const { mesh, points } = drawn(build(net({ width: 0.004, depth: 0.004,
    panel: { closed: true, sections: [{ y: 0, radius: 0.225, segments: sides }, { y: -0.4, radius: 0.15, segments: sides }] },
    families: [{ along: { x: 0.25, y: 1 }, gaps: sides }, { along: { x: -0.25, y: 1 }, gaps: sides },
      { along: { x: 1, y: 0 }, gaps: 1 }] })));
  const topology = inspectMeshTopology(mesh, weldMeshCorners(mesh, "basket"));
  assert.ok(topology.watertight && topology.volume > 0);
  // Every string stays in the wall of the cone, within half its depth and the sagitta of a side.
  const slack: number = 0.004 + 0.225 * (1 - Math.cos(Math.PI / sides));
  for (const { x, y, z } of points)
    assert.ok(Math.abs(Math.sqrt(x * x + z * z) - (0.225 + (0.075 * y) / 0.4)) <= slack);
});

test("woven strings pass each other by turns at every crossing", (): void => {
  const { points } = drawn(build(net({ width: 0.02, depth: 0.02, weave: true,
    panel: { sections: [[{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }], [{ x: 0, y: 3, z: 0 }, { x: 3, y: 3, z: 0 }]] },
    families: [{ along: { x: 0, y: 1 }, gaps: 3 }, { along: { x: 1, y: 0 }, gaps: 3 }] })));
  /** Whether some string has its face at a height where it crosses the inner strings of the other family. */
  const at = (x: number, y: number, z: number): boolean => points.some((p) =>
    Math.abs(p.x - x) < 1e-12 && Math.abs(p.y - y) < 1e-12 && Math.abs(p.z - z) < 1e-12);
  for (const x of [1, 2]) for (const y of [1, 2]) {
    const front: number = (x + y) % 2 === 0 ? 1 : -1;
    // The upright string's outer face lies its whole depth off the surface, and the level one's on the other side.
    assert.ok(at(x + 0.01, y, front * 0.02));
    assert.ok(at(x, y + 0.01, -front * 0.02));
  }
});

test("strings of a panel that doubles back are cut off square at the fold", (): void => {
  const row = (y: number): IAutoMovieVector3[] => [{ x: 0, y, z: 0 }, { x: 1, y, z: 0 }];
  const result = modelForms({ physical: false, shape: net({ width: 0.02, depth: 0.01,
    panel: { sections: [row(0), row(1), row(0)] }, families: [{ along: { x: 0, y: 1 }, gaps: 1 }] }) });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["rule"]]);
  assert.match(result.errors[0]!.reason, /at 2 places/);
  // Both edges of the panel carry a string up and down again.
  assertThreads(drawn(result.value).mesh, 0.02 * 0.01, 4);
});

test("net pitch must allow a positive representable number of intervals before interpolation", (): void => {
  for (const pitch of [Infinity, Number.MAX_VALUE, Number.MIN_VALUE]) {
    const rule = { width: 0.01, depth: 0.02,
      panel: { sections: [[{ x: 0, y: 0, z: 0 }, { x: 1e-20, y: 0, z: 0 }], [{ x: 0, y: 1, z: 0 }, { x: 1e-20, y: 1, z: 0 }]] },
      families: [{ along: { x: 0, y: 1 }, pitch }] };
    assert.ok(!modelForms({ shape: net(rule), physical: false }).success);
    assert.ok(!modelForms({ shape: net({ ...rule, families: [{ along: { x: 0, y: 1 }, pitch: 1, gaps: 1 }] }), physical: false }).success);
  }
});

test("net pitch bounds both opposite edges and includes the four edge strings", (): void => {
  const { mesh } = drawn(build(net({ width: 0.01, depth: 0.02,
    panel: { sections: [[{ x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }], [{ x: 0, y: 1, z: 0 }, { x: -1, y: 2, z: 0 }]] },
    families: [{ along: { x: 0, y: 1 }, pitch: 0.5, offset: 0.015 }, { along: { x: 1, y: 0 }, pitch: 0.5, offset: -0.015 }] })));
  // The longest edges are sqrt(2) and 2, so half a metre between strings takes three gaps one way and four the other.
  const upright: number = [0, 1, 2, 3].reduce((sum, i) => sum + 1 + i / 3, 0);
  const level: number = [0, 1, 2, 3, 4].reduce((sum, i) => sum + Math.hypot(1, i / 4), 0);
  assertThreads(mesh, 0.01 * 0.02, upright + level);
});

/** A hexagonal column of radius 0.1 with stations at these heights. */
const column = (heights: readonly number[]): IAutoMovieModelShape =>
  ({ type: "tube", segments: 6, stations: heights.map((y) => ({ y, outer: 0.1 })) });

test("each tube station that does not rise is told at its own index, and the column between the ends is kept", (): void => {
  // A regular hexagon of circumradius r has the area 3 sqrt(3) / 2 r².
  const volume: number = 1.5 * Math.sqrt(3) * 0.1 ** 2 * 0.6;
  const cases: readonly { readonly heights: readonly number[]; readonly wrong: readonly number[] }[] = [
    { heights: [0, 0.1, 0.3, 0.4, 0.6], wrong: [] },
    { heights: [0.6, 0], wrong: [1] },
    // The third lies below the second, and the fifth level with the fourth.
    { heights: [0, 0.4, 0.1, 0.3, 0.3, 0.6], wrong: [2, 4] },
    // The last one rises above the one before it, so only the third is wrong.
    { heights: [0, 0.6, 0.1, 0.2], wrong: [2] },
  ];
  for (const { heights, wrong } of cases) {
    const result = modelForms({ shape: column(heights), physical: true });
    assert.equal(result.success, wrong.length === 0);
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, segments, value }) => ({ kind, segments, value })),
      wrong.map((i) => ({ kind: "range", segments: ["stations", i, "y"], value: heights[i] })));
    for (const { reason } of errors) assert.match(reason, /heights must increase/);
    const built: number = result.value!.reduce((sum, form) => sum + form.volume, 0);
    assert.ok(Math.abs(built - volume) < 1e-14);
  }
});

test("a profile that returns down its bore and a loft that descends or turns back have no order to break", (): void => {
  const total = (shape: IAutoMovieModelShape): number =>
    build(shape).reduce((sum, form) => sum + form.volume, 0);
  // A cup of outer radius 0.1 and height 0.2 with a wall and a floor of 0.01. An octagon has the area 2 sqrt(2) r².
  const cup: number = total({ type: "ring", segments: 8, profile: [
    { x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.1, y: 0.2 },
    { x: 0.09, y: 0.2 }, { x: 0.09, y: 0.01 }, { x: 0, y: 0.01 },
  ] });
  assert.ok(Math.abs(cup - 2 * Math.SQRT2 * (0.1 ** 2 * 0.2 - 0.09 ** 2 * 0.19)) < 1e-14);

  /** A level square of 0.1 with its corner at this place. */
  const square = (x: number, y: number): IAutoMovieVector3[] =>
    [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]].map(([dx, z]) => ({ x: x + dx!, y, z: z! }));
  // A column of 1 m that leans, stated from its top down.
  const leaning = [square(0, 1), square(0.2, 0.5), square(0.4, 0)];
  assert.ok(Math.abs(total({ type: "loft", outer: leaning }) - 0.1 ** 2) < 1e-14);
  // An arch climbs to an upright section at its crown and comes down again as its mirror image.
  const crown: IAutoMovieVector3[] = [[0.4, 0], [0.3, 0], [0.3, 0.1], [0.4, 0.1]]
    .map(([y, z]) => ({ x: 0.5, y: y!, z: z! }));
  const foot = square(0, 0);
  const arch = build({ type: "loft", outer: [foot, crown, foot.map((p) => ({ ...p, x: 1 - p.x }))] });
  assert.equal(arch.length, 2);
  assert.ok(arch[0]!.volume > 0 && Math.abs(arch[0]!.volume - arch[1]!.volume) < 1e-14);
  const ovals = [0.4, 0.2, 0].map((y) => ({ y, radius: { x: 0.2, z: 0.1 }, segments: 4 }));
  // Four corners on an oval make a rhombus of half the product of its axes.
  assert.ok(Math.abs(total({ type: "loft", outer: ovals }) - 2 * 0.2 * 0.1 * 0.4) < 1e-14);
});

test("a degenerate input triangle refuses construction", (): void => {
  assert.ok(!modelForms({
    shape: {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 2, 0, 0],
        indices: [0, 1, 1],
        normals: null,
        uvs: null,
        skin: null,
      },
    },
    physical: false,
  }).success);
});

test("radial forms build non-convex rings, wide partial ellipsoids and thick domes", (): void => {
  // L-shaped ring profile revolving around +Y.
  const flange = build({
    type: "ring",
    segments: 8,
    profile: [
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 0.2 },
      { x: 1.2, y: 0.2 },
      { x: 1.2, y: 1 },
      { x: 1, y: 1 },
    ],
  });
  assert.ok(flange.length > 0);

  // Self-crossing ring profile builds its parts with a finding.
  const bowtieRing = modelForms({
    physical: true,
    shape: {
      type: "ring",
      segments: 8,
      profile: [{ x: 1, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 0 }, { x: 1, y: 1 }],
    },
  });
  assert.ok(!bowtieRing.success && bowtieRing.value && bowtieRing.value.length > 0);
  assert.match(bowtieRing.errors[0]!.reason, /crosses itself/);

  // Partial ellipsoid wider than 180 degrees builds from convex sector wedges.
  const wideEllipsoid = build({
    type: "ellipsoid",
    radii: { x: 1, y: 1, z: 1 },
    longitudes: 12,
    latitudes: 6,
    arc: { from: 0, to: 270 },
  });
  assert.equal(wideEllipsoid.length, 12);

  // Dome whose wall exceeds inner clearance is drawn solid with a finding.
  const solidDome = modelForms({
    physical: true,
    shape: {
      type: "dome",
      radii: { x: 1, y: 1, z: 1 },
      latitude: { from: 0, to: 90 },
      longitudes: 8,
      latitudes: 4,
      wall: 2,
    },
  });
  assert.ok(!solidDome.success && solidDome.value && solidDome.value.length > 0);
  assert.match(solidDome.errors[0]!.reason, /exceeds the inner clearance/);
});

test("an oval retains both terminal poles in one convex cell and the frame between the equators", (): void => {
  const [form] = build({ type: "oval", sides: 8, latitudes: 2,
    from: { part: null }, to: { part: null, offset: { z: 2 } }, start: 0.5, end: { share: 0.5 },
    perimeter: 2 * Math.PI, ratio: 1 });
  assert.ok(form?.cell);
  assert.equal(form.frame.translation.z, 1);
  const heights = form.cell.points.map((point) => point.y);
  assert.equal(Math.min(...heights), -1.5);
  assert.equal(Math.max(...heights), 2);
  assert.ok(Math.abs(Math.max(...form.cell.points.map((p) => p.x)) - 1) < 1e-12);
});

test("a walled extrusion with an empty holes array builds cleanly without a warning", (): void => {
  const result = modelForms({
    physical: true,
    shape: {
      type: "extrusion",
      outer: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }],
      holes: [],
      wall: { thickness: 0.2 },
      depth: 1,
    },
  });
  assert.ok(result.success, JSON.stringify(result));
  assert.ok(result.value.length > 0);
});

test("Reuse bent prism hulls and rotationally equivalent sector data", (): void => {
  // 1. Bent triangular prisms: stretchForms passes its hull and flatSided decision to prismForms
  // instead of rebuilding a 5th hull per twisted triangular face.
  const measureBentPrisms = (count: number): { readonly reads: number; readonly forms: readonly IModelForm[] } => {
    let reads: number = 0;
    const before: IAutoMovieVector3[] = [];
    const after: IAutoMovieVector3[] = [];
    const faces: number[][] = [];
    for (let k: number = 0; k < count; ++k) {
      const ox: number = k * 2;
      const base: number = before.length;
      const wrap = (x: number, y: number, z: number): IAutoMovieVector3 => ({
        get x(): number {
          ++reads;
          return x;
        },
        y,
        z,
      });
      before.push(wrap(ox, 0, 0), wrap(ox + 1, 0, 0), wrap(ox, 1, 0));
      const c: number = Math.cos(Math.PI / 6);
      const s: number = Math.sin(Math.PI / 6);
      after.push(wrap(ox, 0, 1), wrap(ox + c, s, 1), wrap(ox - s, c, 1));
      faces.push([base, base + 1, base + 2]);
    }
    const built = stretchForms(before, after, faces);
    assert.equal(built.crossed, false);
    assert.equal(built.forms.length, 3 * count);
    return { reads, forms: built.forms };
  };
  const bent8 = measureBentPrisms(8);
  const bent16 = measureBentPrisms(16);
  // Before reuse, 5 hulls + 2 flatSided passes per bent prism did 8536 reads at 8 (17072 at 16).
  // Reusing stretchForms' hull and flat decision drops to 4 hulls + 1 flatSided (~6800 / ~13600).
  assert.ok(bent8.reads < 7400, `bent prism reads at 8: ${bent8.reads}`);
  assert.ok(bent16.reads < 14800, `bent prism reads at 16: ${bent16.reads}`);
  const bentRepeat = measureBentPrisms(8);
  assert.equal(
    bent8.forms.reduce((s, f) => s + f.volume, 0),
    bentRepeat.forms.reduce((s, f) => s + f.volume, 0),
  );

  // Side lying at the tolerance boundary: stretchForms decision stays deterministic and consistent.
  const eps: number = 1e-13;
  const nearFlat = stretchForms(
    [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }, { x: eps, y: 1, z: 1 }],
    [[0, 1, 2]],
  );
  assert.ok(nearFlat.forms.length === 1 || nearFlat.forms.length === 3);
  assert.ok(Math.abs(nearFlat.forms.reduce((s, f) => s + f.volume, 0) - 0.5) < 1e-11);

  // 2. Radial forms: reuse shared meridian placements and rotationally equivalent sector matter.
  const measureRingMeridians = (segments: number, open: boolean): { readonly reads: number; readonly forms: readonly IModelForm[] } => {
    let reads: number = 0;
    const rawProfile: readonly [number, number][] = [
      [0.4, 0],
      [0.8, 0],
      [0.8, 0.3],
      [0.4, 0.3],
    ];
    const profile: IAutoMovieVector2[] = rawProfile.map(([px, py]) => ({
      get x(): number {
        ++reads;
        return px;
      },
      y: py,
    }));
    const warnings: string[] = [];
    const forms: IModelForm[] = radialForms(
      {
        type: "ring",
        profile,
        segments,
        ...(open ? { arc: { from: 0, to: 180 } } : {}),
      },
      (_f, reason) => warnings.push(reason),
    );
    assert.equal(warnings.length, 0);
    assert.equal(forms.length, segments);
    return { reads, forms };
  };
  const closed8 = measureRingMeridians(8, false);
  const closed16 = measureRingMeridians(16, false);
  const open8 = measureRingMeridians(8, true);
  const open16 = measureRingMeridians(16, true);
  const closedDelta: number = closed16.reads - closed8.reads;
  const openDelta: number = open16.reads - open8.reads;
  assert.ok(closedDelta <= 68, `closed ring meridian reads delta (16-8): ${closedDelta}`);
  assert.ok(openDelta <= 68, `open ring meridian reads delta (16-8): ${openDelta}`);

  // Verify rotational equivalence of turnedMatter against independent per-sector turnedMatter.
  const ringProfile: readonly IAutoMovieVector2[] = [
    { x: 0.4, y: 0 },
    { x: 0.8, y: 0.05 },
    { x: 0.75, y: 0.35 },
    { x: 0.4, y: 0.3 },
  ];
  for (const arc of [undefined, { from: 15, to: 195 }] as const) {
    const warnings: string[] = [];
    const forms: IModelForm[] = radialForms(
      { type: "ring", profile: ringProfile, ...(arc ? { arc } : {}) },
      (_f, reason) => warnings.push(reason),
    );
    assert.equal(warnings.length, 0);
    const dirs = radialDirections(forms.length, arc, "vertex");
    const half: number = ((arc ? arc.to - arc.from : 360) / forms.length) * (Math.PI / 360);
    const sec = polygonSection(ringProfile);
    for (let i: number = 0; i < forms.length; ++i) {
      const a = dirs[i]!;
      const b = dirs[(i + 1) % dirs.length]!;
      const len: number = Math.hypot(a.x + b.x, a.y + b.y);
      const ref = turnedMatter(sec, { middle: { x: (a.x + b.x) / len, y: (a.y + b.y) / len }, half });
      const actual = forms[i]!;
      assert.ok(Math.abs(actual.volume - ref.volume) <= ulps(ref.volume, 32));
      assert.ok(Math.hypot(actual.centroid.x - ref.centroid.x, actual.centroid.y - ref.centroid.y, actual.centroid.z - ref.centroid.z) <= 1e-13);
      assert.ok(Math.hypot(actual.unit.x - ref.unit.x, actual.unit.y - ref.unit.y, actual.unit.z - ref.unit.z) <= 1e-12);
      const rowActual = [{ mass: actual.volume, centerOfMass: actual.centroid, inertia: actual.unit, inertiaRotation: actual.inertiaRotation }];
      const rowRef = [{ mass: ref.volume, centerOfMass: ref.centroid, inertia: ref.unit, inertiaRotation: ref.inertiaRotation }];
      const tActual = preparePhysicalInertiaTensor(rowActual)(rowActual, actual.centroid);
      const tRef = preparePhysicalInertiaTensor(rowRef)(rowRef, ref.centroid);
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c)
          assert.ok(Math.abs(tActual[r]![c]! - tRef[r]![c]!) <= 1e-12, `sector ${i} I[${r}][${c}]`);
    }
  }

  // Stretched ellipsoid (x !== z) is NOT rotationally congruent and must keep distinct per-sector tensors.
  const stretched = radialForms(
    { type: "ellipsoid", radii: { x: 0.6, y: 0.3, z: 0.2 }, arc: { from: 0, to: 270 } },
    () => {},
  );
  assert.ok(stretched.length > 2);
  const firstUnits = stretched[0]!.unit;
  assert.ok(
    stretched.some((f) => Math.hypot(f.unit.x - firstUnits.x, f.unit.y - firstUnits.y, f.unit.z - firstUnits.z) > 1e-4),
    "stretched ellipsoid sectors must not share unstretched principal moments",
  );
});
