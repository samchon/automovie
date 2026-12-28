import { ulps } from "@automovie/config";
import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelForm } from "./IModelForm";
import { modelForms } from "./modelForms";
import { readTrackAt } from "./readTrackAt";
import { weighedExtrusion } from "./weighedExtrusion";

/** A square about the origin of its section. */
const square = (side: number): IAutoMovieVector2[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: x! * side / 2, y: y! * side / 2 }));
const volume = (forms: readonly IModelForm[]): number => forms.reduce((sum, form) => sum + form.volume, 0);

function build(shape: IAutoMovieModelShape): readonly IModelForm[] {
  const result = modelForms({ shape, physical: true });
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

/** Require a volume that differs by the rounding of each cell's mass integral alone. */
function assertVolume(forms: readonly IModelForm[], expected: number): void {
  const actual: number = volume(forms);
  assert.ok(Math.abs(actual - expected) <= ulps(expected, 64 * forms.length), `${actual} is not ${expected}`);
}

const along = (points: readonly IAutoMovieVector3[], closed?: true): IAutoMovieModelShapeExtrusion.ICourse =>
  ({ along: { points, join: "straight", ...(closed && { closed }) } });

describe("an outline along a course", () => {
  test("on one straight is the extrusion of that depth, holes and all", () => {
    const outer = square(2);
    const holes = [square(1)];
    assertVolume(build({ type: "extrusion", outer, holes, course: { along: { pieces: [{ length: 3 }] } } }), 9);
    assertVolume(build({ type: "extrusion", outer, holes, depth: 3 }), 9);
  });

  test("on an arc has the wedges between its sections, and more of them the wider it is", () => {
    const segments: number = 6;
    const forms = build({ type: "extrusion", outer: square(0.2),
      course: { along: { pieces: [{ radius: 1, turn: 90 }] }, segments } });
    assert.equal(forms.length, segments);
    // A wedge of an angle between two radii has half the difference of their squares times the sine.
    assertVolume(forms, segments * 0.2 * (1.1 ** 2 - 0.9 ** 2) / 2 * Math.sin(Math.PI / 2 / segments));
    // The line ends a radius to the side it turns to and a radius ahead.
    const track = forms[0]!.track!;
    assert.ok(JSON.parse(JSON.stringify(track)).length === track.length);
    const { position } = readTrackAt(track, Math.PI / 2);
    assert.ok(Math.abs(position.x - 1) <= ulps(1, 4) && Math.abs(position.z - 1) <= ulps(1, 4));
    const count = (side: number): number => build({ type: "extrusion", outer: square(side),
      course: { along: { pieces: [{ radius: 50, turn: 90 }] } } }).length;
    assert.ok(count(90) > count(0.1));
  });

  test("shares the corners of a mitre where a path turns at once, and closes on itself", () => {
    const bent = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }];
    // A mitred prism has its section times the length of its middle.
    assertVolume(build({ type: "extrusion", outer: square(0.2), course: along(bent) }), 0.04 * 2);
    const ring = build({ type: "extrusion", outer: square(0.2), course: along([...bent, { x: 1, y: 0, z: 0 }], true) });
    assert.equal(ring.length, 4);
    assertVolume(ring, 0.04 * 4);
    const back = modelForms({ physical: true, shape: { type: "extrusion", outer: square(0.2),
      course: along([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 }]) } });
    assert.ok(!back.success);
    assert.deepEqual(back.errors.map(({ segments }) => segments), [["course"]]);
    assert.match(back.errors[0]!.reason, /turns back on itself 1 m/);
    // Both lengths are whole and end square.
    assert.equal(back.value?.length, 2);
    assertVolume(back.value, 0.04 * 2);
  });

  test("opens like a bell with one thickness of its wall, and runs out to a point", () => {
    const flared = build({ type: "extrusion", outer: square(1), wall: { thickness: 0.1 }, course: {
      along: { pieces: [{ length: 3 }] }, stations: [{ at: 0, scale: 1 }, { at: 1, scale: 3 }] } });
    // The integral of s^2 - (s - 0.2)^2 for a side s from 1 to 3 over 3 metres.
    assertVolume(flared, 3 * (0.4 * 2 - 0.04));
    assertVolume(build({ type: "extrusion", outer: square(1), course: {
      along: { pieces: [{ length: 3 }] }, stations: [{ at: 0, scale: 1 }, { at: 1, scale: 0 }] } }), 1);
    // The size holds before the first station and beyond the last.
    assertVolume(build({ type: "extrusion", outer: square(1), course: {
      along: { pieces: [{ length: 1 }, { length: 2 }] },
      stations: [{ at: 1, scale: 1 }, { at: 1.5, scale: { x: 1, y: 2 } }] } }), 1 + 1.5 + 2);
  });

  test("keeps a course that turns more tightly than it reaches, and says what size fits", () => {
    const result = modelForms({ physical: true, shape: { type: "extrusion", outer: square(0.2),
      course: { along: { pieces: [{ radius: 0.05, turn: 90 }] } } } });
    assert.ok(!result.success && result.value?.length);
    assert.equal(result.errors.length, 1);
    assert.deepEqual(result.errors[0]!.segments, ["course"]);
    const fits = Number(/less than ([\d.e-]+) times/.exec(result.errors[0]!.reason)?.[1]);
    // The inner corner stands still where half the side is the radius.
    // Each length is a fifth of the radius, which leaves that much more of the rounding.
    assert.ok(Math.abs(fits - 0.5) <= ulps(0.5, 256), `${fits}`);
  });

  test("refuses what states no one solid", () => {
    const outer = square(1);
    const course: IAutoMovieModelShapeExtrusion.ICourse = { along: { pieces: [{ length: 1 }] } };
    for (const refused of [
      {}, { depth: 1, course },
      { course: { ...course, stations: [{ at: 2, scale: 1 }] } },
      { course: { ...course, stations: [{ at: 1, scale: 1 }, { at: 0, scale: 1 }] } },
      { course: { ...course, stations: [{ at: 0, scale: 0 }] } },
      { course: { ...course, segments: 0.5 } },
      { course, wall: { thickness: 0.5 } },
    ]) assert.ok(!modelForms({ physical: true, shape: { type: "extrusion", outer, ...refused } }).success, JSON.stringify(refused));
  });
});

