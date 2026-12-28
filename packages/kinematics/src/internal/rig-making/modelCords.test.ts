import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCompiledModel, IAutoMovieRigLooseCord, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import { modelRig } from "./modelRig";

function measured(result: IAutoMovieStagingResult<number>): number {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

const cordCurvature = (from: IAutoMovieVector3, to: IAutoMovieVector3, length: number): number =>
  measured(AutoMoviePhysicsCordMechanics.catenaryCurvature({ from, to, length }));
const cordError = (curvature: number, piece: number): number =>
  measured(AutoMoviePhysicsCordMechanics.chordError({ curvature, piece }));
const cordPiece = (curvature: number, deviation: number): number =>
  measured(AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({ curvature, deviation }));

const upright = { x: 0, y: 0, z: 0, w: 1 };
const frame = (x: number, y: number, z: number) => ({ translation: { x, y, z }, rotation: upright, scale: { x: 1, y: 1, z: 1 } });

const line: IAutoMovieCompiledModel.ILine = {
  id: "rope", radius: 0.005, section: null, length: 2,
  from: { type: "part", part: "mast", at: { x: 0, y: 0.5, z: 0 } },
  to: { type: "affordance", affordance: "eye" },
  matter: { stretch: 8000, bend: 0, twist: 0.001, damping: 0.1, source: "test" },
};

/** A rope of 2 m from a mast to the end of a boom, 1.2 m away. */
const crane: IModelSource = modelSource({
  affordances: [{ id: "eye", rides: "slew", extent: null, surface: { type: "point" }, frame: frame(1.2, 3, 0) }],
  features: [{ source: { path: ["mast"] }, partId: "mast", cells: [], frame: frame(0, 2.5, 0) }],
  fixedParts: ["mast", "rope"],
  frictions: { rope: [{ against: "steel", static: 0.2, kinetic: 0.2, source: "test" }] },
  joints: [{
    id: "slew", kind: "hinge", parent: null, parts: ["boom"], rest: frame(0.2, 3, 0),
    axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
  }],
  lines: [line],
  masses: { mast: 0, boom: 0, rope: 0.5 },
});

function read(source: IModelSource): { readonly rig: IMadeRig; readonly cord: IAutoMovieRigLooseCord | undefined; readonly warnings: number } {
  const result = modelRig(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [cord] = result.value.loose ?? [];
  assert.ok(cord === undefined || cord.type === "cord");
  return { rig: result.value, cord, warnings: result.warnings?.length ?? 0 };
}

function pointsOf({ rest }: IAutoMovieRigLooseCord): readonly IAutoMovieVector3[] {
  return Array.from({ length: rest.length / 3 }, (_, index) => ({ x: rest[3 * index]!, y: rest[3 * index + 1]!, z: rest[3 * index + 2]! }));
}

const steps = (points: readonly IAutoMovieVector3[]): readonly number[] =>
  points.slice(1).map((point, index) => AutoMovieGeometryVector3.distance(points[index]!, point));

describe("The miss of the pieces of a hanging cord", (): void => {
  test("is at least the sagitta of the catenary at its lowest point and falls with the square of the piece", (): void => {
    // A catenary of the parameter a over the width w is 2 a sinh(w / 2 a) long.
    const [a, width] = [0.5, 1.2];
    const exponent: number = width / 2 / a;
    const length: number = a * (AutoMovieGeometryMath.exp(exponent) - AutoMovieGeometryMath.exp(-exponent));
    const [from, to] = [{ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: width }];
    const curvature: number = cordCurvature(from, to, length);
    const [coarse, fine] = [cordError(curvature, 0.04), cordError(curvature, 0.02)];
    // Its lowest point has the radius a; exact circular-arc sagitta is R - sqrt(R^2 - (p / 2)^2).
    const sagitta: number = (0.04 * 0.04) / (8 * a);
    const radius: number = 1 / curvature;
    const exactCoarse: number = radius - Math.sqrt(radius * radius - 0.02 * 0.02);
    const exactFine: number = radius - Math.sqrt(radius * radius - 0.01 * 0.01);
    assert.ok(coarse >= sagitta && coarse < 1.1 * sagitta);
    assert.ok(nclose(coarse, exactCoarse, 1e-12));
    assert.ok(nclose(fine, exactFine, 1e-12));
    // In the small-chord regime (p * curvature << 1), halving the chord quarters the sagitta.
    const [smallCoarse, smallFine] = [cordError(curvature, 0.004), cordError(curvature, 0.002)];
    assert.ok(nclose(smallCoarse / smallFine, 4, 1e-4));
  });

  test("is nothing on a tight cord and half a piece where the cord hangs folded", (): void => {
    const [low, high] = [{ x: 0, y: 0, z: 0 }, { x: 0.6, y: 0.8, z: 0 }];
    // The slack of a tight cord is the rounding of its length, which enters by its root.
    assert.ok(cordError(cordCurvature(low, high, 1), 0.1) < 0.001);
    assert.equal(cordError(cordCurvature(low, { x: 0, y: 1, z: 0 }, 1.5), 0.1), 0.05);
    assert.equal(cordError(cordCurvature(low, low, 1.5), 0.1), 0.05);
  });

  test("equals a stated distance for the longest piece that keeps it", (): void => {
    for (const curvature of [0.01, 2, 1000, Infinity])
      assert.ok(nclose(cordError(curvature, cordPiece(curvature, 0.001)), 0.001, 0.000001));
    assert.equal(cordPiece(0, 0.001), Infinity);
  });
});

describe("A line of a model with matter and a length", (): void => {
  test("locates an unrepresentable subdivision and keeps the other cord", (): void => {
    const dense = { ...line, id: "dense", deviation: 1e-50 };
    const result = modelRig({ ...crane, lines: [line, dense], masses: { ...crane.masses, dense: 1 } });
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["lines", 1]]]);
    assert.deepEqual(result.value.loose?.map(({ id }) => id), ["rope"]);
  });

  test("locates a flat section too stiff to represent and keeps its area", (): void => {
    const section = { width: 0.04, thickness: 0.002, across: { x: 0, y: 0, z: 1 } };
    const strap = { ...line, radius: null, section, matter: { ...line.matter!, bend: Number.MAX_VALUE } };
    const result = modelRig({ ...crane, lines: [strap] });
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["lines", 0, "section"]]]);
    const [cord] = result.value.loose!;
    assert.ok(cord?.type === "cord");
    assert.equal(cord.flat, undefined);
    assert.ok(nclose(Math.PI * cord.radius * cord.radius, section.width * section.thickness, 1e-12));
  });

  test("locates assumed counts and gravity and isolates a refused line", (): void => {
    const broken = { ...line, id: "broken", matter: { ...line.matter!, bend: -1 } };
    const result = modelRig({ ...crane, lines: [line, broken], masses: { ...crane.masses, broken: 1 } });
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["range", ["lines", 1], -1],
    ]);
    assert.deepEqual(result.value.loose?.map(({ id }) => id), ["rope"]);
    assert.deepEqual(result.warnings?.filter(({ kind, segments }) =>
      kind === "missing" && segments[0] === "lines" && segments[1] === 0,
    ).map(({ value }) => value), [null, 2, 32]);
  });

  test("is a straight cord without a load, whose ends the links hold where they are made fast", (): void => {
    const { rig, cord, warnings } = read(crane);
    assert.ok(cord !== undefined);
    const points = pointsOf(cord);
    const last: number = points.length - 1;
    assert.ok(nclose(AutoMovieGeometryVector3.distance(points[0]!, points[last]!), 2, 0.001));
    assert.ok(nclose(steps(points).reduce((sum, step) => sum + step, 0), 2, 0.001));
    // The boom turns at x 0.2 and height 3, so its eye stands 1 m along its own frame.
    assert.deepEqual(cord.fixed.map(({ link, points: own }) => [link, [...own]]), [["root", [0]], ["slew", [last]]]);
    for (const [index, place] of [[0, [0, 3, 0]], [1, [1, 0, 0]]] as const)
      place.forEach((value, axis) => assert.ok(nclose(cord.fixed[index]!.at![axis]!, value, 0.001)));
    assert.deepEqual([cord.density, cord.radius, cord.stretch, cord.twist, cord.damping], [0.25, 0.005, 8000, 0.001, 0.1]);
    assert.equal(cord.material, "rope#surface");
    assert.deepEqual(rig.materials, [{ id: "rope#surface", pairs: [{ with: "steel", friction: 0.2 }] }]);
    // What the pieces miss is told.
    assert.equal(warnings, 4);
  });

  test("two cords sharing one eye keep their own inner points", () => {
    const { rig } = read({
      ...crane,
      fixedParts: [...crane.fixedParts, "tail"],
      masses: { ...crane.masses, tail: 0.5 },
      lines: [line, { ...line, id: "tail", to: { type: "affordance", affordance: "eye", overhang: 0.3 } }],
    });
    const [rope, tail] = rig.loose ?? [];
    assert.ok(rope?.type === "cord" && tail?.type === "cord");
    assert.deepEqual(rope.fixed.map(({ link }) => link), ["root", "slew"]);
    assert.deepEqual(tail.fixed.map(({ link }) => link), ["root", "slew"]);
    assert.equal(rope.fixed[1]!.points[0], rope.rest.length / 3 - 1);
    assert.ok(tail.fixed[1]!.points[0]! < tail.rest.length / 3 - 1);
    assert.deepEqual(rope.fixed[1]!.at, tail.fixed[1]!.at);
  });

  test("runs on beyond a site in its whole length and is held at an inner point", (): void => {
    const { cord } = read({ ...crane, lines: [{ ...line, to: { type: "affordance", affordance: "eye", overhang: 0.3 } }] });
    const points = pointsOf(cord!);
    const [held] = cord!.fixed[1]!.points;
    assert.ok(held! < points.length - 1);
    const lengths = steps(points);
    assert.ok(nclose(lengths.slice(0, held).reduce((sum, step) => sum + step, 0), 1.7, 0.001));
    assert.ok(nclose(lengths.slice(held).reduce((sum, step) => sum + step, 0), 0.3, 0.001));
    assert.equal(cord!.density, 0.25);
  });

  test("is held by one link at both ends where both are made fast to it", (): void => {
    const { cord } = read({ ...crane, lines: [{ ...line, to: { type: "part", part: "mast", at: { x: 0.4, y: 0.5, z: 0 } } }] });
    const [hold, ...others] = cord!.fixed;
    assert.deepEqual([hold!.link, [...hold!.points], others], ["root", [0, cord!.rest.length / 3 - 1], []]);
    [0, 3, 0, 0.4, 3, 0].forEach((value, index) => assert.ok(nclose(hold!.at![index]!, value, 0.001)));
  });

  test("has fewer pieces the stiffer it is, and never less than two", (): void => {
    const count = (bend: number): number =>
      pointsOf(read({ ...crane, lines: [{ ...line, matter: { ...line.matter!, bend } }] }).cord!).length - 1;
    // Weight 0.25 · 9.80665 N/m. A stiffness of a thousandth of it bends over 0.1 m, so 0.05 m or 2 m / 32 is a piece.
    assert.equal(count(0.25 * 9.80665 * 1e-3), 32);
    // Bends over 0.4 m, so 0.2 m is a piece.
    assert.ok([10, 11].includes(count(0.25 * 9.80665 * 0.064)));
    assert.equal(count(1e6), 2);
  });

  test("has as many pieces as its stated deviation needs, and never fewer than without one", (): void => {
    const cordOf = (deviation?: number): IAutoMovieRigLooseCord =>
      read({ ...crane, lines: [{ ...line, ...(deviation !== undefined && { deviation }) }] }).cord!;
    const curvature: number = cordCurvature({ x: 0, y: 3, z: 0 }, { x: 1.2, y: 3, z: 0 }, 2);
    for (const deviation of [1e-4, 1e-5]) {
      const longest: number = Math.max(...steps(pointsOf(cordOf(deviation))));
      assert.ok(cordError(curvature, longest) <= deviation * (1 + 0.001));
      // One piece less would miss by more.
      const count: number = Math.round(2 / longest);
      assert.ok(cordError(curvature, 2 / (count - 1)) > deviation);
    }
    assert.deepEqual(cordOf(1).rest, cordOf().rest);
  });

  test("has the radius of its cross section when it is flat, and bends hard within its flat side", (): void => {
    const strap = { width: 0.04, thickness: 0.002, across: { x: 0, y: 0, z: 1 } };
    const { cord, warnings } = read({ ...crane, lines: [{ ...line, radius: null, section: strap, matter: { ...line.matter!, bend: 0.001 } }] });
    assert.ok(nclose(Math.PI * cord!.radius * cord!.radius, 0.04 * 0.002, 0.0000001));
    // The second moment of a rectangle grows with the cube of the side that lies in the bend.
    assert.ok(nclose(cord!.flat!.bend / cord!.bend, (0.04 * 0.04 * 0.04 * 0.002) / (0.002 * 0.002 * 0.002 * 0.04), 0.001));
    const [first, second] = pointsOf(cord!);
    const [x, y, z] = [...cord!.flat!.out] as [number, number, number];
    assert.equal(cord!.flat!.out.length, cord!.rest.length - 3);
    // Out of the flat side is square to the line and to the width.
    assert.ok(nclose(AutoMovieGeometryVector3.dot({ x, y, z }, AutoMovieGeometryVector3.subtract(second!, first!)), 0, 0.000001));
    assert.ok(nclose(z, 0, 0.000001) && nclose(AutoMovieGeometryMath.hypot(x, y, z), 1, 0.000001));
    assert.equal(warnings, 5);
  });

  test("bends to all sides alike when its width lies along it", (): void => {
    const across = AutoMovieGeometryVector3.subtract({ x: 1.2, y: 3, z: 0 }, { x: 0, y: 3, z: 0 });
    const { cord, warnings } = read({ ...crane, lines: [{ ...line, radius: null, section: { width: 0.04, thickness: 0.002, across } }] });
    assert.equal(cord!.flat, undefined);
    assert.equal(warnings, 5);
  });

  test("is named and drawn only without matter and without a length", (): void => {
    for (const given of [{ matter: null }, { length: null }]) {
      const { cord, warnings } = read({ ...crane, lines: [{ ...line, ...given }] });
      assert.deepEqual([cord, warnings], [undefined, 1]);
    }
  });

  test("is reported and reaches from hold to hold where it is too short and cannot stretch", (): void => {
    const short = (stretch: number | null, length: number): IModelSource =>
      ({ ...crane, lines: [{ ...line, length, matter: { ...line.matter!, stretch } }] });
    const mended = modelRig(short(null, 1));
    assert.ok(!mended.success);
    assert.deepEqual(mended.errors.map(({ kind, value }) => [kind, value]), [["conflict", "rope"]]);
    const [cord] = mended.value.loose!;
    assert.ok(cord?.type === "cord");
    const lengths: number = steps(pointsOf(cord)).reduce((sum, step) => sum + step, 0);
    assert.ok(nclose(lengths, 1.2, 0.001) && nclose(lengths * cord.density, 0.5, 0.001));
    // Both holds at one place and more overhang than length leave nothing to hang between them.
    const eye = { type: "affordance", affordance: "eye", overhang: 0.6 } as const;
    const folded = modelRig({ ...crane, lines: [{ ...line, length: 1, from: eye, to: eye }] });
    assert.ok(!folded.success);
    assert.deepEqual([folded.errors.map(({ kind }) => kind), folded.value.loose], [["conflict"], undefined]);
    const stretched = read(short(8000, 1)).cord;
    assert.ok(stretched !== undefined);
    assert.ok(nclose(stretched.density, 0.5, 1e-12));
    assert.ok(read(short(null, 1.2)).cord !== undefined);
  });
});
