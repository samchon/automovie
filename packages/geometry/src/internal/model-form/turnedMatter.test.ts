import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieModelShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion";
import type { IModelForm } from "./IModelForm";
import { modelForms } from "./modelForms";

type Whole = {
  readonly volume: number;
  readonly centre: IAutoMovieVector3;
  /** Second moments of the volume about its centroid over the volume, by pairs of axes. */
  readonly tensor: readonly (readonly number[])[];
};

const build = (shape: IAutoMovieModelShape): readonly IModelForm[] => {
  const made = modelForms({ shape, physical: true });
  assert.ok(made.success, JSON.stringify(made));
  return made.value;
};

/** The forms of a shape as one body. */
const whole = (forms: readonly IModelForm[]): Whole => {
  const rows = forms.map((form): IAutoMovieCombinePhysicalMassProperties.IPart => ({
    mass: form.volume,
    centerOfMass: preparePoint({ position: form.frame.translation, rotation: form.frame.rotation })(form.centroid),
    inertia: { x: form.unit.x * form.volume, y: form.unit.y * form.volume, z: form.unit.z * form.volume },
    inertiaRotation: multiply(form.frame.rotation, form.inertiaRotation),
  }));
  const volume: number = rows.reduce((sum, { mass }) => sum + mass, 0);
  const middle = (axis: "x" | "y" | "z"): number =>
    rows.reduce((sum, { mass, centerOfMass }) => sum + mass * centerOfMass[axis], 0) / volume;
  const centre: IAutoMovieVector3 = { x: middle("x"), y: middle("y"), z: middle("z") };
  const tensor = preparePhysicalInertiaTensor(rows)(rows, centre).map((row) => row.map((value) => value / volume));
  return { volume, centre, tensor };
};

const same = (actual: number, expected: number, scale: number, name: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12 * scale, `${name}: ${actual} against ${expected}`);

const { PI } = Math;
const post = (outer: number, height: number, inner?: number): IAutoMovieModelShape => ({
  type: "tube",
  stations: [0, height].map((y) => ({ y, outer, ...(inner !== undefined && { inner }) })),
});

test("a round shape weighs, balances and turns as its formula says", (): void => {
  // Volume, height of the centroid, and the moments about X and Y through it over the volume.
  const cases: readonly (readonly [string, IAutoMovieModelShape, number, number, number, number])[] = [
    ["post", post(0.3, 0.8), PI * 0.09 * 0.8, 0.4, 0.09 / 4 + 0.64 / 12, 0.09 / 2],
    ["pipe", post(0.3, 0.8, 0.2), PI * 0.05 * 0.8, 0.4, 0.13 / 4 + 0.64 / 12, 0.13 / 2],
    ["faced pipe", { ...post(0.3, 0.8, 0.2), radii: "face" } as IAutoMovieModelShape, PI * 0.05 * 0.8, 0.4, 0.13 / 4 + 0.64 / 12, 0.13 / 2],
    ["tip", { type: "tube", stations: [{ y: 1, outer: 0.3 }, { y: 1.8, outer: 0 }] },
      PI * 0.09 * 0.8 / 3, 1.2, 3 * 0.09 / 20 + 3 * 0.64 / 80, 3 * 0.09 / 10],
    // A right triangle of 0.1 by 0.3 with its middle 0.4 from the axis, by Guldin's theorem.
    ["wedge ring", { type: "ring", profile: [{ x: 11 / 30, y: 0 }, { x: 14 / 30, y: 0 }, { x: 11 / 30, y: 0.3 }] },
      2 * PI * 0.4 * 0.015, 0.1 - 0.3 * 0.1 / 36 / 0.4, NaN, NaN],
    ["hoop", { type: "torus", radius: 0.5, tube: 0.05 },
      2 * PI * PI * 0.5 * 0.0025, 0, 0.25 / 2 + 5 * 0.0025 / 8, 0.25 + 3 * 0.0025 / 4],
    ["round hoop", { type: "torus", radius: 0.5, tube: 0.05, round: true },
      2 * PI * PI * 0.5 * 0.0025, 0, 0.25 / 2 + 5 * 0.0025 / 8, 0.25 + 3 * 0.0025 / 4],
    ["oval ball", { type: "ellipsoid", radii: { x: 0.2, y: 0.1, z: 0.3 } },
      4 / 3 * PI * 0.006, 0, (0.01 + 0.09) / 5, (0.04 + 0.09) / 5],
    ["bowl", { type: "dome", radii: { x: 0.2, y: 0.2, z: 0.2 }, wall: 0.05, latitude: { from: 0, to: 90 } },
      2 / 3 * PI * (0.2 ** 3 - 0.15 ** 3), 3 / 8 * (0.2 ** 4 - 0.15 ** 4) / (0.2 ** 3 - 0.15 ** 3), NaN,
      2 / 5 * (0.2 ** 5 - 0.15 ** 5) / (0.2 ** 3 - 0.15 ** 3)],
    ["bar", { type: "oval", across: 0.1, along: 0.06, from: { part: null }, to: { part: null, offset: { y: 0.4 } } },
      PI * 0.1 * 0.06 * 0.4, 0.2, 0.0036 / 4 + 0.16 / 12, (0.01 + 0.0036) / 4],
    // Half a ball on each end of a bar of no more than a rounding's length is an ellipsoid.
    ["domed bar", { type: "oval", across: 0.1, along: 0.06, from: { part: null }, to: { part: null, offset: { y: 0.4 } }, start: 0.2, end: 0.2 },
      PI * 0.006 * (0.4 + 0.8 / 3), 0.2, NaN, (0.01 + 0.0036) * (0.4 / 4 + 0.8 / 15) / (0.4 + 0.8 / 3)],
  ];
  for (const [name, shape, volume, height, level, upright] of cases) {
    const forms: readonly IModelForm[] = build(shape);
    const found: Whole = whole(forms);
    same(found.volume, volume, volume, `${name} volume`);
    same(found.centre.y, height, 1, `${name} height`);
    same(found.centre.x, 0, 1, `${name} x`);
    same(found.centre.z, 0, 1, `${name} z`);
    if (level === level) same(found.tensor[0]![0]!, level, 1, `${name} about X`);
    if (upright === upright) same(found.tensor[1]![1]!, upright, 1, `${name} about Y`);
    // The facets take 0.2 to 3 percent less, which is what the formula makes good.
    const drawn: number = forms.reduce((sum, { cell }) => sum + (cell?.volume ?? 0), 0);
    if (drawn > 0) assert.ok(drawn < volume * 0.999 || name === "faced pipe", `${name} is drawn with ${drawn}`);
  }
});

