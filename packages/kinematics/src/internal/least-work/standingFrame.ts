import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Place a frame in the world that no movement can change, or give `null` for any other
 * one.
 *
 * It is a frame of the world or of the root of a body that is fixed, or one that is placed
 * in such a frame by a fixed transform.
 */
export function standingFrame(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieRigidTransform | null {
  if (frame.type === "loose") return null;
  if (frame.type === "derived") {
    const { rule } = frame;
    if (rule.type === "carried") {
      const carried = standingFrame(staging, frame.of[0]!);
      const from = standingFrame(staging, frame.of[1]!);
      const to = standingFrame(staging, frame.of[2]!);
      return carried === null || from === null || to === null
        ? null
        : AutoMovieGeometryRigidTransform.prepareCompose(to)(
            AutoMovieGeometryRigidTransform.prepareRelative(from)(carried),
          );
    }
    if (rule.type === "aligned") {
      const place = standingFrame(staging, frame.of[0]!);
      const attitude = standingFrame(staging, frame.of[1]!);
      return place === null || attitude === null
        ? null
        : { position: place.position, rotation: attitude.rotation };
    }
    if (rule.type !== "offset" || rule.scatter !== undefined) return null;
    const { x, y, z } = rule.by.position;
    return inFrame(standingFrame(staging, frame.of[0]!), {
      position: {
        x: x + (rule.shift?.x ?? 0),
        y: y + (rule.shift?.y ?? 0),
        z: z + (rule.shift?.z ?? 0),
      },
      rotation: rule.by.rotation,
    });
  }
  if (frame.body < 0) return frame.transform;
  const { fixed, start } = staging.bodies[frame.body]!;
  if (!fixed || start === null || frame.link !== 0) return null;
  return inFrame(
    inFrame(standingFrame(staging, start.in), start.place),
    frame.transform,
  );
}

function inFrame(
  parent: IAutoMovieRigidTransform | null,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform | null {
  return parent === null
    ? null
    : AutoMovieGeometryRigidTransform.prepareCompose(parent)(local);
}
