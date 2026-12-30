import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelShape,
  IAutoMovieModelShapeTube,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import type { IFinishCell } from "./IFinishCell";
import { finishMesh } from "./finishMesh";
import { finishRuler } from "./finishRuler";
import { finishUnit } from "./finishUnit";
import { roundWall } from "./roundWall";
import { sectionRings } from "./sectionRings";

type Form = IAutoMovieModelDrawingFinish.IForm;
type Axis = IAutoMovieModelDrawingFinish.Axis;

const AXES = ["x", "y", "z"] as const;

function cell(x: number, y: number, z: number, shape?: IAutoMovieModelShape): IFinishCell {
  return { middle: { x: 0, y: 0, z: 0 }, half: { x, y, z }, ...(shape && { shape }) };
}

function one(form: Form, unit?: IAutoMovieModelDrawingFinish.Unit): IAutoMovieModelDrawingFinish {
  return { type: "finish", ...(unit && { unit }), bodies: [{ form }] };
}

function read(mesh: IAutoMovieMesh): { min: IAutoMovieVector3; max: IAutoMovieVector3; volume: number } {
  const topology = inspectMeshTopology(mesh);
  assert.ok(topology.watertight && !topology.nonManifoldEdges && !topology.degenerate);
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const [i, value] of Array.from(mesh.positions).entries()) {
    const axis: Axis = AXES[i % 3]!;
    min[axis] = Math.min(min[axis], value);
    max[axis] = Math.max(max[axis], value);
  }
  return { min, max, volume: topology.volume };
}

function near(value: number, wanted: number, within: number = 1e-9): void {
  assert.ok(Math.abs(value - wanted) <= within, `${value} instead of ${wanted}`);
}

/** Every point of a surface at one height, by its distance from the axis Y. */
function radiiAt(mesh: IAutoMovieMesh, height: number): number[] {
  const radii: number[] = [];
  for (let i: number = 0; i < mesh.positions.length; i += 3)
    if (Math.abs(mesh.positions[i + 1]! - height) <= 1e-9)
      radii.push(Math.hypot(mesh.positions[i]!, mesh.positions[i + 2]!));
  return radii;
}

test("rounded rectangles resolve each half side before scaling and bound every quarter chord", () => {
  const ruler = finishRuler({ x: 4, y: 2, z: 1 }, 0.25);
  const section = (round: IAutoMovieModelDrawingFinish.IRectangle["round"]) =>
    ({ type: "rectangle", round, half: [0.5, 0.5] } as const);
  const [ellipse, circle] = sectionRings([
    { section: section([0.25, 0.75]), scale: [2, 3] },
    { section: section(1), scale: [1, 1] },
  ], "z", ruler);
  assert.ok(ellipse && circle);
  assert.equal(ellipse.length, circle.length);
  assert.deepEqual(ellipse[0], { x: 4, y: 0.75 });
  assert.deepEqual(circle[0], { x: 2, y: 0.75 });
  const steps = ellipse.length / 4 - 1;
  for (let k = 0; k < steps; ++k) {
    const angle = (k + 0.5) * Math.PI / (2 * steps);
    const a = ellipse[k]!;
    const b = ellipse[k + 1]!;
    assert.ok(Math.hypot(
      (a.x + b.x) / 2 - (3 + Math.cos(angle)),
      (a.y + b.y) / 2 - (0.75 + 2.25 * Math.sin(angle)),
    ) <= DRAWN_DEVIATION);
  }
  const ring = (round: number | readonly [number, number]) =>
    sectionRings([{ section: section(round), scale: [1, 1] }], "z", ruler);
  assert.deepEqual(ring(1), ring([0.125, 0.25]));
  assert.deepEqual(ring(0), ring([0, 0]));
  for (const pair of [[-0.1, 0.1], [0, 1.01], [Number.NaN, 0]] as const)
    assert.throws(() => ring(pair), /corner radius/);
});

test("a disabled finish body skips its whole nested drawing and all repetitions", () => {
  const visible: Form = { type: "block", edge: 0.01 };
  const frame = cell(1, 0.5, 0.25);
  const nested: IAutoMovieModelDrawingFinish.IBody = {
    enabled: 0, form: one(visible), size: { x: -1 }, repeat: { type: "round", count: 1000000 },
  };
  const draw = (bodies: readonly IAutoMovieModelDrawingFinish.IBody[]) =>
    finishMesh({ type: "finish", bodies }, frame);
  assert.deepEqual(draw([nested, { enabled: 1, form: visible }]), draw([{ form: visible }]));
  assert.throws(() => draw([{ ...nested, enabled: 2 }]), /0 or 1/);
  assert.throws(() => draw([nested]), /enabled body/);
});