test("a part of a turn has the matter of its angle, and ends that stand out add theirs", (): void => {
  // Half of a post balances 4 r / 3 pi off its flat side.
  const half: Whole = whole(build({ ...post(0.3, 0.8), arc: { from: -90, to: 90 } } as IAutoMovieModelShape));
  same(half.volume, PI * 0.09 * 0.4, 1, "half post");
  same(half.centre.x, 0.4 / PI, 1, "half post x");
  same(half.centre.z, 0, 1, "half post z");
  same(half.tensor[1]![1]!, 0.045 - (0.4 / PI) ** 2, 1, "half post about Y");

  // A quarter of an ellipsoid balances 3/8 of each semi-axis off its two flat sides.
  const radii = { x: 0.2, y: 0.1, z: 0.3 };
  const quarter: Whole = whole(build({ type: "ellipsoid", radii, arc: { from: 0, to: 90 } }));
  same(quarter.volume, PI * 0.006 / 3, 1, "quarter");
  same(quarter.centre.x, 0.075, 1, "quarter x");
  same(quarter.centre.z, 0.1125, 1, "quarter z");
  // Three quarters come as wedges, and with the fourth they are the whole.
  const rest: Whole = whole(build({ type: "ellipsoid", radii, arc: { from: 90, to: 360 } }));
  same(rest.volume, PI * 0.006, 1, "three quarters");
  same(rest.centre.x, -0.025, 1, "three quarters x");

  // Half a hoop and the two half balls on its ends, 3/8 of a radius beyond them.
  const open = { type: "torus", radius: 0.5, tube: 0.05, arc: { from: 0, to: 180 } } as const;
  const bare: Whole = whole(build(open));
  const bent: Whole = whole(build({ ...open, round: true }));
  const ball: number = 4 / 3 * PI * 0.05 ** 3;
  const hoop: number = PI * PI * 0.5 * 0.0025;
  same(bare.volume, hoop, 1, "half hoop");
  same(bare.centre.z, 2 * (0.25 + 0.0025 / 4) / (PI * 0.5), 1, "half hoop z");
  same(bent.volume, hoop + ball, 1, "capped half hoop");
  same(bent.centre.x, 0, 1, "capped half hoop x");
  same(bent.centre.z, (hoop * bare.centre.z - ball * 3 * 0.05 / 8) / (hoop + ball), 1, "capped half hoop z");
});

test("a shape that states its facets is that polygon", (): void => {
  const nut: Whole = whole(build({ ...post(0.01, 0.008), segments: 6 } as IAutoMovieModelShape));
  same(nut.volume, 3 * Math.sqrt(3) / 2 * 0.0001 * 0.008, 1e-3, "nut");
  // A bar of four flat sides along an exact circle.
  const square: Whole = whole(build({ type: "torus", radius: 0.5, tube: 0.05, sides: 4 }));
  same(square.volume, 2 * PI * 0.5 * 2 * 0.0025, 1, "square hoop");
  const pebble: number = build({ type: "ellipsoid", radii: { x: 1, y: 1, z: 1 }, longitudes: 4, latitudes: 2 })[0]!.volume;
  same(pebble, 4 / 3, 1, "octahedron");
});
