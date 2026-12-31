import type {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltOpening,
  IAutoMovieSpaceLayer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import { outlineHull } from "../planar-outline/outlineHull";

/** Sine below which two rays are too close to state the plane through them. */
const PARALLEL: number = 1 / 1_048_576;

const ring = prepareVertices("x", "y");

/**
 * Portal-clipped convex sight cones following Luebke and Georges (1995),
 * "Portals and Mirrors: Simple, Fast Evaluation of Potentially Visible Sets",
 * using Sutherland-Hodgman polygon clipping in direction space.
 */
export namespace sightCone {
  /** The directions in which a point still sees, as one convex cone. */
  export interface ICone {
    /** Unit directions of the cone's edges in order around it. Empty when nothing is seen. */
    readonly rays: readonly IAutoMovieVector3[];
    /** Unit normals of its bounding planes, pointing into the cone. */
    readonly planes: readonly IAutoMovieVector3[];
  }

  /**
   * Angle in radians by which a sight line may miss a bounding plane and still
   * count as inside it, covering rounding only.
   */
  export const SLACK: number = 1 / 1_073_741_824;

  /** Narrowest convex cone around directions that all lean toward `axis`. */
  export function build(
    directions: readonly IAutoMovieVector3[],
    axis: IAutoMovieVector3,
  ): ICone {
    const lean = [Math.abs(axis.x), Math.abs(axis.y), Math.abs(axis.z)];
    const least: number = lean.indexOf(Math.min(...lean));
    const right: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(
        { x: least === 0 ? 1 : 0, y: least === 1 ? 1 : 0, z: least === 2 ? 1 : 0 },
        axis,
      ),
    );
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, right);
    const rays: IAutoMovieVector3[] = ring(
      directions.map((direction) => {
        const depth: number = AutoMovieGeometryVector3.dot(direction, axis);
        return {
          x: AutoMovieGeometryVector3.dot(direction, right) / depth,
          y: AutoMovieGeometryVector3.dot(direction, up) / depth,
          ray: AutoMovieGeometryVector3.normalize(direction),
        };
      }),
    ).map((corner) => corner.ray);
    const planes: IAutoMovieVector3[] = rays.flatMap((ray, index) => {
      const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
        ray,
        rays[(index + 1) % rays.length]!,
      );
      const sine: number = AutoMovieGeometryVector3.length(normal);
      return sine > PARALLEL ? [AutoMovieGeometryVector3.scale(normal, 1 / sine)] : [];
    });
    return { rays, planes };
  }

  /** Directions common to two cones, where `null` is every direction. */
  export function narrow(
    sight: ICone | null,
    portal: ICone | null,
  ): ICone | null {
    if (sight === null) return portal;
    if (portal === null) return sight;
    let rays: IAutoMovieVector3[] = [...sight.rays];
    for (const plane of portal.planes) {
      rays = rays.flatMap((ray, index) => {
        const next: IAutoMovieVector3 = rays[(index + 1) % rays.length]!;
        const here: number = AutoMovieGeometryVector3.dot(ray, plane);
        const there: number = AutoMovieGeometryVector3.dot(next, plane);
        const kept: IAutoMovieVector3[] = here >= -SLACK ? [ray] : [];
        if ((here >= -SLACK) !== (there >= -SLACK)) {
          const at: number = Math.min(1, Math.max(0, here / (here - there)));
          kept.push(AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(ray, 1 - at), next, at)));
        }
        return kept;
      });
    }
    return { rays, planes: [...sight.planes, ...portal.planes] };
  }

  /** Whether `outer` contains every direction of `inner`, where `null` is every direction. */
  export function covers(
    outer: ICone | null,
    inner: ICone | null,
  ): boolean {
    if (outer === null) return true;
    if (inner === null) return false;
    return inner.rays.every((ray) =>
      outer.planes.every((plane) => AutoMovieGeometryVector3.dot(ray, plane) >= -2 * SLACK),
    );
  }

  /** Whether a unit direction lies within a cone (`null` covers all directions). */
  export function containsDirection(
    cone: ICone | null,
    unitDirection: IAutoMovieVector3,
  ): boolean {
    if (cone === null) return true;
    if (cone.rays.length === 0) return false;
    return cone.planes.every((plane) => AutoMovieGeometryVector3.dot(unitDirection, plane) >= -SLACK);
  }

  /**
   * Directions in which a camera can look through one opening, or `null` when
   * the camera stands inside the opening void or the boundary states no face.
   */
  export function opening(
    boundary: IAutoMovieBuiltBoundary,
    portal: IAutoMovieBuiltOpening,
    camera: IAutoMovieVector3,
  ): ICone | null {
    const face: IAutoMovieBoundaryFace | undefined = boundary.face;
    if (face === undefined) return null;
    const outline: IAutoMovieVector2[] = ring(
      portal.profile === undefined ? face.outline : outlineHull(portal.profile),
    );
    const eye: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(face.rotation),
      AutoMovieGeometryVector3.subtract(camera, face.origin),
    );
    let gap: number = Math.abs(eye.z) - face.thickness;
    let axis: IAutoMovieVector3 = { x: 0, y: 0, z: eye.z > 0 ? -1 : 1 };
    outline.forEach((from, index) => {
      const to: IAutoMovieVector2 = outline[(index + 1) % outline.length]!;
      const length: number = hypotBinary64(to.x - from.x, to.y - from.y);
      const inward = {
        x: (from.y - to.y) / length,
        y: (to.x - from.x) / length,
        z: 0,
      };
      const outside: number =
        inward.x * (from.x - eye.x) + inward.y * (from.y - eye.y);
      if (outside > gap) {
        gap = outside;
        axis = inward;
      }
    });
    const directions: IAutoMovieVector3[] = outline.flatMap((corner) =>
      [-face.thickness, face.thickness].map((z) => ({
        x: corner.x - eye.x,
        y: corner.y - eye.y,
        z: z - eye.z,
      })),
    );
    if (gap <= SLACK * Math.max(...directions.map(AutoMovieGeometryVector3.length))) return null;
    return build(
      directions.map((direction) => AutoMovieGeometryQuaternion.rotateVector(face.rotation, direction)),
      AutoMovieGeometryQuaternion.rotateVector(face.rotation, axis),
    );
  }

  /**
   * Traverse portals from `starts` clipping the view cone at each open or transparent
   * opening, skipping closed opaque openings so rooms behind closed doors add no work.
   *
   * Returns a map from each reachable space id (or `null` for exterior) to the list
   * of surviving sight cones entering it.
   */
  export function reachCones(props: {
    readonly environment: IAutoMovieSpaceLayer;
    readonly camera: IAutoMovieVector3;
    readonly starts: readonly (string | null)[];
    readonly view: ICone | null;
    readonly closedOpenings?: ReadonlySet<string>;
    readonly onOpeningVisited?: (openingId: string) => void;
  }): Map<string | null, readonly (ICone | null)[]> {
    const { environment, camera, closedOpenings, onOpeningVisited } = props;
    const boundaries = new Map<string, IAutoMovieBuiltBoundary>(
      environment.boundaries.map((b) => [b.id, b]),
    );
    const exits = new Map<
      string | null,
      { readonly id: string; readonly to: string | null; readonly boundary: IAutoMovieBuiltBoundary; readonly portal: IAutoMovieBuiltOpening }[]
    >();

    for (const portal of environment.openings) {
      if (closedOpenings?.has(portal.id)) continue;
      const boundary = boundaries.get(portal.boundary);
      if (!boundary || boundary.spaces.length === 0) continue;
      const a: string | null = boundary.spaces[0]!;
      const b: string | null = boundary.spaces[1] ?? null;
      let fromA = exits.get(a);
      if (!fromA) exits.set(a, fromA = []);
      fromA.push({ id: portal.id, to: b, boundary, portal });
      let fromB = exits.get(b);
      if (!fromB) exits.set(b, fromB = []);
      fromB.push({ id: portal.id, to: a, boundary, portal });
    }

    const walked = new Map<string | null, (ICone | null)[]>();
    const queue: { readonly place: string | null; readonly sight: ICone | null }[] = [];
    const coneCache = new Map<string, ICone | null>();

    function enter(place: string | null, sight: ICone | null): void {
      if (sight !== null && sight.rays.length === 0) return;
      const before = walked.get(place) ?? [];
      if (before.some((outer) => covers(outer, sight))) return;
      walked.set(place, [...before, sight]);
      queue.push({ place, sight });
    }

    for (const start of props.starts) enter(start, props.view);
    for (let head: number = 0; head < queue.length; ++head) {
      const { place, sight } = queue[head]!;
      for (const exit of exits.get(place) ?? []) {
        onOpeningVisited?.(exit.id);
        let portalCone: ICone | null | undefined = coneCache.get(exit.id);
        if (portalCone === undefined) {
          portalCone = opening(exit.boundary, exit.portal, camera);
          coneCache.set(exit.id, portalCone);
        }
        enter(exit.to, narrow(sight, portalCone));
      }
    }

    return walked;
  }
}
