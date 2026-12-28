import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { positive } from "../geometry-admission/positive";
import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { circleSides } from "../primitive-tessellation/circleSides";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";
import type { IRoundedRectangleProfile } from "./IRoundedRectangleProfile";

const SIN_COS: Float64Array = new Float64Array(2);

/**
 * Sample a centred rounded rectangle counter-clockwise in XY metres.
 *
 * Each tangent point occurs once, including where a straight side vanishes.
 * Zero radius gives four corners. The ring omits its closing copy.
 * Pass it to `extrudePlanarRegion` or map XY to XZ for a support face.
 *
 * Each corner takes the fewest equal chords that cut inside its arc by at most the
 * stated deviation. Keep the outer bounds for clearance checks that must cover the
 * analytic shape.
 *
 * Sample one quarter circle and reflect it across both axes.
 *
 * The inset and radial offset follow three.js 7817146e9's RoundedBoxGeometry
 * construction in two dimensions. Equal angle samples follow EllipseCurve.
 * Exact axis endpoints keep the specified spans at every resolution.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the construction of its
 * rounded box in two dimensions
 * @throws Error for invalid dimensions, or when the
 *   sampled corners lose strict convexity at floating-point precision
 *   or lie within the distance a mesh of this size welds.
 */
export function roundedRectangleProfile(
  props: IRoundedRectangleProfile,
): IAutoMovieVector2[] {
  const halfX: number = props.width / 2;
  const halfY: number = props.height / 2;
  const radius: number = props.radius;
  positive(halfX, "profile half-width");
  positive(halfY, "profile half-height");
  if (radius < 0 || radius > Math.min(halfX, halfY))
    throw new Error("corner radius must fit both half-spans");
  positive(props.deviation, "corner deviation");
  const segments: number = Math.ceil(circleSides(radius, props.deviation) / 4);
  if (4 * segments * POINT_BYTES > PROGRAM_HEAP_BYTES)
    throw new Error(
      `corner chords take ${4 * segments * POINT_BYTES} bytes, but a program holds ${PROGRAM_HEAP_BYTES}`,
    );
  // A mesh of this size welds the ends of a shorter chord.
  const weld: number = meshWeldDistance([halfX, halfY, 0]);
  if (radius > 0 && 2 * radius * sinBinary64(Math.PI / (4 * segments)) <= weld)
    throw new Error("rounded profile points coincide within the mesh weld distance");

  const x: number = halfX - radius;
  const y: number = halfY - radius;
  const ring: IAutoMovieVector2[] = [{ x: halfX, y }];
  if (radius > 0) {
    for (let i: number = 1; i < segments; ++i) {
      const angle: number = (i / segments) * (Math.PI / 2);
      writeSineCosine(angle, SIN_COS, 0);
      ring.push({
        x: x + radius * SIN_COS[1]!,
        y: y + radius * SIN_COS[0]!,
      });
    }
    ring.push({ x, y: halfY });
  }

  // A collapsed side puts its tangency on the mirror axis. Emit it once.
  for (let i: number = ring.length - (x === 0 ? 2 : 1); i >= 0; --i) {
    const point: IAutoMovieVector2 = ring[i]!;
    ring.push({ x: -point.x, y: point.y });
  }
  const skip: number = y === 0 ? 1 : 0;
  for (let i: number = ring.length - 1 - skip; i >= skip; --i) {
    const point: IAutoMovieVector2 = ring[i]!;
    ring.push({ x: point.x, y: -point.y });
  }

  // On a strictly convex symmetric ring, non-adjacent opposite sides can only fall within `weld`
  // if the full width or height does, and otherwise the closest pair is adjacent.
  if (2 * halfX <= weld || 2 * halfY <= weld)
    throw new Error("rounded profile points coincide within the mesh weld distance");
  let a: IAutoMovieVector2 = ring[ring.length - 2]!;
  let b: IAutoMovieVector2 = ring[ring.length - 1]!;
  for (let i: number = 0; i < ring.length; ++i) {
    const c: IAutoMovieVector2 = ring[i]!;
    const dx: number = c.x - b.x;
    const dy: number = c.y - b.y;
    if (Math.abs(dx) <= weld && Math.abs(dy) <= weld && hypotBinary64(dx, dy) <= weld)
      throw new Error("rounded profile points coincide within the mesh weld distance");
    const turn: number =
      (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (turn <= 0)
      throw new Error("rounded profile loses strict convexity at this scale");
    a = b;
    b = c;
  }
  return ring;
}

/** Bytes of one ring point with its weld, rounded up from its fields. */
const POINT_BYTES: number = 128;
