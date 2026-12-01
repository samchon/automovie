import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicsFaceContactTypes } from "../AutoMovieEnginePhysicsFaceContactTypes";
import type { AutoMovieEnginePhysicsGjkTypes } from "../AutoMovieEnginePhysicsGjkTypes";
import { PhysicalShapeFaceContactImplementationData } from "./PhysicalShapeFaceContactImplementationData";
import {
  physicalShapeGjkWitnessPhysics,
} from "./physicalShapeGjkWitnessPhysics";
import { physicalShapeSupportPhysics } from "./physicalShapeSupportPhysics";
import { AutoMovieEngineDrawing } from "../../drawing/AutoMovieEngineDrawing";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Internal implementations shared by the one-function entry modules.
 */
/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapeFaceContactImplementation: IPhysicalShapeFaceContactImplementation =
  {
    physicalShapeFaceContact,
    physicalShapeFaceContactPrepare,
  };

/*
 * Prepare a face outline for repeated shape placements. The column direction
 * is expressed in face space and has nonzero Y. Its default follows the face
 * normal. A terrain owning world-horizontal bounds can pass its local world
 * vertical instead, preserving the same boundary at every height.
 */
function physicalShapeFaceContactPrepare(
  face: IAutoMovieRigidTransform,
  outline: readonly IAutoMovieVector3[],
  column: IAutoMovieVector3 = PhysicalShapeFaceContactImplementationData.UP,
): (
  pose: IAutoMovieRigidTransform,
  shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
) => AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    face.rotation,
  );
  const pieces: readonly (readonly ISide[])[] = partition(outline);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    column,
    1 / column.y,
  );
  const orthogonal: boolean = axis.x === 0 && axis.z === 0;
  function project(point: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: point.x - point.y * axis.x,
      y: 0,
      z: point.z - point.y * axis.z,
    };
  }
  return (
    pose: IAutoMovieRigidTransform,
    shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
  ): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined => {
    if (pieces.length === 0) return undefined;
    const parent: IAutoMovieRigidTransform = {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(pose.position, face.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(inverse, pose.rotation),
    };
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(
        parent.rotation,
        shape.transform.position,
      ),
    );
    const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      parent.rotation,
      shape.transform.rotation,
    );
    function place(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        at,
        AutoMovieEngineQuaternion.rotateVector(q, point),
      );
    }
    const support: AutoMovieEnginePhysicsGjkTypes.Support = (
      direction: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      "id" in shape
        ? physicalShapeSupportPhysics(parent, shape, direction)
        : roundSupport(shape, at, q, direction);
    const bottom: IAutoMovieVector3 = support({ x: 0, y: -1, z: 0 });
    const minimum: IAutoMovieVector3 = project(bottom);
    const loops: readonly (readonly IAutoMovieVector3[])[] | undefined =
      shape.kind === "box"
        ? box(shape.halfExtents)
        : shape.kind === "hull"
          ? AutoMovieEnginePhysics.physicalShapeHull(shape).faces.map(({ loop }) => loop)
          : undefined;
    const tangent: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      q,
      PhysicalShapeFaceContactImplementationData.UP,
    );
    function read(
      sides: readonly ISide[],
    ): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
      if (loops !== undefined) return polytope(loops, place, sides, project);
      if (
        shape.kind === "capsule" &&
        Math.abs(tangent.y) <= 8 * Number.EPSILON &&
        shape.halfLength > 0
      ) {
        const lowest: IAutoMovieVector3 = { ...at, y: at.y - shape.radius };
        const interval:
          | readonly [IAutoMovieVector3, IAutoMovieVector3]
          | undefined = clipSegment(
          project(
            AutoMovieEngineVector3.addScaled(
              lowest,
              tangent,
              -shape.halfLength,
            ),
          ),
          project(
            AutoMovieEngineVector3.addScaled(lowest, tangent, shape.halfLength),
          ),
          sides,
        );
        if (interval !== undefined)
          return {
            point: AutoMovieEngineVector3.lerp(interval[0], interval[1], 0.5),
            clearance: bottom.y,
            ...(AutoMovieEngineVector3.distance(interval[0], interval[1]) > 0
              ? { patch: interval }
              : {}),
          };
      }
      if (sides.every((side: ISide): boolean => offset(side, minimum) >= 0))
        return { point: minimum, clearance: bottom.y };
      if (shape.kind === "sphere" && orthogonal)
        return sphere(at, shape.radius, sides);

      // The columns clipped at height h form a convex prism. The intersection
      // predicate grows monotonically with h, including circular side contact.
      return roundPrism(
        support,
        sides,
        axis,
        project,
        bottom.y,
        support(PhysicalShapeFaceContactImplementationData.UP).y,
      );
    }
    let best: AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined;
    for (const sides of pieces) {
      const candidate:
        | AutoMovieEnginePhysicsFaceContactTypes.IContact
        | undefined = read(sides);
      if (candidate === undefined) continue;
      if (best === undefined || candidate.clearance < best.clearance)
        best = candidate;
    }
    return best;
  };
}