test("round finishes use the physical quarter-ellipse stations even on a descending wall", () => {
  for (const descending of [false, true]) {
    const sections = (r: number) => {
      const rows = [{ radius: r, y: 0 }, { radius: r * 2, y: 1 }];
      return descending ? rows.reverse() : rows;
    };
    const wall = roundWall({
      type: "loft", closed: true, outer: sections(1), inner: sections(0.5),
      curves: [{ after: 0, axis: "y", quarter: descending ? "end" : "start", segments: 2 }],
    });
    assert.ok(wall);
    assert.equal(wall.outer.length, 3);
    near(wall.outer[1]!.y, Math.SQRT1_2);
    near(wall.inner[1]!.x, 1 - 0.5 * Math.SQRT1_2);
  }
});

test("a circular lip uses finish units for both offsets and follows the stated flare", () => {
  const lip = one({
    type: "turned", wall: true,
    meridian: [
      [1, 0], { center: [[1, -1], [1, -1]], radius: 1, from: 0, to: 180, segments: 2, flare: 1 },
      [0, 0], [1, 0],
    ],
  }, "wall");
  const tube = cell(0.1, 0.2, 0.1, {
    type: "tube", stations: [
      { y: -0.2, outer: 0.1, inner: 0.08 }, { y: 0.2, outer: 0.1, inner: 0.08 },
    ],
  });
  const mesh = finishMesh(lip, tube);
  near(read(mesh).max.y, 0.2);
  near(Math.max(...radiiAt(mesh, 0.2)), 0.09);
  near(Math.min(...radiiAt(mesh, 0.19)), 0.08);
  near(Math.max(...radiiAt(mesh, 0.19)), 0.1);
});

test("one finish fills cells of every proportion and keeps the length of its edge", (): void => {
  const foot = one({ type: "turned", meridian: [[[1, -0.01], 0], [1, [0, 0.01]], [1, 1]] });
  for (const [radius, half] of [[0.05, 0.2], [0.3, 0.04]] as const) {
    const mesh = finishMesh(foot, cell(radius, half, radius));
    const { min, max } = read(mesh);
    near(min.y, -half);
    near(max.y, half);
    near(max.x, radius);
    near(Math.max(...radiiAt(mesh, -half)), radius - 0.01);
    near(Math.max(...radiiAt(mesh, 0.01 - half)), radius);
  }
});

for (const axis of AXES)
  test(`sections along ${axis} run counterclockwise over the two axes that follow it`, (): void => {
    const half: IAutoMovieVector3 = { x: 0.1, y: 0.2, z: 0.3 };
    const mesh = finishMesh(one({ type: "drawn", axis, stations: [
      { at: 0, section: { type: "polygon", points: [[-1, -1], [1, -1], [1, 1]] } }, { at: 1, scale: 0.5 },
    ] }), cell(half.x, half.y, half.z));
    const { min, max, volume } = read(mesh);
    // The frustum of a triangle that is half of the cell's rectangle at its foot.
    near(volume, 8 * half.x * half.y * half.z / 2 * (1 + 0.5 + 0.25) / 3);
    for (const key of AXES) {
      near(min[key], -half[key]);
      near(max[key], half[key]);
    }
  });

test("hollows take their own room from a body and open at the ends that they reach", (): void => {
  const full = { type: "rectangle" } as const;
  const window = { type: "rectangle", half: [0.5, 0.5] } as const;
  const drawn = (hollows: IAutoMovieModelDrawingFinish.IHollow[]): number => read(finishMesh(
    one({ type: "drawn", axis: "z", stations: [{ at: 0, section: full }, { at: 1 }], hollows }), cell(1, 1, 1))).volume;
  near(drawn([]), 8);
  near(drawn([{ section: window }]), 8 - 2);
  near(drawn([{ section: window, from: 0.75 }]), 8 - 0.5);
  near(drawn([{ section: window, from: 0.25, to: 0.5 }]), 8 - 0.5);
  // One that is told beyond the end opens in it.
  near(drawn([{ section: window, from: [1, -0.25], to: 2 }]), 8 - 0.25);
});

