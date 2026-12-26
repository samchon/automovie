import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftComposition } from "../../internal/loft-solid/ILoftComposition";
import type { ILoftFrame } from "../../internal/loft-solid/ILoftFrame";
import type { ILoftMesh } from "../../internal/loft-solid/ILoftMesh";
import type { ILoftPlane } from "../../internal/loft-solid/ILoftPlane";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { faceLoftPlane } from "../../internal/loft-solid/faceLoftPlane";
import { leaveLoftFrame } from "../../internal/loft-solid/leaveLoftFrame";
import { meshLoftGrid } from "../../internal/loft-solid/meshLoftGrid";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { reflectAcrossPlane } from "../../internal/loft-solid/reflectAcrossPlane";
import { relateLoftFrame } from "../../internal/loft-solid/relateLoftFrame";
import { shareLoftSkin } from "../../internal/loft-solid/shareLoftSkin";
import { turnAboutAxis } from "../../internal/loft-solid/turnAboutAxis";
import { turnLoftFrame } from "../../internal/loft-solid/turnLoftFrame";

/**
 * Closed bodies assembled from separately lofted parts.
 *
 * Each part is a closed loft through its own sketches. Unions and differences
 * combine the parts, and one closed mesh is cut from the result.
 */
export namespace AutoMovieGeometryLoftAssembly {
  /** Closed sketches of one part and the two points that close its ends. */
  export type ISketch = ILoftSolidSketch;

  /** Closed triangle mesh with the part and the place on it of every vertex. */
  export type IMesh = ILoftMesh;

  /** Rigid transform that carries a part to one of its places. */
  export type IPlace = ILoftFrame;

  /** Plane that reflects a part or a whole body. */
  export type IPlane = ILoftPlane;

  /** Tree of parts, unions and differences. */
  export type INode = IPart | IBlend;

  export interface IPart {
    readonly type: "part";
    readonly name: string;
    readonly sketch: ISketch;
    /**
     * Every place at which the part stands, such as {@link reflection} and
     * {@link turns} give them. Without one it stands as it is drawn. In a blend the
     * places count as children beside each other. Elsewhere they join in an edge.
     */
    readonly places?: readonly IPlace[];
  }

  export interface IBlend {
    /** A difference takes every later child away from the first. */
    readonly type: "union" | "difference";
    /** Width of the round transition between children. Zero leaves an edge. */
    readonly radius: number;
    readonly children: readonly INode[];
  }

  /** The place of a part that is reflected across a plane. */
  export function reflection(plane: IPlane): IPlace {
    return reflectAcrossPlane(plane);
  }

  /** The places of a part that repeats evenly round an axis, the first as it is drawn. */
  export function turns(
    axis: { readonly point: AutoMovieVector3Tuple; readonly direction: AutoMovieVector3Tuple }, count: number,
  ): IPlace[] {
    return turnAboutAxis(axis, count);
  }

  /**
   * Loft every part, combine them and mesh the result once.
   *
   * A single part that does not cross itself is meshed along its sketches and round them.
   *
   * @param mirror Plane across which the whole tree is its own reflection. The
   *   mesh is then one half and its reflection, at half the cost.
   */
  export function mesh(tree: INode, mirror?: IPlane): IMesh {
    // The mesh is cut with the mirror at x = 0, and all places are seen from there.
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    // All places of a part share one loft.
    const solids: Map<ISketch, ILoftSolid> = new Map();
    const join = (children: readonly ILoftComposition[]): ILoftComposition =>
      children.length === 1 ? children[0]! : { type: "union", radius: 0, children };
    const compose = (node: INode): ILoftComposition[] => {
      if (node.type !== "part") {
        const { type, radius } = node;
        const [first = [], ...others] = node.children.map(compose);
        // A difference takes from the first child as a whole.
        return [{ type, radius, children: [...(type === "union" ? first : [join(first)]), ...others.flat()] }];
      }
      const { name, sketch, places } = node;
      const solid: ILoftSolid = solids.get(sketch) ?? prepareLoftSolid(sketch);
      solids.set(sketch, solid);
      const stands: readonly (IPlace | null)[] = places?.length ? places : [null];
      return stands.map((place) =>
        ({ type: "part", name, solid, frame: view ? relateLoftFrame(view, place) : place, root: 0 }));
    };
    const symmetric: boolean = mirror !== undefined;
    const body: ILoftComposition = join(compose(tree));
    // A part that joins nothing knows its surface already, unless it crosses itself.
    const alone: IMesh | null = body.type === "part" && !symmetric ? meshLoftGrid(body) : null;
    if (alone) return alone;
    const cut: IMesh = contourLoftComposition(shareLoftSkin(body, symmetric), symmetric);
    if (!view) return cut;
    const { positions, normals, turned } = cut;
    for (let i = 0; i < positions.length; i += 3) {
      positions.set(leaveLoftFrame(view, positions[i]!, positions[i + 1]!, positions[i + 2]!), i);
      normals.set(turnLoftFrame(view, normals[i]!, normals[i + 1]!, normals[i + 2]!), i);
    }
    return { ...cut, turned: { ...turned, at: turned.at && leaveLoftFrame(view, ...turned.at) } };
  }

  /** Prepare the signed distance of points to one part, negative inside. */
  export function prepareDistance(
    sketch: ISketch,
  ): (
    point: AutoMovieVector3Tuple,
  ) => number {
    const solid: ILoftSolid = prepareLoftSolid(sketch);
    return ([x, y, z]) => readLoftSolid({ solid, root: 0 }, x, y, z)!.distance;
  }

  /**
   * Find the fewest sketches of a part, and the fewest points round all of them,
   * whose loft stays within a tolerance of the dropped ones in either direction.
   *
   * @param options `mirror` keeps the reflection of the sketches or of the
   *   points of every sketch. `pinned` points stay, as corners do. `prominence`
   *   keeps the landmarks too: the sketches where the part is widest or
   *   narrowest and the points farthest from its middle or nearest to it, where
   *   the radius rises and falls by that much. `slack` adds a deviation of its own
   *   to every point of every sketch, for skin that nothing shows.
   * @returns Indices of the sketches and points that stay, in order, and their
   *   places, moved within the tolerance to where the curves fit best.
   */
  export function reduce(
    sketch: ISketch, tolerance: number,
    options: {
      readonly mirror?: "rows" | "points"; readonly pinned?: readonly number[]; readonly prominence?: number;
      readonly slack?: readonly (readonly number[])[];
    } = {},
  ): { rows: number[]; points: number[]; places: AutoMovieVector3Tuple[][] } {
    return reduceLoftSketch(sketch, tolerance, options);
  }
}
