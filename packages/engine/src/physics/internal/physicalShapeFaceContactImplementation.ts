import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDrawing } from "../../drawing/AutoMovieEngineDrawing";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigidTransform } from "../../math/AutoMovieEngineRigidTransform";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsFaceContactTypes } from "../AutoMovieEnginePhysicsFaceContactTypes";
import type { AutoMovieEnginePhysicsGjkTypes } from "../AutoMovieEnginePhysicsGjkTypes";
import { PhysicalShapeFaceContactImplementationData } from "./PhysicalShapeFaceContactImplementationData";
import { physicalShapeFrame } from "./physicalShapeFrame";
import { prepareReadShapeSupport } from "./prepareReadShapeSupport";

/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapeFaceContactImplementation: IPhysicalShapeFaceContactImplementation =
  {
    preparePhysicalShapeFaceContact,
  };

/*
 * Prepare a face outline for repeated shape placements. The column direction
 * is expressed in face space and has nonzero Y. Its default follows the face
 * normal. A terrain owning world-horizontal bounds can pass its local world
 * vertical instead, preserving the same boundary at every height.
 */
function preparePhysicalShapeFaceContact(
  face: IAutoMovieRigidTransform,
  outline: readonly IAutoMovieVector3[],
  column: IAutoMovieVector3 = PhysicalShapeFaceContactImplementationData.UP,
): (
  shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
) => (
  pose: IAutoMovieRigidTransform,
) => AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    face.rotation,
  );
  const pieces: readonly (readonly ISide[])[] = partition(outline);
  if (pieces.length === 0) return () => () => undefined;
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
  const clips: readonly ReturnType<typeof prepareClipSegment>[] =
    pieces.map(prepareClipSegment);
  const spheres: readonly ReturnType<typeof prepareSphere>[] =
    pieces.map(prepareSphere);
  const polytopes: readonly ReturnType<typeof preparePolytope>[] = pieces.map(
    (sides) => preparePolytope(sides, project),
  );
  const prisms: readonly ReturnType<typeof prepareRoundPrism>[] = pieces.map(
    (sides) => prepareRoundPrism(sides, axis, project),
  );
  return (shape) => {
    const frameAt: ReturnType<typeof physicalShapeFrame.preparePhysicalShapeFrame> =
      physicalShapeFrame.preparePhysicalShapeFrame(shape);
    const supportAt: ReturnType<typeof prepareSupport> = prepareSupport(shape);
    const loops: readonly (readonly IAutoMovieVector3[])[] | undefined =
      shape.kind === "box"
        ? box(shape.halfExtents)
        : shape.kind === "hull"
          ? AutoMovieEnginePhysics.physicalShapeHull(shape).faces.map(
              ({ loop }) => loop,
            )
          : undefined;
    const sphereRadiusSquared: number | undefined =
      shape.kind === "sphere" && orthogonal
        ? shape.radius * shape.radius
        : undefined;
    const balls:
      | readonly ((centre: IAutoMovieVector3) => Contact)[]
      | undefined =
      sphereRadiusSquared !== undefined
        ? spheres.map((sphere) => sphere(sphereRadiusSquared))
        : undefined;
    const capsule: ICapsule | undefined =
      shape.kind === "capsule" && shape.halfLength > 0
        ? { halfLength: shape.halfLength, radius: shape.radius }
        : undefined;
    return (pose) => {
      const parent: IAutoMovieRigidTransform = {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(pose.position, face.position),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(inverse, pose.rotation),
      };
      const { centre: at, rotation: q } = frameAt(parent);
      const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
        AutoMovieEngineRigidTransform.preparePoint({
          position: at,
          rotation: q,
        });
      const support: AutoMovieEnginePhysicsGjkTypes.Support = supportAt(at, q);
      const bottom: IAutoMovieVector3 = support({ x: 0, y: -1, z: 0 });
      const minimum: IAutoMovieVector3 = project(bottom);
      const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined =
        capsule === undefined
          ? undefined
          : projectTangent(at, q, capsule, project);
      const placed: readonly (readonly IAutoMovieVector3[])[] | undefined =
        loops?.map((loop) => loop.map(place));
      function read(piece: number): Contact {
        if (placed !== undefined) return polytopes[piece]!(placed);
        if (ends !== undefined) {
          const interval:
            | readonly [IAutoMovieVector3, IAutoMovieVector3]
            | undefined = clips[piece]!(ends[0], ends[1]);
          if (interval !== undefined)
            return {
              point: AutoMovieEngineVector3.prepareLerp(
                interval[0],
                interval[1],
              )(0.5),
              clearance: bottom.y,
              ...(AutoMovieEngineVector3.distance(interval[0], interval[1]) > 0
                ? { patch: interval }
                : {}),
            };
        }
        if (
          pieces[piece]!.every(
            (side: ISide): boolean => side.offset(minimum) >= 0,
          )
        )
          return { point: minimum, clearance: bottom.y };
        if (balls !== undefined) return balls[piece]!(at);

        // The columns clipped at height h form a convex prism. The intersection
        // predicate grows monotonically with h, including circular side contact.
        return prisms[piece]!(
          support,
          bottom.y,
          support(PhysicalShapeFaceContactImplementationData.UP).y,
        );
      }
      let best: Contact;
      for (let piece: number = 0; piece < pieces.length; ++piece) {
        const candidate: Contact = read(piece);
        if (candidate === undefined) continue;
        if (best === undefined || candidate.clearance < best.clearance)
          best = candidate;
      }
      return best;
    };
  };
}