test("a smooth body passes its stations and bulges past the straight one", (): void => {
  const stations: IAutoMovieModelDrawingFinish.IStation[] = [
    { at: 0, section: { type: "ellipse" }, scale: 0.2 }, { at: 0.5, scale: 1 }, { at: 1, scale: 0.2 },
  ];
  const straight = read(finishMesh(one({ type: "drawn", axis: "y", stations }), cell(0.1, 0.1, 0.1)));
  const smooth = read(finishMesh(one({ type: "drawn", axis: "y", stations, smooth: true }), cell(0.1, 0.1, 0.1)));
  near(smooth.max.x, 0.1);
  near(smooth.max.x, straight.max.x);
  assert.ok(smooth.volume > straight.volume);
});

test("a body may run out into a point", (): void => {
  const { volume } = read(finishMesh(one({ type: "drawn", axis: "y", stations: [
    { at: 0, section: { type: "rectangle" } }, { at: 1, scale: 0 },
  ] }), cell(1, 1.5, 1)));
  near(volume, 4 * 3 / 3);
});

for (const [name, half, radius] of [["thin board", [0.2, 0.01, 0.3], 0.004], ["round-ended bar", [0.01, 0.2, 0.01], 0.01]] as const)
  test(`the ${name} loses only the room outside its round edges`, (): void => {
    const [x, y, z] = half;
    const { min, max, volume } = read(finishMesh(one({ type: "block", edge: radius }), cell(x, y, z)));
    near(min.x, -x);
    near(max.y, y);
    const [a, b, c] = [x, y, z].map((side) => 2 * (side - radius)) as [number, number, number];
    const wanted: number = a * b * c + 2 * radius * (a * b + b * c + c * a)
      + Math.PI * radius * radius * (a + b + c) + 4 / 3 * Math.PI * radius ** 3;
    // Straight sides lie within the round ones by at most the drawn deviation.
    near(volume, wanted, DRAWN_DEVIATION * 8 * (x * y + y * z + z * x));
    assert.ok(volume <= wanted + 1e-12);
  });

test("the four edges along the axis of a block may have a radius of their own", (): void => {
  const mesh = finishMesh(one({ type: "block", edge: 0.01, cut: true, corner: 0.5 }, "y"), cell(1, 0.1, 1));
  const { max } = read(mesh);
  near(max.x, 1);
  // The corner of the plan lies on the circle of its radius, not on the square.
  for (let i: number = 0; i < mesh.positions.length; i += 3) {
    const [x, z] = [Math.abs(mesh.positions[i]!), Math.abs(mesh.positions[i + 2]!)];
    if (x > 0.95 && z > 0.95) assert.ok(Math.hypot(x - 0.95, z - 0.95) <= 0.05 + 1e-9);
  }
});

test("a row draws one form and charges the full number of copies before reading the step", () => {
  let reads = 0;
  const frame = cell(1, 1, 1);
  const form: Form = { type: "block", cut: true, get edge() { ++reads; return 0.1; } };
  const row = (count: number, excess = false) => finishMesh({
    type: "finish", bodies: [{ form, repeat: { type: "row", count, step: {
      get x() {
        if (excess) assert.fail("An over-budget row reached placement.");
        return 3;
      },
    } } }],
  }, frame);
  const single = row(1);
  assert.equal(reads, 1);
  for (const count of [4, 8]) {
    reads = 0;
    const mesh = row(count);
    assert.equal(reads, 1);
    assert.equal(mesh.positions.length, count * single.positions.length);
    assert.equal(mesh.indices!.length, count * single.indices!.length);
    near(read(mesh).max.x, 1 + 3 * (count - 1));
  }
  const work = Math.max(single.positions.length / 3, single.indices!.length / 6);
  assert.throws(() => row(Math.floor(1_000_000 / work) + 1, true), /Drawing work budget exceeded/u);
});

