import { AutoMovieEngineFraming } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { cameraSubjectExtentFixture } from "../../../../tooling/test-runner/src/support/engine/cameraSubjectExtentFixture";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const { height: HEIGHT, model, transform } = cameraSubjectExtentFixture;

/**
 * Rest extents visit the complete placed vertices of every part.
 *
 * Scenarios:
 *
 * 1. A mirrored mesh rides the spine in the rest pose and a second mesh is
 *    already in model space. Each contributes different extrema.
 * 2. The first mesh's trailing incomplete vertex leaves the box unchanged.
 * 3. Measuring the box reads no triangle index data.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe rest placement, incomplete triples, and the vertex-only bounds read.
 * @evidence contracts/development/testing.md#behavioral-verification The public rest extent measures two authored meshes and a counted triangle-index accessor observes unused topology.
 * @evidence contracts/development/testing.md#independent-expectations The mirrored vertices span X from -1 to 5 and reach 4 metres above the spine base in Y. The unbound mesh extends the lows to X -5, Y 0, Z 0.
 */
export function test_engine_film_camera_subject_extent_mesh_vertices(): void {
  let indexReads: number = 0;
  const figure: IAutoMovieModel = model();
  const bound: IAutoMovieModelPart = {
    ...figure.parts[0]!,
    attachedBone: "spine",
    transform: {
      ...transform(2),
      translation: { x: 1, y: 2, z: 3 },
      scale: { x: -2, y: 1, z: 1 },
    },
    geometry: {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 2, 3, -2, -1, 1, 100, 100],
        normals: null,
        uvs: null,
        skin: null,
        get indices(): number[] {
          ++indexReads;
          return [0, 1, 2];
        },
      },
    },
  };
  const unbound: IAutoMovieModelPart = {
    ...figure.parts[1]!,
    attachedBone: null,
    transform: null,
    geometry: {
      type: "mesh",
      mesh: {
        positions: [-5, 0, 1, 0, 1, 0, 2, 3, 2],
        normals: null,
        uvs: null,
        skin: null,
        indices: null,
      },
    },
  };
  const extent: ReturnType<typeof AutoMovieEngineFraming.computeModelRestExtent> =
    AutoMovieEngineFraming.computeModelRestExtent({
      ...figure,
      parts: [bound, unbound],
    });
  TestValidator.predicate(
    "the box covers both placed meshes and ignores the partial vertex",
    extent !== null &&
      vclose(extent.min, { x: -5, y: 0, z: 0 }, 1e-9) &&
      vclose(extent.max, { x: 5, y: 4 + HEIGHT * 0.68, z: 6 }, 1e-9),
  );
  TestValidator.equals("extents leave triangle topology unread", indexReads, 0);
}
