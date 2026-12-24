import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * The root of a body in the world as its staging declares its start.
 *
 * A start on another body counts from the start of that body. Its links are not swept here,
 * so a link counts as its root. A start that is nowhere declared is the origin.
 */
export function startRoot(
  { bodies }: IAutoMovieResolvedStaging,
  body: number,
): IAutoMovieRigidTransform {
  let root: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const met: Set<number> = new Set();
  for (let own: number = body; own >= 0 && !met.has(own); ) {
    met.add(own);
    const start = bodies[own]!.start;
    if (!start) break;
    root = AutoMovieGeometryRigidTransform.prepareCompose(start.place)(root);
    if (start.in.type !== "fixed") break;
    root =
      AutoMovieGeometryRigidTransform.prepareCompose(start.in.transform)(root);
    own = start.in.body;
  }
  return root;
}