test("copies stand round an axis or in a row and carry their own turn", (): void => {
  const stud: Form = { type: "block", unit: "shortest", edge: 0.5, cut: true };
  const size = { x: 0.1, y: 0.1, z: 0.2 };
  const round = read(finishMesh({ type: "finish", bodies: [
    { form: stud, size, at: { z: 0.7 }, repeat: { type: "round", axis: "x", count: 4 } },
  ] }, cell(1, 1, 1)));
  // The long side of a stud points away from the axis at each of the four places.
  for (const key of ["y", "z"] as const) {
    near(round.max[key], 0.9);
    near(round.min[key], -0.9);
  }
  near(round.max.x, 0.1);
  const single = read(finishMesh({ type: "finish", bodies: [{ form: stud, size }] }, cell(1, 1, 1))).volume;
  near(round.volume, 4 * single);
  const row = read(finishMesh({ type: "finish", unit: "x", bodies: [
    { form: stud, size, at: { y: -0.5 }, repeat: { type: "row", count: 3, step: { y: [0, 0.5] } } },
  ] }, cell(1, 2, 1)));
  near(row.min.y, -1.2);
  near(row.max.y, -1 + 2 * 0.5 + 0.2);
});

const flare: IAutoMovieModelShapeTube = { type: "tube", stations: [
  { y: 0, outer: 0.1, inner: 0.09 }, { y: 0.2, outer: 0.2, inner: 0.17 },
] };
const flared: IFinishCell = { middle: { x: 0, y: 0.1, z: 0 }, half: { x: 0.2, y: 0.1, z: 0.2 }, shape: flare };

test("the wall of a flared tube keeps its flare and its lip counts in its thickness", (): void => {
  const mesh = finishMesh(one({
    type: "turned", unit: "wall", wall: true,
    meridian: [[1, 0], [1, [1, -1]], [0.5, 1], [0, [1, -1]], [0, 0], [1, 0]],
  }), flared);
  read(mesh);
  near(Math.max(...radiiAt(mesh, -0.1)), 0.1);
  near(Math.min(...radiiAt(mesh, -0.1)), 0.09);
  // The wall is 10 mm thick where it is thinnest, so the lip begins 5 mm below the rim.
  near(Math.max(...radiiAt(mesh, 0.095)), 0.1975);
  near(Math.min(...radiiAt(mesh, 0.095)), 0.168);
  near(Math.max(...radiiAt(mesh, 0.1)), 0.185);
});

test("a vessel's wall may swell beyond the straight flare of its tube", (): void => {
  const mesh = finishMesh(one({ type: "turned", wall: true, meridian: [
    [1, 0], [1, 0.5, 0.8], [1, 1], [0, 1], [0, 0.5, 0.8], [0, 0], [1, 0],
  ] }), flared);
  read(mesh);
  // Eight tenths of the way from the foot to the rim, where the tube itself is halfway.
  near(Math.max(...radiiAt(mesh, 0)), 0.1 + 0.8 * 0.1);
  near(Math.min(...radiiAt(mesh, 0)), 0.09 + 0.8 * 0.08);
  near(Math.max(...radiiAt(mesh, 0.1)), 0.2);
});

test("a band in the wall of an oval dome follows both of its surfaces to the crown", (): void => {
  const radii: IAutoMovieVector3 = { x: 0.1, y: 0.12, z: 0.13 };
  const foot: number = radii.y * Math.sin(-10 * Math.PI / 180);
  const bowl: IFinishCell = {
    middle: { x: 0, y: (radii.y + foot) / 2, z: 0 }, half: { ...radii, y: (radii.y - foot) / 2 },
    shape: { type: "dome", radii, wall: 0.005, latitude: { from: -10, to: 90 } },
  };
  near(finishUnit("wall", bowl), 0.0025);
  const band = one({ type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]] });
  const mesh = finishMesh(band, bowl);
  const { max } = read(mesh);
  near(max.x, radii.x);
  near(max.z, radii.z);
  // One for a point on the outside. The inside is the same ellipsoid, as much smaller as its shortest axis is.
  const least: number = 1 - 0.005 / radii.x;
  const levels: readonly number[] = Array.from({ length: mesh.positions.length / 3 }, (_, i) => Math.hypot(
    mesh.positions[3 * i]! / radii.x, (mesh.positions[3 * i + 1]! + bowl.middle.y) / radii.y, mesh.positions[3 * i + 2]! / radii.z));
  for (const [i, level] of levels.entries())
    // The foot lies on the chord between two rows of points.
    if (mesh.positions[3 * i + 1]! + bowl.middle.y > foot + 1e-9)
      assert.ok(Math.abs(level - 1) <= 1e-9 || Math.abs(level - least) <= 1e-9, `${level}`);
    else near(Math.min(Math.abs(level - 1), Math.abs(level - least)) * radii.z, 0, DRAWN_DEVIATION);
  // No face lies further within its surface than a chord round the axis and one up the meridian leave it.
  const triangles: ArrayLike<number> = mesh.indices!;
  for (let i: number = 0; i < triangles.length; i += 3) {
    const corners: readonly number[] = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!];
    if (!corners.every((k) => Math.abs(levels[k]! - 1) <= 1e-9)) continue;
    const [x, y, z] = AXES.map((_, axis) => corners.reduce((sum, k) => sum + mesh.positions[3 * k + axis]!, 0) / 3);
    const level: number = Math.hypot(x! / radii.x, (y! + bowl.middle.y) / radii.y, z! / radii.z);
    assert.ok((1 - level) * radii.z <= 2 * DRAWN_DEVIATION, `${level}`);
  }
});