/** The lowest capsule axis projected once for every piece of the face. */
function projectTangent(
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  capsule: ICapsule,
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
): readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined {
  const tangent: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    PhysicalShapeFaceContactImplementationData.UP,
  );
  if (!(Math.abs(tangent.y) <= 8 * Number.EPSILON)) return undefined;
  const lowest: IAutoMovieVector3 = { ...centre, y: centre.y - capsule.radius };
  return [
    project(
      AutoMovieEngineVector3.addScaled(lowest, tangent, -capsule.halfLength),
    ),
    project(
      AutoMovieEngineVector3.addScaled(lowest, tangent, capsule.halfLength),
    ),
  ];
}

/*
 * A solid's support in face space at its placed frame.
 */
function prepareSupport(
  shape: AutoMovieEnginePhysicsFaceContactTypes.Shape,
): (
  at: IAutoMovieVector3,
  q: IAutoMovieQuaternion,
) => AutoMovieEnginePhysicsGjkTypes.Support {
  if ("id" in shape) {
    const read: ReturnType<typeof prepareReadShapeSupport> =
      prepareReadShapeSupport(shape);
    return (centre, rotation) =>
      read({
        centre,
        rotation,
        inverse: AutoMovieEngineQuaternion.inverse(rotation),
      });
  }
  const round: ReturnType<typeof prepareRoundSupport> =
    prepareRoundSupport(shape);
  return round;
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
          side.offset(point) >=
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
    if (length > 0) {
      const inward: IAutoMovieVector3 = {
        x: (sign * (a.z - b.z)) / length,
        y: 0,
        z: (sign * (b.x - a.x)) / length,
      };
      result.push({ a, b, inward, offset: prepareOffset(a, inward) });
    }
  }
  return result;
}

/*
 * Signed distance inside the side in metres.
 */
function prepareOffset(
  a: IAutoMovieVector3,
  inward: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
  return (point) =>
    AutoMovieEngineVector3.dot(
      inward,
      AutoMovieEngineVector3.subtract(point, a),
    );
}

/*
 * Clip a tangent segment to the convex face without extending a point hold.
 */
function prepareClipSegment(
  sides: readonly ISide[],
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined {
  return (a, b) => {
    let from: number = 0;
    let to: number = 1;
    for (const side of sides) {
      const da: number = side.offset(a);
      const db: number = side.offset(b);
      if (da < 0 && db < 0) return undefined;
      if (da < 0) from = Math.max(from, da / (da - db));
      if (db < 0) to = Math.min(to, da / (da - db));
      if (from > to) return undefined;
    }
    const sample = AutoMovieEngineVector3.prepareLerp(a, b);
    return [sample(from), sample(to)];
  };
}

/*
 * A sphere's lowest visible witness is over the nearest point of the face.
 */
function prepareSphere(
  sides: readonly ISide[],
): (radiusSquared: number) => (centre: IAutoMovieVector3) => Contact {
  const edges: readonly IAutoMovieVector3[] = sides.map(({ a, b }) =>
    AutoMovieEngineVector3.subtract(b, a),
  );
  const squares: readonly number[] = edges.map((edge) =>
    AutoMovieEngineVector3.dot(edge, edge),
  );
  return (radiusSquared) => (centre) => {
    let squared: number = Infinity;
    let point: IAutoMovieVector3 | undefined;
    for (const [index, { a }] of sides.entries()) {
      const edge: IAutoMovieVector3 = edges[index]!;
      const u: number = Math.max(
        0,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(centre, a),
            edge,
          ) / squares[index]!,
        ),
      );
      const candidate: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        a,
        edge,
        u,
      );
      const distance: number =
        (candidate.x - centre.x) ** 2 + (candidate.z - centre.z) ** 2;
      if (distance < squared) {
        squared = distance;
        point = candidate;
      }
    }
    return point === undefined || squared > radiusSquared
      ? undefined
      : { point, clearance: centre.y - Math.sqrt(radiusSquared - squared) };
  };
}

