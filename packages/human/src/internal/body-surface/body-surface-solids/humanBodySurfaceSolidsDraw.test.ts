import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftStations, AutoMovieGeometrySolidChain } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanSurfaceContext,
  IAutoMovieLoftChain,
  IAutoMovieSolidBody,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { test } from "vitest";

import { makeTrimmedHumanBody } from "../../test/geometry/makeTrimmedHumanBody";
import { humanBodySurfaceMesh } from "../body-surface/humanBodySurfaceMesh";

test("trimmed faces share boundary rows, snapshot borrowed points and discard a failed body", (): void => {
  const { body, chains }: IAutoMovieHumanBodyTree.IOutput = makeTrimmedHumanBody(0);
  for (const chain of chains) {
    if (chain.name === "beam") {
      chain.pole = { end: "bottom", point: [-100, 0, 0] };
      chain.opposite = { end: "top", point: [100, 0, 0] };
    }
    if (chain.name === "post") chain.pole = { end: "top", point: [0, 0, 80] };
  }
  function draw(
    inputs: IAutoMovieLoftChain[],
    bodies: IAutoMovieSolidBody.IPublished[],
  ): ReturnType<typeof humanBodySurfaceMesh> {
    return humanBodySurfaceMesh({
      stature: 200, chains: inputs, events: [], poles: [], apertures: [], eyes: [], bodies,
    });
  }
  const baseline: ReturnType<typeof draw> = draw(chains, [body]);
  assert.ok(baseline.success);
  const expected: IAutoMovieHumanSurfaceContext = baseline.value.context;
  const claims: number[] = body.faces.flatMap(
    (face: IAutoMovieSolidBody.IPublishedFace): number[] => face.cycles.flatMap(
      (cycle: IAutoMovieSolidBody.IPublishedFaceCycle): number[] => cycle.points,
    ),
  );
  // Two rails are each claimed from both sides, the opening from one.
  assert.ok(claims.length > body.points.length);
  assert.equal(new Set(claims).size, body.points.length);
  const scratch: AutoMovieVector3Tuple = [0, 0, 0];
  let calls: number = 0;
  let reject: boolean = false;
  const warnings: IAutoMovieGeometryError[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  const inputs: IAutoMovieLoftChain[] = chains.map((chain: IAutoMovieLoftChain): IAutoMovieLoftChain => {
    const native: ReturnType<typeof AutoMovieGeometrySolidChain.surface> =
      AutoMovieGeometrySolidChain.surface(chain);
    assert.ok(native.success);
    const stations: ReturnType<typeof AutoMovieGeometryLoftStations.bisect> =
      AutoMovieGeometryLoftStations.bisect(chain, chain.layers[0]!.y, chain.layers.at(-1)!.y, expected.tolerance);
    assert.ok(stations.success);
    const original: IAutoMovieSolidSurface = native.value;
    const surface: IAutoMovieSolidSurface = {
      ...native.value,
      point(u: number, v: number): ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> {
        const index: number = calls++ % body.points.length;
        assert.equal(chain.name, body.points[index]!.chain);
        if (reject && calls <= body.points.length && (index === 1 || index === body.points.length - 1)) {
          const warning: IAutoMovieGeometryError = {
            domain: "geometry", kind: "surface", severity: "warning", path: chain.name,
            value: index, reason: "Missing tangent.", expected: "A tangent.", fix: "Check the chart.",
          };
          const error: IAutoMovieGeometryError = { ...warning, severity: "error" };
          errors.push(error);
          warnings.push(warning);
          return { success: false, value: null, errors: [error], warnings: [warning] };
        }
        const read: ReturnType<NonNullable<IAutoMovieSolidSurface["point"]>> |
          ReturnType<IAutoMovieSolidSurface["jet"]> = original.point?.(u, v) ?? original.jet(u, v);
        assert.ok(read.success);
        const xyz: AutoMovieVector3Tuple = Array.isArray(read.value) ? read.value : read.value.p;
        for (let i: number = 0; i < 3; ++i) scratch[i] = xyz[i]!;
        return { success: true, value: scratch };
      },
    };
    return { ...chain, orientation: surface.orientation, solid: { surface, stations: stations.value } };
  });
  function compare(actual: IAutoMovieHumanSurfaceContext): void {
    assert.deepEqual(actual.mesh.indices, expected.mesh.indices);
    assert.deepEqual(actual.mesh.groups, expected.mesh.groups);
    // Identical sources, below 200 mm. Allow a few dozen ulps for roundoff.
    for (const [got, want] of [
      [actual.mesh.positions, expected.mesh.positions], [actual.coordinates, expected.coordinates],
    ] as const) {
      assert.equal(got.length, want.length);
      for (let k: number = 0; k < want.length; ++k)
        assert.ok(Object.is(got[k], want[k]) || nclose(got[k]!, want[k]!, 1e-12));
    }
  }
  const first: ReturnType<typeof draw> = draw(inputs, [body]);
  assert.equal(calls, body.points.length);
  assert.ok(first.success);
  compare(first.value.context);
  calls = 0;
  reject = true;
  const retried: ReturnType<typeof draw> = draw(inputs, [body, body]);
  assert.equal(calls, 2 * body.points.length);
  assert.equal(retried.success, false);
  assert.equal(errors.length, 2);
  assert.deepEqual(retried.errors, errors);
  assert.deepEqual(retried.warnings, warnings);
  compare(retried.value.context);

  // Neither a trim nor a domain side may reach into the preceding body's
  // vertices by a negative offset. Reject the whole second publication.
  calls = 0;
  reject = false;
  const face: IAutoMovieSolidBody.IPublishedFace = body.faces[0]!;
  const loop: IAutoMovieSolidBody.IPublishedFaceCycle = face.cycles[0]!;
  const malformed: IAutoMovieSolidBody.IPublished = {
    ...body,
    faces: [{
      ...face,
      cycles: [{ ...loop, points: [-1, ...loop.points.slice(1)] }],
      domainLoops: [{ ...loop, points: [body.points.length, ...loop.points.slice(1)] }],
    }, ...body.faces.slice(1)],
  };
  const invalid: ReturnType<typeof draw> = draw(inputs, [body, malformed]);
  assert.equal(invalid.success, false);
  assert.equal(calls, 2 * body.points.length);
  assert.equal(invalid.errors.length, 2);
  assert.match(invalid.errors[0]!.reason, /missing boundary point -1$/);
  assert.ok(invalid.errors[1]!.reason.endsWith(`missing boundary point ${body.points.length}`));
  compare(invalid.value.context);
});