test("a meridian bends with a tube between its points and is straight beside a flare of its own", (): void => {
  const shape: IAutoMovieModelShapeTube = { type: "tube", stations: [
    { y: 0, outer: 0.1, inner: 0.08 }, { y: 0.1, outer: 0.05, inner: 0.03 }, { y: 0.2, outer: 0.1, inner: 0.08 },
  ] };
  const waist: IFinishCell = { middle: { x: 0, y: 0.1, z: 0 }, half: { x: 0.1, y: 0.1, z: 0.1 }, shape };
  const followed: readonly number[] = radiiAt(finishMesh(one({
    type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
  }), waist), 0);
  near(Math.max(...followed), 0.05);
  near(Math.min(...followed), 0.03);
  const straight: IAutoMovieMesh = finishMesh(one({
    type: "turned", wall: true, meridian: [[1, 0], [1, 1, 1], [0, 1, 1], [0, 0], [1, 0]],
  }), waist);
  read(straight);
  assert.deepEqual(radiiAt(straight, 0), []);
});

test("an outline may run round in either direction", (): void => {
  const corners = [[-1, -1], [1, -1], [1, 1]] as const;
  const drawn = (points: readonly (readonly [number, number])[]): number => read(finishMesh(one({
    type: "drawn", axis: "x", stations: [{ at: 0, section: { type: "polygon", points } }, { at: 1 }],
  }), cell(1, 1, 1))).volume;
  near(drawn(corners), 4);
  near(drawn([...corners].reverse()), 4);
});

test("a finish within a finish takes its body for its cell and reads the same part", (): void => {
  const band = one({ type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]] });
  const mesh = finishMesh({ type: "finish", unit: "y", bodies: [
    { form: band, size: { y: [0, 0.1] }, at: { y: [0, 0.5] } },
  ] }, flared);
  // The band stands from 0.14 to 0.16 m on the tube, which is 0.17 and 0.18 m wide there.
  near(read(mesh).min.y, 0.04);
  near(Math.max(...radiiAt(mesh, 0.04)), 0.17);
  near(Math.max(...radiiAt(mesh, 0.06)), 0.18);
});

test("a ring told in the wall of a solid, or of a body that is turned out of its tube, has no bore", (): void => {
  const bush = one({ type: "turned", unit: "wall", wall: true, meridian: [
    [1, 0], [1, [1, -1]], [0.5, 1], [0, 1], [0, 0], [1, 0],
  ] });
  // The wall is the radius, so the rim is cut from half of it on and by as much of the height.
  const solid = finishMesh(bush, cell(0.2, 0.3, 0.2));
  near(Math.max(...radiiAt(solid, 0.2)), 0.2);
  near(Math.max(...radiiAt(solid, 0.3)), 0.1);
  near(Math.min(...radiiAt(solid, 0.3)), 0);
  const { volume } = read(solid);
  near(volume / (Math.PI * (0.04 * 0.5 + 0.1 * (0.04 + 0.01 + 0.02) / 3)), 1, 4 * DRAWN_DEVIATION / 0.2);
  const [x, y, z] = [flared.half.x, flared.half.y, flared.half.z];
  near(read(finishMesh({ type: "finish", bodies: [{ form: bush, turn: { x: 90 } }] }, flared)).volume,
    read(finishMesh(bush, cell(x, y, z))).volume);
});

