import {
  AutoMovieEngineConstruction,
  AutoMovieEngineConstructionSeeds,
  AutoMovieEngineConstructionWidths,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieResult,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidJoin,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionChecks } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionChecks";
import { ConstructionShapes } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionShapes";

/**
 * A merge join traced by the curve's own arclength puts its traced points on
 * both surfaces at uniform arclength, with its rails standing at their chords.
 *
 * Construction: a post of radius 0.015 m merged square onto a beam of radius
 * 0.03 m under the arc parameter, rail width 6 mm, chord 1e-4.
 *
 * Scenarios:
 *
 * 1. The realization records no diagnostic and has the join `blend.post`.
 * 2. Every traced point lies on both cylinders within the realized sections'
 *    spline bound; the same points read on a beam 1 mm wider do not.
 * 3. Consecutive traced points stand at equal chords round the loop, each within 1
 *    percent of their mean.
 * 4. Both rails stand 6 mm from the curve (within 1e-6 of the beam's radius).
 * 5. A point seed is a tagged success in millimetres and equal search shares are a
 *    tagged premise failure, both before any surface is evaluated.
 * 6. Chord and station widths are tagged successes in millimetres, and a host
 *    station width is the first refused premise.
 * 7. A declared contact port preserves this admitted merge exactly.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the cylinder geometry, chords and optional contact-port path.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the public realization of the same analytic construction with and without contact-port clearance.
 * @evidence contracts/development/testing.md#independent-expectations The radii, prescribed chords and unchanged mesh distinguish a merge from a replacement of an already admitted joint.
 */