describe("an outline of an open size", () => {
  const density: number = 700;
  const weight = { density };
  const mass: number = 0.9;

  /** Require that a shape weighs what its size was found from. */
  function assertMass(shape: Omit<IAutoMovieModelShapeExtrusion, "type" | "weight">): IAutoMovieModelShapeExtrusion {
    const sized = weighedExtrusion({ type: "extrusion", ...shape, weight }, mass);
    assert.equal(sized.weight, undefined);
    const forms = build(sized);
    assert.ok(Math.abs(volume(forms) * density - mass) <= ulps(mass, 256 * forms.length), `${volume(forms) * density}`);
    return sized;
  }

  test("has the size at which the solid weighs what was read", () => {
    // Beside its course, a section on a bend grows by the third power too.
    const aside = square(1).map(({ x, y }) => ({ x: x + 0.3, y }));
    assertMass({ outer: aside, course: { along: { pieces: [{ length: 0.5 }, { radius: 2, turn: 30 }] } } });
    assertMass({ outer: square(1), holes: [square(0.5)], course: { along: { pieces: [{ length: 0.8 }] },
      stations: [{ at: 0, scale: 1 }, { at: 1, scale: 0.5 }] } });
    const rod = assertMass({ outer: [{ center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 360 }], depth: 1 });
    // The arc stays an arc, a little larger than the circle of that area.
    const arc = rod.outer[0]!;
    assert.ok("center" in arc && "y" in arc.radii);
    const circle: number = Math.sqrt(mass / density / Math.PI);
    assert.ok(arc.radii.x > circle && arc.radii.x < 1.05 * circle, `${arc.radii.x}`);
  });

  test("keeps the thickness of its wall", () => {
    const sized = assertMass({ outer: square(1), wall: { thickness: 0.002 }, depth: 1.5 });
    // The area between the squares is four times the thickness times the side less the thickness.
    const side: number = mass / density / 1.5 / (4 * 0.002) + 0.002;
    const [a, b] = sized.outer as readonly IAutoMovieVector2[];
    assert.ok(Math.abs(b!.x - a!.x - side) <= ulps(1, 64), `${b!.x - a!.x} is not ${side}`);
  });

  test("is told where no size gives the mass", () => {
    assert.throws(() => weighedExtrusion({ type: "extrusion", outer: square(1), depth: 1, weight }, 0), /positive mass/);
    assert.ok(!modelForms({ physical: true, shape: { type: "extrusion", outer: square(1), depth: 1, weight } }).success);
  });

  test("weighedExtrusion reuses the unit-scale section build and solves large and small scales with bounded work", () => {
    let stationReads: number = 0;
    const pieces = Array.from({ length: 16 }, () => ({ length: 0.1 }));
    const stations = Array.from({ length: 17 }, (_, i) => ({
      get at(): number {
        ++stationReads;
        return i;
      },
      scale: 1 + 0.02 * i,
    }));
    const sizedSmall = assertMass({
      outer: square(2),
      course: { along: { pieces }, stations },
    });
    assert.ok(sizedSmall.outer.length === 4);
    // Old coursedSections scanned all 17 stations per piece (16*17=272 per build) across 10 builds (>2700 reads).
    // Monotone cursor + reused size=1 build keeps reads bounded (<= 8 builds * ~35 reads).
    assert.ok(stationReads <= 400, `coursedSections read station.at ${stationReads} times`);
    // Positive control: size requiring multiple doublings (mass >> initial volume).
    const heavy = weighedExtrusion(
      { type: "extrusion", outer: square(0.1), depth: 0.5, weight },
      50,
    );
    const forms = build(heavy);
    assert.ok(Math.abs(volume(forms) * density - 50) <= ulps(50, 256 * forms.length));
  });
});

