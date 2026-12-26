import type {
  IAutoMovieModelOutputFill,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import { identity } from "../rigid-transforms/transform/identity";
import { inverse, rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { fillVessel } from "../vessel-contents/fillVessel";
import { isClosedOrientedMesh } from "../vessel-contents/isClosedOrientedMesh";
import type { ModelIssues } from "./ModelIssues";

/**
 * Resolve a declared `fill` output against its built room part into a compiled
 * {@link IAutoMovieModelOutputFill}, converting `depth` (metres above the room's
 * bottom along the model's `+Y`) into the exact resting volume `share`.
 */
export function resolveFillOutput(
  part: IAutoMovieModelPart,
  to: IAutoMovieModelOutputFill | IAutoMovieModelOutputFill.IByDepth,
  path: readonly (string | number)[],
  issues: ModelIssues,
): IAutoMovieModelOutputFill | null {
  const { repose, density, mass } = to;
  if (repose !== undefined && (!Number.isFinite(repose) || repose < 0 || repose > 90)) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to", "repose"],
      `What lies in ${part.id} needs an angle of repose between 0 and 90 degrees.`,
      repose,
    );
    return null;
  }
  if (density !== undefined && mass !== undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} cannot state both density and mass.`,
      mass,
    );
    return null;
  }
  const depth: number | undefined = "depth" in to ? to.depth : undefined;
  const shareInput: number | undefined = to.share;
  if (depth !== undefined && shareInput !== undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} cannot state both share and depth.`,
      depth,
    );
    return null;
  }
  if (depth === undefined && shareInput === undefined) {
    issues.tell(
      "model.output",
      "range",
      [...path, "to"],
      `What lies in ${part.id} needs either share or depth.`,
      null,
    );
    return null;
  }
  let share: number;
  if (depth !== undefined) {
    if (!Number.isFinite(depth) || depth < 0) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "depth"],
        `What lies in ${part.id} needs a depth of at least 0.`,
        depth,
      );
      return null;
    }
    const { geometry, transform } = part;
    const mesh = geometry.type === "primitive"
      ? tessellateToMesh(geometry.shape)
      : geometry.type === "mesh" ? geometry.mesh : null;
    const indices = mesh
      ? (mesh.indices ??
        Uint32Array.from({ length: mesh.positions.length / 3 }, (_, point) => point))
      : null;
    const closed: boolean =
      mesh !== null && indices !== null && isClosedOrientedMesh(mesh.positions, indices);
    const room = closed ? fillVessel({ positions: mesh!.positions, indices: indices! }) : null;
    if (!room || !Number.isFinite(room.volume) || !(room.volume > 0)) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "depth"],
        `What lies in ${part.id} needs a closed room to measure a depth.`,
        depth,
      );
      return null;
    }
    const { rotation } = transform ?? identity();
    const up: IAutoMovieVector3 = rotateVector(inverse(rotation), { x: 0, y: 1, z: 0 });
    let low: number = Infinity;
    for (let i: number = 0; i < indices!.length; ++i) {
      const point: number = indices![i]!;
      const height: number =
        up.x * mesh!.positions[3 * point]! +
        up.y * mesh!.positions[3 * point + 1]! +
        up.z * mesh!.positions[3 * point + 2]!;
      if (height < low) low = height;
    }
    share = Number.isFinite(low) ? room.holds(up, scale(up, low + depth)) : 0;
  } else {
    if (!Number.isFinite(shareInput!) || shareInput! < 0 || shareInput! > 1) {
      issues.tell(
        "model.output",
        "range",
        [...path, "to", "share"],
        `What lies in ${part.id} needs a resting share between 0 and 1.`,
        shareInput ?? null,
      );
      return null;
    }
    share = shareInput!;
  }
  return {
    type: "fill",
    part: part.id,
    share,
    ...(repose === undefined ? {} : { repose }),
    ...(density === undefined ? {} : { density }),
    ...(mass === undefined ? {} : { mass }),
  };
}