export function test_engine_geometry_construction_join_arc(): void {
  const unused: IAutoMovieSolidSurface = {
    name: "unread",
    orientation: 1,
    jet(): never {
      throw new Error(
        "seed premise must be resolved before evaluating geometry",
      );
    },
  };
  TestValidator.equals(
    "point seed is a tagged value with stations converted to millimetres",
    AutoMovieEngineConstructionSeeds.create(
      {
        type: "point",
        partFace: "post",
        hostFace: "beam",
        part: { station: 0.125, phase: 0.5 },
        host: { station: 0.25, phase: 1.5 },
      },
      unused,
      [],
      unused,
      3,
      1,
    ),
    { success: true, value: { phi: 0.5, s: 125, y: 250, theta: 1.5, face: 3 } },
  );
  TestValidator.equals(
    "invalid search shares are a tagged premise failure",
    AutoMovieEngineConstructionSeeds.create(
      {
        type: "search",
        partFace: "post",
        hostFace: "beam",
        phase: 0,
        from: 0.2,
        to: 0.2,
      },
      unused,
      [],
      unused,
      3,
      1,
    ),
    {
      success: false,
      reason: "search shares 0.2 and 0.2 must lie in [0, 1] and differ",
    },
  );
  const widths: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"]> =
    AutoMovieEngineConstructionWidths.create(
      { type: "chord", value: 0.006 },
      { type: "chord", value: 0.008 },
      false,
      null,
    );
  TestValidator.predicate(
    "successful sampled widths retain their values in millimetres",
    widths.success &&
      typeof widths.value.part === "object" &&
      widths.value.part.type === "sampled" &&
      widths.value.part.width(0) === 6 &&
      widths.value.host(0) === 8,
  );
  const station: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"]> =
    AutoMovieEngineConstructionWidths.create(
      { type: "station", value: 0.125 },
      { type: "chord", value: 0.008 },
      true,
      null,
    );
  TestValidator.predicate(
    "a phase-parameter width retains the tagged station in millimetres",
    station.success &&
      typeof station.value.part === "object" &&
      station.value.part.type === "station" &&
      station.value.part.station === 125 &&
      station.value.host(0) === 8,
  );
  TestValidator.equals(
    "a refused host station remains the first width premise",
    AutoMovieEngineConstructionWidths.create(
      { type: "station", value: 0.1 },
      { type: "station", value: 0.2 },
      false,
      null,
    ),
    {
      success: false,
      reason: "a station width is the part's only, never the host's",
    },
  );

  const R: number = 0.03;
  const r: number = 0.015;
  const w: number = 0.006;
  const host: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
    "beam",
    {
      origin: { x: -0.1, y: 0, z: 0 },
      u: { x: 0, y: 0, z: 1 },
      v: { x: 0, y: 1, z: 0 },
    },
    R,
    0.2,
  );
  const part: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
    "post",
    {
      origin: { x: 0, y: 0, z: 0 },
      u: { x: 0, y: 1, z: 0 },
      v: { x: 1, y: 0, z: 0 },
    },
    r,
    0.08,
  );
  const tree: IAutoMovieConstructionNode = ConstructionShapes.join(
    "merge",
    "blend.post",
    host,
    part,
    {
      partFace: "post",
      hostFace: "beam",
      part: { station: R + 0.001, phase: Math.PI / 2 },
      host: { station: 0.1 + r, phase: 0.01 },
    },
    { part: { type: "chord", value: w }, host: { type: "chord", value: w } },
    { type: "arc" },
  );
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieEngineConstruction.realize(
      { name: "made", root: tree },
      { chord: 1e-4 },
    );
  TestValidator.equals("diagnostics", real.diagnostics.length, 0);
  if (tree.type !== "join") throw new Error("Expected the fixture's merge");
  const contactPort: IAutoMovieConstructionRealization.IRealization =
    AutoMovieEngineConstruction.realize(
      { name: "made", root: { ...tree, contactPort: 0.004 } },
      { chord: 1e-4 },
    );
  TestValidator.equals("contact port diagnostics", contactPort.diagnostics, []);
  TestValidator.equals("admitted merge retained", contactPort.joins.length, 1);
  TestValidator.equals(
    "same index",
    contactPort.mesh.indices,
    real.mesh.indices,
  );
  TestValidator.equals(
    "same positions",
    contactPort.mesh.positions,
    real.mesh.positions,
  );
  const joined: IAutoMovieConstructionRealization.IJoin | undefined =
    real.joins.find(
      (j: IAutoMovieConstructionRealization.IJoin): boolean =>
        j.name === "blend.post",
    );
  if (joined === undefined)
    throw new Error("the realization has no join blend.post");

  const points: [number, number, number][] = joined.join.curve.points.map(
    (q: IAutoMovieSolidIntersection.IPoint): [number, number, number] => [
      q.point[0] / 1000,
      q.point[1] / 1000,
      q.point[2] / 1000,
    ],
  );
  const bound: number = ConstructionChecks.polarSpline(R, R, 16);
  function onPost(p: [number, number, number]): number {
    return Math.hypot(p[0], p[1]) - r;
  }
  const onBeam =
    (wider: number) =>
    (p: [number, number, number]): number =>
      Math.hypot(p[1], p[2]) - (R + wider);
  TestValidator.equals(
    "on both",
    ConstructionChecks.onBoth(points, onPost, onBeam(0), bound),
    [],
  );
  TestValidator.predicate(
    "wider beam is missed",
    ConstructionChecks.onBoth(points, onPost, onBeam(0.001), bound).length !==
      0,
  );

  const chords: number[] = points.map(
    (p: [number, number, number], k: number): number => {
      const q: [number, number, number] = points[(k + 1) % points.length]!;
      return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    },
  );
  const mean: number =
    chords.reduce((a: number, b: number): number => a + b, 0) / chords.length;
  chords.forEach((c: number, k: number): void => {
    TestValidator.predicate(`chord ${k}`, Math.abs(c - mean) <= 0.01 * mean);
  });
  TestValidator.equals(
    "rail chords",
    ConstructionChecks.chords(
      joined.join,
      (): number => 1000 * w,
      (): number => 1000 * w,
      1e-6 * R,
    ),
    [],
  );
}
