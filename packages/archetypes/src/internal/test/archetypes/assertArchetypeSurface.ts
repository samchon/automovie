import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryMeshRayQueryOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieAffordance,
  IAutoMovieMesh,
  IAutoMovieMeshRayHit,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

/** How far out along the surface's `+Y` the probe ray starts, metres. */
const PROBE: number = 0.005;

/** How far from the surface centre the probe may meet the model, metres. */
const MILLIMETRE: number = 0.001;

/** The angular tolerance of the normal and the reading direction, radians. */
const DEGREE: number = Math.PI / 180;

/**
 * Assert that a graphic-bearing surface states a positive area, lies on the
 * model's outer surface with `+Y` as its outward normal, and reads with `-Z`
 * toward its top.
 *
 * A ray cast from 5 mm out along the frame's `+Y` back to its centre must meet
 * the model's own triangles within 1 mm of the centre, on a face whose normal
 * is within 1 degree of `+Y`. `top` is `"upright"` for a face whose top is
 * model `+Y` projected onto the met face, or a fixed model direction for a face
 * lying flat; `-Z` must lie within 1 degree of it.
 */
export function assertArchetypeSurface(
  declaration: IAutoMovieModelDeclaration,
  id: string,
  top: "upright" | IAutoMovieVector3,
): void {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["mesh"], sites: [],
  }));
  const label: string = `${model.name} ${id}`;
  const surface: IAutoMovieAffordance | undefined = model.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === id,
  );
  assert.ok(surface !== undefined, `${label} is listed`);
  assert.ok(
    surface.width! > 0 && surface.depth! > 0,
    `${label} states an area`,
  );

  const centre: IAutoMovieVector3 = surface.frame.translation;
  const out: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    surface.frame.rotation,
    AutoMovieGeometryVector3.create(0, 1, 0),
  );
  const reading: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    surface.frame.rotation,
    AutoMovieGeometryVector3.create(0, 0, -1),
  );
  const origin: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    centre,
    out,
    PROBE,
  );
  let nearest: { mesh: IAutoMovieMesh; hit: IAutoMovieMeshRayHit } | undefined;
  for (const part of model.parts) {
    const { mesh } = requireArchetypeFixture(reader.read({
      type: "mesh", part: part.id, state: {},
    }));
    const hit = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh).nearestHit(
      AutoMovieGeometryVector3.toTuple(origin),
      [-out.x, -out.y, -out.z],
      nearest?.hit.distance ?? Infinity,
    );
    if (hit && (!nearest || hit.distance < nearest.hit.distance)) nearest = { mesh, hit };
  }
  assert.ok(nearest, `${label}: the probe meets geometry`);
  const { mesh, hit } = nearest;
  const point: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    origin,
    out,
    -hit.distance,
  );
  const offset: number = AutoMovieGeometryVector3.distance(point, centre);
  assert.ok(offset <= MILLIMETRE, `${label}: met ${offset} m from the centre`);

  const normal: IAutoMovieVector3 = triangleNormal(mesh, hit.triangle);
  assert.ok(
    angle(normal, out) <= DEGREE,
    `${label}: +Y is the met face's normal`,
  );
  const expected: IAutoMovieVector3 =
    top === "upright"
      ? AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.create(0, 1, 0),
          normal,
          -normal.y,
        )
      : top;
  assert.ok(
    angle(reading, expected) <= DEGREE,
    `${label}: -Z points to the top`,
  );
}

/** The unit normal of a triangle by its winding. */
function triangleNormal(mesh: IAutoMovieMesh, triangle: number): IAutoMovieVector3 {
  const corner = (k: number): IAutoMovieVector3 => {
    const index: number =
      mesh.indices === null
        ? 3 * triangle + k
        : mesh.indices[3 * triangle + k]!;
    return AutoMovieGeometryVector3.create(
      mesh.positions[3 * index]!,
      mesh.positions[3 * index + 1]!,
      mesh.positions[3 * index + 2]!,
    );
  };
  const a: IAutoMovieVector3 = corner(0);
  return AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross(
      AutoMovieGeometryVector3.subtract(corner(1), a),
      AutoMovieGeometryVector3.subtract(corner(2), a),
    ),
  );
}

/** The angle between two directions, radians. */
function angle(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const cosine: number =
    AutoMovieGeometryVector3.dot(a, b) /
    (AutoMovieGeometryVector3.length(a) * AutoMovieGeometryVector3.length(b));
  return Math.acos(Math.min(1, Math.max(-1, cosine)));
}
