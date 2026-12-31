import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { readHumanWeb } from "./readHumanWeb";

/**
 * A web is one strip traversed in opposite directions by its two digits.
 * Remove the component along the shared edge before turning into either
 * shaft. The two ends still take their derivatives from the palm or ball.
 */
export function recordWeb(
  builder: HumanQuadManifoldBuilder, name: string, ids: readonly number[], web: ReturnType<typeof readHumanWeb>,
  first: Map<number, AutoMovieVector3Tuple>, second: Map<number, AutoMovieVector3Tuple>,
): void {
  builder.recordPath(name, ids);
  if (!web) return;
  for (let k = 1; k + 1 < ids.length; ++k) {
    const id: number = ids[k]!;
    const root = builder.getPosition(id);
    const edge = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(builder.getPosition(ids[k + 1]!), builder.getPosition(ids[k - 1]!)));
    const across = edge
      ? AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(web.across, AutoMovieGeometrySolidVector.scale(edge, AutoMovieGeometrySolidVector.dot(edge, web.across)))) ?? web.across
      : web.across;
    first.set(id, AutoMovieGeometrySolidVector.add(root, across));
    second.set(id, AutoMovieGeometrySolidVector.sub(root, across));
  }
}