describe("a loft with a recess or an opening", () => {
  const at = (row: readonly IAutoMovieVector2[], y: number): IAutoMovieVector3[] => row.map(({ x, y: z }) => ({ x, y, z }));

  test("keeps the fuller of a blade open", () => {
    // A bar of 2 by 1 with a groove of 1 by 0.5 along it.
    const row = [[0, 0], [2, 0], [2, 1], [1.5, 1], [1.5, 0.5], [0.5, 0.5], [0.5, 1], [0, 1]].map(([x, y]) => ({ x: x!, y: y! }));
    for (const ring of [row, [...row].reverse()])
      assertVolume(build({ type: "loft", outer: [at(ring, 0), at(ring, 1), at(ring, 3)] }), 1.5 * 3);
  });

  test("lets an eye change its size on its way through", () => {
    const outer = [at(square(2), 0), at(square(2), 3)];
    assertVolume(build({ type: "loft", outer, holes: [[at(square(1), 0), at(square(0.5), 3)]] }), 12 - 1.75);
    for (const refused of [
      { holes: [[at(square(1), 0)]] },
      { holes: [[at(square(1), 0), at(square(3), 3)]], inner: outer },
      { holes: [[at(square(3), 0), at(square(3), 3)]] },
    ]) assert.ok(!modelForms({ physical: true, shape: { type: "loft", outer, ...refused } }).success);
  });

  test("parts a self-crossing loft or coursed outline and builds what has volume with a finding", () => {
    const bowtie: IAutoMovieVector2[] = [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }];
    const loft = modelForms({ physical: true, shape: { type: "loft", outer: [at(bowtie, 0), at(bowtie, 2)] } });
    assert.ok(!loft.success && loft.value && loft.value.length > 0);
    assert.match(loft.errors[0]!.reason, /crosses itself/);
    assertVolume(loft.value, 4);

    const coursed = modelForms({
      physical: true,
      shape: { type: "extrusion", outer: bowtie, course: { along: { pieces: [{ length: 2 }] } } },
    });
    assert.ok(!coursed.success && coursed.value && coursed.value.length > 0);
    assert.match(coursed.errors[0]!.reason, /crosses itself/);
    assertVolume(coursed.value, 4);

    const thickWall = modelForms({
      physical: true,
      shape: { type: "extrusion", outer: square(1), wall: { thickness: 0.5 }, course: { along: { pieces: [{ length: 1 }] } } },
    });
    assert.ok(!thickWall.success && thickWall.value && thickWall.value.length > 0);
    assert.match(thickWall.errors[0]!.reason, /leaves no room/);
  });
});