function physicalShapeFaceContact(
  pose: IAutoMovieRigidTransform,
  shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
  face: IAutoMovieRigidTransform,
  outline: readonly IAutoMovieVector3[],
  column: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  return physicalShapeFaceContactPrepare(face, outline, column)(pose, shape);
}

/*
 * Prepared bounded contact geometry and its exact solid inputs.
 */

/*
 * Preserve a concave polygon's real boundary by clipping its convex pieces.
 */
function partition(
  outline: readonly IAutoMovieVector3[],
): readonly (readonly ISide[])[] {
  const sides: readonly ISide[] = polygon(outline);
  if (sides.length === 0) return [];
  if (
    sides.every((side: ISide): boolean =>
      outline.every(
        (point: IAutoMovieVector3): boolean =>
          offset(side, point) >=
          -32 * Number.EPSILON * AutoMovieEngineVector3.distance(side.a, point),
      ),
    )
  )
    return [sides];
  const points: readonly IAutoMoviePlanarPoint[] = outline.map(
    ({ x, z }: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x, y: z }),
  );
  return AutoMovieEngineDrawing.triangulateAutoMoviePolygon(points)
    .map((triangle): ISide[] =>
      polygon(triangle.map((i: number): IAutoMovieVector3 => outline[i]!)),
    )
    .filter((piece: ISide[]): boolean => piece.length !== 0);
}

/*
 * Read nonzero polygon edges and orient them toward the interior.
 */
function polygon(outline: readonly IAutoMovieVector3[]): ISide[] {
  let twice: number = 0;
  for (let i: number = 0; i < outline.length; ++i) {
    const a: IAutoMovieVector3 = outline[i]!;
    const b: IAutoMovieVector3 = outline[(i + 1) % outline.length]!;
    twice += a.x * b.z - a.z * b.x;
  }
  if (twice === 0) return [];
  const sign: number = Math.sign(twice);
  const result: ISide[] = [];
  for (let i: number = 0; i < outline.length; ++i) {
    const a: IAutoMovieVector3 = { ...outline[i]!, y: 0 };
    const b: IAutoMovieVector3 = {
      ...outline[(i + 1) % outline.length]!,
      y: 0,
    };
    const length: number = Math.hypot(b.x - a.x, b.z - a.z);
    if (length > 0)
      result.push({
        a,
        b,
        inward: {
          x: (sign * (a.z - b.z)) / length,
          y: 0,
          z: (sign * (b.x - a.x)) / length,
        },
      });
  }
  return result;
}

/*
 * Signed distance inside the side in metres.
 */
function offset(side: ISide, point: IAutoMovieVector3): number {
  return AutoMovieEngineVector3.dot(
    side.inward,
    AutoMovieEngineVector3.subtract(point, side.a),
  );
}