const rod = { type: "ellipse", half: [[0, 1], [0, 1]] } as const;

test("a bent bar runs straight between its turns and as thick through them", (): void => {
  const thick: number = 0.01;
  const bar = (bend?: number): ReturnType<typeof read> => read(finishMesh(one({
    type: "swept", unit: "z", stations: [{ at: 0, section: { type: "rectangle" } }],
    spine: { type: "line", first: "z", points: [[-1, -1, 0], [1, -1, 0], [1, 1, 0]], ...(bend && { bend }) },
  }), cell(0.2, 0.1, thick)));
  const area: number = 4 * thick * thick;
  const sharp = bar();
  near(sharp.volume, area * 0.6);
  near(sharp.max.x, 0.2 + thick);
  near(sharp.max.y, 0.1);
  near(sharp.max.z, thick);
  // A turn of 40 mm cuts its corner short by what the two straight ways are longer than the quarter circle.
  near(bar(4).volume, area * (0.6 - (2 - Math.PI / 2) * 0.04), area * 0.04 * 0.02);
  // The shorter of the two lengths bounds a turn that asks for more.
  near(bar(100).volume, bar(20).volume);
});

test("a band follows its arc with its breadth along the axis and ends square to it", (): void => {
  const mesh = finishMesh(one({ type: "swept", unit: "z",
    spine: { type: "arc", axis: "z", from: 0, to: 180, half: [[1, -0.1], [1, -0.1]] },
    stations: [{ at: 0, section: { type: "rectangle", half: [1, 0.1] } }],
  }), cell(0.1, 0.1, 0.02));
  const { min, max, volume } = read(mesh);
  near(max.z, 0.02);
  near(max.x, 0.1, DRAWN_DEVIATION);
  near(max.y, 0.1, DRAWN_DEVIATION);
  near(min.y, 0, DRAWN_DEVIATION);
  near(volume / (0.04 * 0.004 * Math.PI * 0.098), 1, 0.02);
});

test("a whole turn closes into a ring without ends", (): void => {
  for (const [from, section, area] of [
    [0, { type: "ellipse", half: [0.2, 0.1] }, Math.PI * 0.02],
    [30, { type: "rectangle", half: [0.2, 0.1] }, 0.08],
  ] as const) {
    const mesh = finishMesh(one({ type: "swept", spine: { type: "arc", axis: "z", from, to: from + 360 },
      stations: [{ at: 0, section }] }), cell(1, 1, 1));
    // By Pappus the volume is the section times the way of its middle.
    near(read(mesh).volume / (area * 2 * Math.PI), 1, 0.01);
    // Edges of a closed triangle mesh are half as many again as its triangles, so a ring has half as many points as triangles.
    const places: Set<string> = new Set();
    for (let i: number = 0; i < mesh.positions.length; i += 3)
      places.add([0, 1, 2].map((k) => Math.round(mesh.positions[i + k]! * 1e9)).join());
    assert.equal(places.size, mesh.indices!.length / 6);
  }
});

test("a smooth line passes its points in the stated directions and its sections keep their places along it", (): void => {
  const mesh = finishMesh(one({ type: "swept", unit: "y",
    spine: { type: "line", first: "y", points: [[-1, 0, 0], [0, 0, 1], [1, 0, 0]],
      smooth: { start: { x: 0, y: 0, z: 1 }, end: { x: 0, y: 0, z: -1 } } },
    stations: [{ at: 0, section: rod }, { at: [0, 1], scale: 0.5 }, { at: 1, scale: 0.5 }],
  }), cell(0.1, 0.01, 0.1));
  const { max } = read(mesh);
  near(max.z, 0.105, 2 * DRAWN_DEVIATION);
  // Both ends stand level, since the line leaves and arrives upright.
  const foot: number[] = [];
  for (let i: number = 0; i < mesh.positions.length; i += 3)
    if (Math.abs(mesh.positions[i + 2]!) <= 1e-9) foot.push(mesh.positions[i]!);
  near(Math.min(...foot), -0.11, DRAWN_DEVIATION);
  near(Math.max(...foot), 0.105, DRAWN_DEVIATION);
});

