import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelOutlinePoint,
  IAutoMovieTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import { ellipsePoints } from "../model-form/ellipsePoints";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { facing } from "../rigid-transforms/transform/facing";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** Use the declared edge order even when triangulation reverses the ring or partitions its interior. */
export function extrusionEdge(
  ring: readonly IAutoMovieModelOutlinePoint[],
  { edge, at }: IAutoMovieModelAnchor.IEdge,
): IAutoMovieTransform {
  if (
    !Number.isSafeInteger(edge) ||
    edge < 0 ||
    edge >= ring.length ||
    at < 0 ||
    at > 1
  )
    throw new RangeError("Expected an existing outline edge and a fraction in [0,1]");
  const a = ring[edge]!;
  const b = ring[(edge + 1) % ring.length]!;
  if (!("x" in
    a) || !("x" in
    b))
    throw new RangeError("An edge needs two straight outline vertices");
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  if (hypotBinary64(dx, dy) <= 0) throw new RangeError("Zero length outline edge");
  const sign: number = Math.sign(
    measurePlanarArea(
      ring.flatMap((p): IAutoMovieVector2[] => {
        if ("x" in p) return [p];
        if ("center" in p) return ellipsePoints(p);
        throw new RangeError(
          "Resolve all outline anchors before placing an edge station",
        );
      }),
    ),
  );
  if (!sign)
    throw new RangeError("Cannot determine the winding of the outline");
  return facing(
    {
      x: at === 1 ? b.x : a.x + dx * at,
      y: at === 1 ? b.y : a.y + dy * at,
      z: 0,
    },
    { x: sign * dy, y: -sign * dx, z: 0 },
    { x: dx, y: dy, z: 0 },
  );
}
