import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftSkinNet } from "../../internal/loft-net/ILoftSkinNet";
import { carryLoftSkinNet } from "../../internal/loft-net/carryLoftSkinNet";
import { prepareLoftSkinNet } from "../../internal/loft-net/prepareLoftSkinNet";
import type { ILoftComposition } from "../../internal/loft-solid/ILoftComposition";
import type { ILoftFrame } from "../../internal/loft-solid/ILoftFrame";
import type { ILoftMesh } from "../../internal/loft-solid/ILoftMesh";
import type { ILoftNode } from "../../internal/loft-solid/ILoftNode";
import type { ILoftPlane } from "../../internal/loft-solid/ILoftPlane";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { composeLoftNodes } from "../../internal/loft-solid/composeLoftNodes";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { enterLoftFrame } from "../../internal/loft-solid/enterLoftFrame";
import { faceLoftPlane } from "../../internal/loft-solid/faceLoftPlane";
import { leaveLoftFrame } from "../../internal/loft-solid/leaveLoftFrame";
import { meshLoftGrid } from "../../internal/loft-solid/meshLoftGrid";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../../internal/loft-solid/readLoftComposition";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { reflectAcrossPlane } from "../../internal/loft-solid/reflectAcrossPlane";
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
  export type INode = ILoftNode;

  /** A sketched part at the places that {@link reflection} and {@link turns} give. */
  export type IPart = ILoftNode.IPart;

  /** Union or difference of parts. */
  export type IBlend = ILoftNode.IBlend;

  /** Mesh of a tree written as places on its parts, which other sizes of the same parts can take over. */
  export type INet = ILoftSkinNet;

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
    const symmetric: boolean = mirror !== undefined;
    const body: ILoftComposition = composeLoftNodes(tree, view);
    // A part that joins nothing knows its surface already, unless it crosses itself.
    const alone: IMesh | null = body.type === "part" && !symmetric ? meshLoftGrid(body) : null;
    return alone ?? leaveView(view, contourLoftComposition(shareLoftSkin(body, symmetric), symmetric));
  }

  /**
   * Mesh a tree and write its vertices as places on the parts.
   *
   * @param mirror As for {@link mesh}. {@link carry} takes the same one.
   */
  export function prepareNet(tree: INode, mirror?: IPlane): { readonly mesh: IMesh; readonly net: INet } {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const symmetric: boolean = mirror !== undefined;
    const body: ILoftComposition = shareLoftSkin(composeLoftNodes(tree, view), symmetric);
    const cut: IMesh = contourLoftComposition(body, symmetric);
    const net: INet = prepareLoftSkinNet(cut, body, symmetric);
    return { mesh: leaveView(view, cut), net };
  }

  /**
   * Give the vertices of a net on the same tree with parts of other sizes and places.
   *
   * The triangles stay those of the net. `lost` names the parts whose skins met in a
   * vertex of the net and meet nowhere near it now.
   *
   * @param tree The parts of the net in the same order. Its sketches state `places`
   *   wherever the number of sketches differs.
   */
  export function carry(net: INet, tree: INode, mirror?: IPlane): {
    readonly positions: Float64Array;
    readonly normals: Float64Array;
    readonly lost: readonly (readonly string[])[];
  } {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    // The net knows the share of every skin in a join, so none is worked out again.
    const { positions, normals, lost } = carryLoftSkinNet(net, composeLoftNodes(tree, view));
    return {
      ...leaveView(view, { positions, normals, turned: { count: 0, at: null } }),
      lost: lost.map(({ on }) => on.map(({ part }) => net.parts[part]!)),
    };
  }

  /** Turn vertices that are seen from a frame back, in place. */
  function leaveView<Mesh extends Pick<IMesh, "positions" | "normals" | "turned">>(view: ILoftFrame | null, cut: Mesh): Mesh {
    if (!view) return cut;
    const { positions, normals, turned } = cut;
    for (let i = 0; i < positions.length; i += 3) {
      positions.set(leaveLoftFrame(view, positions[i]!, positions[i + 1]!, positions[i + 2]!), i);
      normals.set(turnLoftFrame(view, normals[i]!, normals[i + 1]!, normals[i + 2]!), i);
    }
    return { ...cut, turned: { ...turned, at: turned.at && leaveLoftFrame(view, ...turned.at) } };
  }

  /**
   * Prepare the signed distance to a sketch or a tree, negative inside.
   * Points and distances use the coordinates and units of the drawing. A tree
   * has the same joins, cuts and optional plane of symmetry as in {@link mesh}.
   */
  export function prepareDistance(
    tree: ISketch | INode, mirror?: IPlane,
  ): (point: AutoMovieVector3Tuple) => number {
    if (!("type" in tree)) {
      const solid: ILoftSolid = prepareLoftSolid(tree);
      return ([x, y, z]) => readLoftSolid({ solid, root: 0 }, x, y, z)!.distance;
    }
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const body: ILoftComposition = shareLoftSkin(composeLoftNodes(tree, view), mirror !== undefined);
    return (point) => readLoftComposition(body, ...enterLoftFrame(view, ...point))!.distance;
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
