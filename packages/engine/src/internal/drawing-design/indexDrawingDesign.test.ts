import type { IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { canonicalDrawingEnvironment } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingEnvironment";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { indexDrawingDesign } from "./indexDrawingDesign";

const modelNamed = (environment: IAutoMovieBuiltEnvironment, id: string): IAutoMovieModel =>
  environment.models.find((model: IAutoMovieModel): boolean => model.id === id)!;

void test("indexes the environment's records and composes each element's world matrix", (): void => {
  const environment: IAutoMovieBuiltEnvironment = canonicalDrawingEnvironment();
  const design: IAutoMovieDrawingDesignIndex = indexDrawingDesign(environment);
  assert.equal(design.elements, environment.elements);
  assert.equal(design.models, environment.models);
  assert.equal(design.boundaries, environment.boundaries);
  // door-leaf sits at (-1.5, -0.45, 0) on north-wall at (3, 1.5, 0.1).
  const door: number[] = design.matrices[3]!;
  assert.ok(Math.abs(door[12]! - 1.5) < 1e-12 && Math.abs(door[13]! - 1.05) < 1e-12 && Math.abs(door[14]! - 0.1) < 1e-12);
});

void test("tessellates each included part once and reads the rest on demand", (): void => {
  const environment: IAutoMovieBuiltEnvironment = canonicalDrawingEnvironment();
  const design: IAutoMovieDrawingDesignIndex = indexDrawingDesign(
    environment,
    (model: IAutoMovieModel): boolean => model.id !== "beam",
  );
  const leaf: IAutoMovieModel = modelNamed(environment, "leaf");
  const leafPart: IAutoMovieModelPart = leaf.parts[0]!;
  assert.equal(design.partTriangles(leaf, leafPart), design.partTriangles(leaf, leafPart));
  const beam: IAutoMovieModel = modelNamed(environment, "beam");
  const beamPart: IAutoMovieModelPart = beam.parts[0]!;
  assert.notEqual(design.partTriangles(beam, beamPart), design.partTriangles(beam, beamPart));
  assert.deepEqual(design.partTriangles(beam, beamPart), design.partTriangles(beam, beamPart));
});

void test("defers a part's tessellation failure to its read", (): void => {
  const environment: IAutoMovieBuiltEnvironment = canonicalDrawingEnvironment();
  const broken = {
    id: "torn",
    name: null,
    geometry: { type: "mesh", mesh: { positions: [0, 0, 0, 1], normals: null, uvs: null, indices: null, skin: null } },
    material: null,
    attachedBone: null,
    transform: null,
  } as unknown as IAutoMovieModelPart;
  const leaf: IAutoMovieModel = modelNamed(environment, "leaf");
  leaf.parts.push(broken);
  const design: IAutoMovieDrawingDesignIndex = indexDrawingDesign(environment);
  assert.throws(() => design.partTriangles(leaf, broken), /model "leaf" part "torn" has 4 position scalars/);
});
