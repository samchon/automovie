import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyTree,
  IAutoMovieSolidBody,
} from "@automovie/interface";
import { test } from "vitest";

import { makeTrimmedHumanBody } from "../../test/geometry/makeTrimmedHumanBody";
import type { HumanBodyBoundaryRequest } from "./HumanBodyBoundaryRequest";
import type { IHumanBodyBoundary } from "./IHumanBodyBoundary";
import { prepareHumanBodyBoundary } from "./prepareHumanBodyBoundary";

/** Read only the three incident loops of the blend in their published order. */
function sample(publication: IAutoMovieHumanBodyTree.IOutput): IHumanBodyBoundary {
  const face: number = publication.body.faces.findIndex(
    (item: IAutoMovieSolidBody.IPublishedFace): boolean => item.chain === "blend",
  );
  const cycles: IAutoMovieSolidBody.IPublishedFaceCycle[] = publication.body.faces[face]!.cycles;
  assert.deepEqual(cycles.map((c: IAutoMovieSolidBody.IPublishedFaceCycle): string => c.kind),
    ["start", "end", "hole"]);
  const read: ReturnType<typeof prepareHumanBodyBoundary> = prepareHumanBodyBoundary(publication);
  const result: ReturnType<typeof read> = read(cycles.map(
    (cycle: IAutoMovieSolidBody.IPublishedFaceCycle, index: number): HumanBodyBoundaryRequest =>
      ({ type: "cycle", role: "cycles", publication, face, index, cycle }),
  ));
  assert.ok(result.success);
  let offset: number = 0;
  for (const [i, cycle] of cycles.entries()) {
    assert.equal(result.value.cycles[i]!.cycle, cycle);
    assert.ok(cycle.points.length >= 4);
    for (const raw of cycle.points) {
      const point: IHumanBodyBoundary["points"][number] = result.value.points[offset++]!;
      assert.equal(point.index, raw);
      assert.equal(point.source, publication.body.points[raw]);
      assert.equal(point.chain.name, ["beam", "post", "blend"][i]);
    }
  }
  assert.equal(offset, result.value.points.length);
  return result.value;
}

test("blend rails keep cylinder suppliers while an opening on the blend follows its own source", (): void => {
  const original: IHumanBodyBoundary = sample(makeTrimmedHumanBody(0));
  const shifted: IHumanBodyBoundary = sample(makeTrimmedHumanBody(3));
  assert.equal(original.points.length, shifted.points.length);
  for (const [i, point] of original.points.entries()) {
    const [x, y, z]: AutoMovieVector3Tuple = point.position;
    // The join solves in metres at 1e-12. Check its rigid displacement in mm.
    const moved: AutoMovieVector3Tuple = shifted.points[i]!.position;
    assert.ok(nclose(moved[0], x + 3, 1e-9));
    assert.ok(nclose(moved[1], y, 1e-9));
    assert.ok(nclose(moved[2], z, 1e-9));
    if (point.chain.name === "beam") assert.ok(nclose(Math.hypot(y, z), 30, 1e-9));
    else if (point.chain.name === "post") assert.ok(nclose(Math.hypot(x, y), 15, 1e-9));
    else {
      // The interior opening lies outside both source cylinders.
      assert.ok(Math.hypot(y, z) > 30);
      assert.ok(Math.hypot(x, y) > 15);
    }
  }
});