/*
 * Clip each polygon of the solid to the actual vertical face columns.
 */
function preparePolytope(
  sides: readonly ISide[],
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
): (
  loops: readonly (readonly IAutoMovieVector3[])[],
) => Contact {
  return (loops) => {
    let best: IAutoMovieVector3 | undefined;
    const candidates: IAutoMovieVector3[] = [];
    for (const loop of loops) {
      let clipped: readonly IAutoMovieVector3[] = loop;
      for (const side of sides) {
        const next: IAutoMovieVector3[] = [];
        let previous: IAutoMovieVector3 | undefined = clipped.at(-1);
        if (previous === undefined) break;
        let prior: number = side.offset(project(previous));
        for (const point of clipped) {
          const current: number = side.offset(project(point));
          if ((current < 0 && prior > 0) || (current > 0 && prior < 0))
            next.push(
              AutoMovieEngineVector3.prepareLerp(previous, point)(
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
    const coincident = preparePatchCoincidence(tolerance);
    const patch: IAutoMovieVector3[] = [];
    for (const candidate of candidates)
      if (candidate.y - best.y <= tolerance) {
        const point: IAutoMovieVector3 = project(candidate);
        if (
          !patch.some(
            (other: IAutoMovieVector3): boolean => coincident(point, other),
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
  };
}

/** Skip the norm unless the squared comparison reaches the rounding band. */
function preparePatchCoincidence(
  radius: number,
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => boolean {
  const bound: number = radius * radius;
  if (bound > 2 ** 1000)
    return (a, b): boolean => AutoMovieEngineVector3.distance(a, b) <= radius;
  const error: number = 4 * Number.EPSILON * bound;
  const low: number = bound - error;
  const high: number = bound + error;
  return (a, b): boolean => {
    const x: number = a.x - b.x;
    const y: number = a.y - b.y;
    const z: number = a.z - b.z;
    const squared: number = x * x + y * y + z * z;
    if (squared < low) return true;
    if (squared > high) return false;
    return AutoMovieEngineVector3.distance(a, b) <= radius;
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
function prepareRoundSupport(
  shape: Exclude<
    AutoMovieEnginePhysicsFaceContactTypes.Shape,
    IAutoMoviePhysicalShape
  >,
): (
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => AutoMovieEnginePhysicsGjkTypes.Support {
  const { height, radius } = shape;
  const cone: boolean = shape.kind === "cone";
  const half: number = height / 2;
  return (centre, rotation) => {
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(rotation);
    return (direction) => {
      const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        direction,
      );
      const r: number = Math.hypot(d.x, d.z);
      const p: IAutoMovieVector3 = {
        x: r === 0 ? 0 : (d.x * radius) / r,
        y: d.y >= 0 || cone ? half : -half,
        z: r === 0 ? 0 : (d.z * radius) / r,
      };
      if (cone && d.y * height + r * radius < 0) {
        p.x = 0;
        p.y = -half;
        p.z = 0;
      }
      return AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(rotation, p),
      );
    };
  };
}

/*
 * Bracket the first height at which the two convex solids intersect.
 */
function prepareRoundPrism(
  sides: readonly ISide[],
  column: IAutoMovieVector3,
  project: (point: IAutoMovieVector3) => IAutoMovieVector3,
): (
  support: AutoMovieEnginePhysicsGjkTypes.Support,
  bottom: number,
  top: number,
) => Contact {
  return (support, bottom, top) => {
    const tolerance: number =
      64 * Number.EPSILON * Math.max(1, Math.abs(bottom), Math.abs(top));
    function intersects(
      height: number,
    ): AutoMovieEnginePhysics.IPhysicalShapeGjkWitnessResult {
      return AutoMovieEnginePhysics.physicalShapeGjkWitness(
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
  };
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
  /*
   * Signed distance inside the side in metres.
   */
  offset(point: IAutoMovieVector3): number;
}

/*
 * A solid's contact with the face; none where they do not meet.
 */
type Contact = AutoMovieEnginePhysicsFaceContactTypes.IContact | undefined;

/*
 * A capsule with an axis.
 */
interface ICapsule {
  halfLength: number;
  radius: number;
}

interface IPhysicalShapeFaceContactImplementation {
  preparePhysicalShapeFaceContact: typeof preparePhysicalShapeFaceContact;
}