test("corners that ask for more than a narrow section has take what fits", (): void => {
  const { max, volume } = read(finishMesh(one({ type: "drawn", axis: "y", unit: "z", stations: [
    { at: 0, section: { type: "rectangle", round: 2 } }, { at: 1 },
  ] }), cell(0.1, 0.5, 0.3)));
  near(max.x, 0.1);
  near(volume, 0.2 * 0.4 + Math.PI * 0.01, 2 * Math.PI * 0.1 * DRAWN_DEVIATION);
});

test("a knurled grip on a tube leaves the bore open, and a knob beside it is whole", (): void => {
  const knurl: Form = { type: "drawn", axis: "y", bored: true, stations: [
    { at: 0, section: { type: "ribs", count: 24, pitch: [[0, 1], [0.5, 0.95]] } }, { at: 1 },
  ] };
  const mesh = finishMesh(one(knurl), flared);
  read(mesh);
  near(Math.max(...radiiAt(mesh, -0.1)), 0.2);
  near(Math.min(...radiiAt(mesh, -0.1)), 0.09);
  near(Math.min(...radiiAt(mesh, 0.1)), 0.17);
  const solid: number = read(finishMesh(one(knurl), cell(0.2, 0.1, 0.2))).volume;
  near(read(finishMesh({ type: "finish", bodies: [{ form: knurl, at: { x: 2 } }] }, flared)).volume, solid);
});

test("a coil touches the sides and the ends of its cell", (): void => {
  const { min, max, volume } = read(finishMesh(one({ type: "coil", axis: "x", turns: 4, wire: 0.05 }, "y"), cell(0.1, 0.05, 0.05)));
  near(max.x, 0.1, 2 * DRAWN_DEVIATION);
  near(min.x, -0.1, 2 * DRAWN_DEVIATION);
  near(max.y, 0.05, 2 * DRAWN_DEVIATION);
  const wire: number = 0.0025;
  const length: number = Math.hypot(2 * Math.PI * 4 * (0.05 - wire), 0.2 - 2 * wire);
  near(volume / (Math.PI * wire * wire * length), 1, 4 * DRAWN_DEVIATION / wire);
});

test("a worked edge follows the part's own outline and spares its hole", (): void => {
  const square = (half: number) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => ({ x: x!, y: y! + 1 }));
  const shape: IAutoMovieModelShape = { type: "extrusion", depth: 0.2, outer: square(1), holes: [square(0.5)] };
  const place: IFinishCell = { middle: { x: 0, y: 1, z: 0 }, half: { x: 1, y: 1, z: 0.1 }, shape };
  const plain = read(finishMesh(one({ type: "edge", stations: [[0, 0], [1, 0]] }), place));
  near(plain.volume, 0.2 * (4 - 1));
  near(plain.min.y, -1);
  near(plain.max.y, 1);
  const worked = finishMesh(one({ type: "edge", unit: "z", stations: [[0, 0.5], [0.25, 0], [1, 0]] }), place);
  read(worked);
  const faces: number[] = [];
  for (let i: number = 0; i < worked.positions.length; i += 3)
    if (worked.positions[i + 2] === -0.1) faces.push(worked.positions[i]!);
  near(Math.max(...faces), 0.95);
  near(Math.min(...faces.filter((x) => x > 0)), 0.5);
  // Round corners take the room between a square and its circles from the plate.
  const round = read(finishMesh(one({ type: "edge", round: 0.2, stations: [[0, 0], [1, 0]] }), place));
  near(round.volume, 0.2 * (3 - (4 - Math.PI) * 0.04), 0.2 * 2 * Math.PI * 0.2 * DRAWN_DEVIATION);
});

test("a round corner that points into the part keeps its circle outside", (): void => {
  const corner: IAutoMovieModelShape = { type: "extrusion", depth: 1,
    outer: [[-1, -1], [1, -1], [1, 0], [0, 0], [0, 1], [-1, 1]].map(([x, y]) => ({ x: x!, y: y! })) };
  const { volume } = read(finishMesh(one({ type: "edge", round: 0.1, stations: [[0, 0], [1, 0]] }), cell(1, 1, 0.5, corner)));
  // Five corners lose the room outside their circles, and the inner one gains as much.
  near(volume, 3 - 4 * (1 - Math.PI / 4) * 0.01, 2 * Math.PI * 0.1 * DRAWN_DEVIATION);
});

