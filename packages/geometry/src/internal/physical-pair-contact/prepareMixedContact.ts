import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { SolverRefusal } from "../refusal/SolverRefusal";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import { round } from "./round";

type Pose = IAutoMovieRigidTransform;
type Bounds = { near: number; far: number; distance: number };

/**
 * Keep both polyhedra or a round core and a polyhedron in their own frames.
 * Composing either centre with the parent translation before subtraction
 * can change both the sign of the gap and the face that supplies a witness.
 */
export function prepareMixedContact(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): (a: Pose, b: Pose, gap?: Bounds) => IAutoMoviePhysicalShapePairContact {
  // Clip the segment in its own frame in both orders. Reconstructing its
  // support from the opposing face and a rounded gap can lose a local offset.
  const reverse = !round(shapeA) && round(shapeB);
  const a = prepareCore(reverse ? shapeB : shapeA);
  const b = shapeA === shapeB ? a : prepareCore(reverse ? shapeA : shapeB);
  const work = createSeparationWorkspace([a, b]);
  const frames = new Float64Array(14);
  return (first, second, gap) => {
    // Read all live pose fields before touching shared scratch. An accessor
    // may itself call this reader.
    const { position: { x, y, z }, rotation: { x: i, y: j, z: k, w } } = first;
    const { position: { x: u, y: v, z: t }, rotation: { x: p, y: q, z: r, w: s } } = second;
    frames[0] = x;
    frames[1] = y;
    frames[2] = z;
    frames[3] = i;
    frames[4] = j;
    frames[5] = k;
    frames[6] = w;
    frames[7] = u;
    frames[8] = v;
    frames[9] = t;
    frames[10] = p;
    frames[11] = q;
    frames[12] = r;
    frames[13] = s;
    const midpoint = { x: 0, y: 0, z: 0 };
    const out = { ...createSeparation(), midpoint };
    // Rank against the original placements even at an open cutoff. The
    // caller needs both directed endpoints on a prediction miss as well.
    const found: boolean = separateCores(
      a, frames, reverse ? 7 : 0,
      b, frames, reverse ? 0 : 7,
      Infinity, work, out, false, true,
    );
    if (!found || !work.certified)
      throw new SolverRefusal("stalled", "The contact has no certified separation interval.");
    const { distance, normal, pointA, pointB } = out;
    if (gap) {
      const { near, far } = work.sphere;
      gap.distance = distance;
      gap.near = near;
      gap.far = far;
    }
    if (!reverse) return { distance, normal, pointA, pointB, midpoint };
    normal.x = -normal.x;
    normal.y = -normal.y;
    normal.z = -normal.z;
    return { distance, normal, pointA: pointB, pointB: pointA, midpoint };
  };
}

/** Read live hull and point accessors once, including for lower-dimensional cores. */
function prepareCore(shape: IAutoMoviePhysicalShape): ReturnType<typeof prepareSeparationCore> {
  if (shape.kind !== "hull") return prepareSeparationCore(shape);
  const { id, material, transform, points, hull } = shape;
  return prepareSeparationCore({
    kind: "hull", id, material, transform, points, ...(hull && { hull }),
  });
}