/*
 * Clip a tangent segment to the convex face without extending a point hold.
 */
function clipSegment(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  sides: readonly ISide[],
): readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined {
  let from: number = 0;
  let to: number = 1;
  for (const side of sides) {
    const da: number = offset(side, a);
    const db: number = offset(side, b);
    if (da < 0 && db < 0) return undefined;
    if (da < 0) from = Math.max(from, da / (da - db));
    if (db < 0) to = Math.min(to, da / (da - db));
    if (from > to) return undefined;
  }
  return [
    AutoMovieEngineVector3.lerp(a, b, from),
    AutoMovieEngineVector3.lerp(a, b, to),
  ];
}

/*
 * A sphere's lowest visible witness is over the nearest point of the face.
 */
function sphere(
  centre: IAutoMovieVector3,
  radius: number,
  sides: readonly ISide[],
): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  let squared: number = Infinity;
  let point: IAutoMovieVector3 | undefined;
  for (const { a, b } of sides) {
    const edge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
    const t: number = Math.max(
      0,
      Math.min(
        1,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(centre, a),
          edge,
        ) / AutoMovieEngineVector3.dot(edge, edge),
      ),
    );
    const candidate: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      a,
      edge,
      t,
    );
    const distance: number =
      (candidate.x - centre.x) ** 2 + (candidate.z - centre.z) ** 2;
    if (distance < squared) {
      squared = distance;
      point = candidate;
    }
  }
  return point === undefined || squared > radius * radius
    ? undefined
    : { point, clearance: centre.y - Math.sqrt(radius * radius - squared) };
}

/*
 * Clip each polygon of the solid to the actual vertical face columns.
 */
function polytope(
  loops: readonly (readonly IAutoMovieVector3[])[],
  place: (point: IAutoMovieVector3) => IAutoMovieVector3,
  sides: readonly ISide[],
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  let best: IAutoMovieVector3 | undefined;
  const candidates: IAutoMovieVector3[] = [];
  for (const loop of loops) {
    let clipped: IAutoMovieVector3[] = loop.map(place);
    for (const side of sides) {
      const next: IAutoMovieVector3[] = [];
      let previous: IAutoMovieVector3 | undefined = clipped.at(-1);
      if (previous === undefined) break;
      let prior: number = offset(side, project(previous));
      for (const point of clipped) {
        const current: number = offset(side, project(point));
        if ((current < 0 && prior > 0) || (current > 0 && prior < 0))
          next.push(
            AutoMovieEngineVector3.lerp(
              previous,
              point,
              prior / (prior - current),
            ),
          );
        if (current >= 0) next.push(point);
        previous = point;
        prior = current;
      }
      clipped = next;
    }
    for (const point of clipped) {
      candidates.push(point);
      if (best === undefined || point.y < best.y) best = point;
    }
  }
  if (best === undefined) return undefined;
  const tolerance: number = 64 * Number.EPSILON * Math.max(1, Math.abs(best.y));
  const patch: IAutoMovieVector3[] = [];
  for (const candidate of candidates)
    if (candidate.y - best.y <= tolerance) {
      const point: IAutoMovieVector3 = project(candidate);
      if (
        !patch.some(
          (other: IAutoMovieVector3): boolean =>
            AutoMovieEngineVector3.distance(point, other) <= tolerance,
        )
      )
        patch.push(point);
    }
  if (patch.length <= 1) return { point: project(best), clearance: best.y };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    patch.reduce(
      (total: IAutoMovieVector3, point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(total, point),
      { x: 0, y: 0, z: 0 },
    ),
    1 / patch.length,
  );
  return {
    point: centre,
    clearance: best.y,
    patch,
  };
}

/*
 * Six axis-aligned face loops before the box is posed.
 */
