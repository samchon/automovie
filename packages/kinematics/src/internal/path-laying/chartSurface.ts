import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ISurfaceChart } from "./ISurfaceChart";
import { chartBall } from "./chartBall";
import { chartFlat } from "./chartFlat";
import { chartLine } from "./chartLine";
import { chartRound } from "./chartRound";
import { tellWay } from "./tellWay";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Find coordinates of a surface in which the shortest way is straight.
 *
 * Where no such ones exist, those of the plane through the site are taken, so the way passes
 * the same places in space.
 *
 * @param solid The solid that the surface names, placed in the frame of the site.
 * @param tolerance Metres by which the inner bends of a line may be rounded.
 * @param findings Gets why the way does not follow the surface.
 */
export function chartSurface(
  surface: IAutoMovieRigSurface,
  solid: IAutoMovieRigSolid | null,
  tolerance: number,
  findings: StagedFinding[],
): ISurfaceChart {
  const V = AutoMovieGeometryVector3;
  const leave = (
    kind: "conflict" | "missing",
    value: string,
    expected: string,
    reason: string,
  ): ISurfaceChart => {
    findings.push(
      tellWay(
        {
          kind,
          value,
          expected,
          reason: `${reason} The way passes its places in the plane of the site.`,
          fix: "State the way by points in the frame of the site.",
        },
        ["course", "on"],
      ),
    );
    return chartFlat(null);
  };
  if (surface.type === "point")
    return leave("conflict", surface.type, "A surface with room for a way", "The site is a single point, so no way lies on it.");
  if (surface.type === "patch") return chartFlat(surface.outline);
  if (surface.type === "line") return chartLine(surface, tolerance, findings);
  if (solid === null)
    return leave("missing", surface.solid, "The solid of the surface", "The surface belongs to a solid whose shape is not given.");
  if (
    solid.kind === "hull" ||
    solid.kind === "mesh" ||
    solid.kind === "terrain"
  )
    return leave("conflict", solid.kind, "A box, a ball, a cylinder or a capsule", "The faces of this solid do not unroll into one plane, so no place on it is told by metres along and across.");

  const { position, rotation } = solid.transform;
  if (solid.kind === "sphere") {
    const distance: number = V.length(position);
    if (
      distance === 0 ||
      V.distance(V.scale(position, -1 / distance), UP) > ONE_DIRECTION
    )
      return leave("conflict", solid.kind, "A site whose normal comes from the centre", "The site leans against the ball.");
    return chartBall(position, solid.radius);
  }
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(rotation),
      UP,
    );
    const place = AutoMovieGeometryRigidTransform.preparePoint(solid.transform);
    // The corners of each pair of faces around once, for a normal along +1.
    const faces: readonly (readonly [part: number, corners: (
      side: number,
      a: number,
      b: number,
    ) => IAutoMovieVector3])[] = [
      [normal.x, (side, a, b) => ({ x: side * x, y: a * y, z: b * z })],
      [normal.y, (side, a, b) => ({ x: a * x, y: side * y, z: b * z })],
      [normal.z, (side, a, b) => ({ x: a * x, y: b * y, z: side * z })],
    ];
    const face = faces.find(
      ([part]) => Math.abs(Math.abs(part) - 1) <= ONE_DIRECTION,
    );
    if (!face)
      return leave("conflict", solid.kind, "A site whose normal is that of a face", "The site leans over an edge or a corner of the box.");
    const side: number = Math.sign(face[0]);
    return chartFlat(
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
        place(face[1](side, a!, b!)),
      ),
    );
  }
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    UP,
  );
  if (
    solid.kind === "cylinder" &&
    Math.abs(Math.abs(axis.y) - 1) <= ONE_DIRECTION
  )
    return chartFlat({ x: position.x, z: position.z, radius: solid.radius });
  const height: number = -V.dot(position, axis);
  const out: IAutoMovieVector3 = V.scale(
    V.addScaled(position, axis, height),
    -1,
  );
  const distance: number = V.length(out);
  if (
    Math.abs(height) > solid.halfLength ||
    distance === 0 ||
    V.distance(V.scale(out, 1 / distance), UP) > ONE_DIRECTION
  )
    return leave("conflict", solid.kind, "A site on the side whose normal comes from the axis", `The site leans against the ${solid.kind}, or stands on its round end.`);
  return chartRound(axis, out, solid.radius, [
    -solid.halfLength - height,
    solid.halfLength - height,
  ]);
}

/** Distance between two unit directions below which they are one. */
const ONE_DIRECTION = 1e-6;