test("a recessed ellipsoid joins all six faces and keeps an inset on the chosen tile", (): void => {
  const form: IAutoMovieModelDrawingFinish.IRecessed = {
    type: "recessed", divisions: 2,
    places: [{ face: "-y", column: 0, row: 1 }],
    profile: [[0.8, 0], [0.6, 0.1], [0, 0.25]],
  };
  const mesh = finishMesh(one(form), cell(0.1, 0.2, 0.3));
  const { volume, min, max } = read(mesh);
  assert.ok(volume > 0);
  assert.deepEqual(min, { x: -0.1, y: -0.2, z: -0.3 });
  assert.deepEqual(max, { x: 0.1, y: 0.2, z: 0.3 });
  const bottom = new Set<string>();
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = mesh.positions[i]! / 0.1;
    const y = mesh.positions[i + 1]! / 0.2;
    const z = mesh.positions[i + 2]! / 0.3;
    if (Math.abs(Math.hypot(x, y, z) - 0.75) < 1e-12) {
      assert.ok(x > 0 && y < 0 && z > 0);
      bottom.add(`${x},${y},${z}`);
    }
  }
  assert.equal(bottom.size, 1);
});

test("rejects duplicate, misplaced, reversed and over-budget recesses before meshing", (): void => {
  const place = { face: "x", column: 0, row: 0 } as const;
  const draw = (change: Partial<IAutoMovieModelDrawingFinish.IRecessed>) => finishMesh(one({
    type: "recessed", divisions: 2, profile: [[0.8, 0], [0, 0.1]], ...change,
  }), cell(1, 1, 1));
  assert.throws(() => draw({ places: [place, place] }), /own place/u);
  assert.throws(() => draw({ places: [{ ...place, row: 2 }] }), /own place/u);
  assert.throws(() => draw({ profile: [[0.5, 0], [0.6, 0.2], [0, 0.3]] }), /narrow/u);
  assert.throws(() => draw({ profile: [[0.5, 0], [0, 1]] }), /centre/u);
  assert.throws(() => draw({ divisions: 100000 }), /budget/u);
});

test("statements that give no surface are told", (): void => {
  const fail = (form: Form, reason: RegExp): void =>
    void assert.throws(() => finishMesh(one(form), cell(1, 1, 1)), (error) => error instanceof RangeError && reason.test(error.message));
  const square = { type: "rectangle" } as const;
  fail({ type: "edge", stations: [[0, 0], [1, 0]] }, /extrusion/);
  fail({ type: "drawn", axis: "y", stations: [{ at: 0, section: { type: "rectangle", half: [[1, -2], 1] } }, { at: 1 }] }, /no inside/);
  fail({ type: "swept", spine: { type: "arc", from: 90, to: 0 }, stations: [{ at: 0, section: rod }] }, /up from/);
  fail({ type: "swept", spine: { type: "line", first: "x", points: [[0, 0, 0], [0, 0, 0]] }, stations: [{ at: 0, section: rod }] }, /one place/);
  fail({ type: "swept", spine: { type: "line", first: "x", bend: 1, smooth: {}, points: [[0, 0, 0], [0, 1, 0]] },
    stations: [{ at: 0, section: rod }] }, /no turns/);
  fail({ type: "drawn", axis: "y", stations: [{ at: 0 }, { at: 1 }] }, /first station/);
  fail({ type: "drawn", axis: "y", stations: [{ at: 0, section: square }, { at: 1, section: { type: "ellipse" } }] }, /one type/);
  fail({ type: "drawn", axis: "y", stations: [{ at: 1, section: square }, { at: 0 }] }, /lower end up/);
  fail({ type: "drawn", axis: "y", stations: [
    { at: 0, section: { type: "polygon", points: [[-1, -1], [1, -1], [1, 1]] } },
    { at: 1, section: { type: "polygon", points: [[-1, -1], [1, 1], [1, -1]] } }] }, /one direction/);
  fail({ type: "turned", meridian: [[1, 0], [1, 1, 0.5]] }, /flare/);
  fail({ type: "drawn", axis: "y", stations: [{ at: 0, section: square }, { at: 1 }],
    hollows: [{ section: { type: "rectangle", half: [2, 0.5] } }] }, /crosses/);
  fail({ type: "block", edge: 1.5 }, /half/);
  fail({ type: "coil", turns: 3, wire: 1 }, /thinner/);
});