function box(half: IAutoMovieVector3): IAutoMovieVector3[][] {
  const result: IAutoMovieVector3[][] = [];
  for (const [axis, first, second] of [
    ["x", "y", "z"],
    ["y", "z", "x"],
    ["z", "x", "y"],
  ] as const)
    for (const sign of [-1, 1])
      result.push(
        (
          [
            [1, 1],
            [-1, 1],
            [-1, -1],
            [1, -1],
          ] as const
        ).map(([u, v]): IAutoMovieVector3 => {
          const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
          point[axis] = sign * half[axis];
          point[first] = u * half[first];
          point[second] = v * half[second];
          return point;
        }),
      );
  return result;
}

/*
 * The real circular face and the opposite cap or tip support a flat-ended
 * solid.
 */
function roundSupport(
  shape: Exclude<
    AutoMovieEnginePhysicsFaceContactTypes.Shape,
    IAutoMoviePhysicalShape
  >,
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    direction,
  );
  const r: number = Math.hypot(d.x, d.z);
  const half: number = shape.height / 2;
  const p: IAutoMovieVector3 = {
    x: r === 0 ? 0 : (d.x * shape.radius) / r,
    y: d.y >= 0 || shape.kind === "cone" ? half : -half,
    z: r === 0 ? 0 : (d.z * shape.radius) / r,
  };
  if (shape.kind === "cone" && d.y * shape.height + r * shape.radius < 0) {
    p.x = 0;
    p.y = -half;
    p.z = 0;
  }
  return AutoMovieEngineVector3.add(
    centre,
    AutoMovieEngineQuaternion.rotateVector(rotation, p),
  );
}

/*
 * Bracket the first height at which the two convex solids intersect.
 */
function roundPrism(
  support: AutoMovieEnginePhysicsGjkTypes.Support,
  sides: readonly ISide[],
  column: IAutoMovieVector3,
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
  bottom: number,
  top: number,
): AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  const tolerance: number =
    64 * Number.EPSILON * Math.max(1, Math.abs(bottom), Math.abs(top));
  function intersects(
    height: number,
  ): ReturnType<typeof physicalShapeGjkWitnessPhysics> {
    return physicalShapeGjkWitnessPhysics(
      support,
      (direction: IAutoMovieVector3): IAutoMovieVector3 => {
        let point: IAutoMovieVector3 = sides[0]!.a;
        let score: number = AutoMovieEngineVector3.dot(point, direction);
        for (const { a } of sides) {
          const next: number = AutoMovieEngineVector3.dot(a, direction);
          if (next > score) {
            point = a;
            score = next;
          }
        }
        const y: number =
          AutoMovieEngineVector3.dot(direction, column) >= 0
            ? height
            : bottom - tolerance;
        return AutoMovieEngineVector3.addScaled(point, column, y);
      },
      tolerance,
    );
  }
  let lo: number = bottom;
  let hi: number = top;
  let found: ReturnType<typeof intersects> = intersects(hi);
  if (found.distance > tolerance) return undefined;
  for (let i: number = 0; i < 52 && hi - lo > tolerance; ++i) {
    const middle: number = (lo + hi) / 2;
    const next: ReturnType<typeof intersects> = intersects(middle);
    if (next.distance > tolerance) lo = middle;
    else {
      hi = middle;
      found = next;
    }
  }
  return { point: project(found.point), clearance: hi };
}
/*
 * One boundary in the face plane and its inward normal.
 */
interface ISide {
  /*
   * The edge start in the face plane.
   */
  a: IAutoMovieVector3;
  /*
   * The edge end in the face plane.
   */
  b: IAutoMovieVector3;
  /*
   * The edge's unit inward direction.
   */
  inward: IAutoMovieVector3;
}

interface IPhysicalShapeFaceContactImplementation {
  physicalShapeFaceContact: typeof physicalShapeFaceContact;
  physicalShapeFaceContactPrepare: typeof physicalShapeFaceContactPrepare;
}
