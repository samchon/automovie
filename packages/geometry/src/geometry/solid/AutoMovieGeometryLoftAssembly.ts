import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftAddedJoin } from "../../internal/loft-net/ILoftAddedJoin";
import type { ILoftCarryTrace } from "../../internal/loft-net/ILoftCarryTrace";
import type { ILoftSkinNet } from "../../internal/loft-net/ILoftSkinNet";
import { carryLoftSkinNet } from "../../internal/loft-net/carryLoftSkinNet";
import { findAddedLoftJoins } from "../../internal/loft-net/findAddedLoftJoins";
import { loftChartDirections } from "../../internal/loft-net/loftChartDirections";
import { loftNetLayout } from "../../internal/loft-net/loftNetLayout";
import { loftNetSource } from "../../internal/loft-net/loftNetSource";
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
import { isSameLoftFrame } from "../../internal/loft-solid/isSameLoftFrame";
import { leaveLoftFrame } from "../../internal/loft-solid/leaveLoftFrame";
import { meshLoftGrid } from "../../internal/loft-solid/meshLoftGrid";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../../internal/loft-solid/readLoftComposition";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { reflectAcrossPlane } from "../../internal/loft-solid/reflectAcrossPlane";
import { sampleLoftCharts } from "../../internal/loft-solid/sampleLoftCharts";
import { shareLoftSkin } from "../../internal/loft-solid/shareLoftSkin";
import { tellTurnedLoftTriangles } from "../../internal/loft-solid/tellTurnedLoftTriangles";
import { turnAboutAxis } from "../../internal/loft-solid/turnAboutAxis";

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
  export type INet = ILoftSkinNet & {
    /** Authored coordinates and joins for detecting changes within a saved neighbourhood. */
    readonly source: Float64Array;
    readonly directions: readonly boolean[];
    readonly layout: readonly string[];
    readonly symmetric: boolean;
    readonly view: ILoftFrame | null;
  };

  /** Evidence for a possible join, with lengths in the coordinates of the sketches. */
  export type IAddedJoin = ILoftAddedJoin;

  /** Compare original and carried patches and observe the first landing. */
  export type ICarryTrace = ILoftCarryTrace;

  /** A changed layout has no correspondence. Otherwise report findings at the carried vertices. */
  export type ICarry = { readonly incompatible: readonly string[] } | {
    readonly incompatible: null;
    readonly positions: Float64Array;
    readonly normals: Float64Array;
    readonly charts: Float64Array;
    readonly turned: IMesh["turned"];
    /** Largest absolute local distance, in sketch units, and its vertex. */
    readonly residual: { readonly distance: number; readonly vertex: number };
    /** Faces that stay thin or turned over where the net has open ones, and a vertex of the first. Contour the tree again for them. */
    readonly pressed: { readonly count: number; readonly at: readonly [number, number, number] | null };
    /** Pairs with a possible new join outside the saved neighbourhood. */
    readonly added: readonly (readonly string[])[];
    /** First reaching patch for each pair, in the order of `added`. */
    readonly addedWitnesses: readonly IAddedJoin[];
    /** First overly wide bound per pair. Another patch of the same pair can still reach. */
    readonly outsideWitnesses: readonly IAddedJoin[];
    readonly lost: readonly (readonly string[])[];
    /** Original net crossings, in the order of the lost owner lists. */
    readonly lostCrossings: INet["crossings"];
  };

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
    // A single unreflected part tries `meshLoftGrid` first using only the sampled grid
    // and root AABB, avoiding BVH/dipole/slab/coeff construction unless self-contact
    // requires falling back to full dual contouring.
    const singleUnreflected: boolean =
      !symmetric &&
      tree.type === "part" &&
      (!tree.places || tree.places.length <= 1);
    if (singleUnreflected) {
      const partNode = tree as IPart;
      const lightSolid: ILoftSolid = prepareLoftSolid(partNode.sketch, true);
      const place: ILoftFrame | null = partNode.places?.[0] ?? null;
      const alone: IMesh | null = meshLoftGrid({
        type: "part",
        name: partNode.name,
        solid: lightSolid,
        frame: place,
        root: 0,
      });
      if (alone !== null) return alone;
    }
    const body: ILoftComposition = composeLoftNodes(tree, view);
    // A part that joins nothing knows its surface already, unless it crosses itself.
    const alone: IMesh | null = !singleUnreflected && body.type === "part" && !symmetric
      ? meshLoftGrid(body)
      : null;
    return alone ??
      leaveView(view, contourLoftComposition(shareLoftSkin(body, symmetric), symmetric));
  }

  /**
   * Sample the cubic surface of one sketch in its own coordinates.
   *
   * @param charts Pairs as in {@link IMesh.charts}. The station counts rows
   *   from zero, with tips at -1 and the row count. On a closed loft the
   *   row count returns to zero. A turn from 0 to 1 follows the mean chords.
   * @returns One xyz triple per pair in input order and units.
   * @throws RangeError for an incomplete pair or a place outside the sketch.
   */
  export function sample(sketch: ISketch, charts: Float64Array): Float64Array {
    return sampleLoftCharts(sketch, charts);
  }

  /**
   * Mesh a tree and write its vertices as places on the parts.
   *
   * @param mirror As for {@link mesh}. {@link carry} takes the same one.
   */
  export function prepareNet(
    tree: INode,
    mirror?: IPlane,
  ): { readonly mesh: IMesh; readonly net: INet } {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const symmetric: boolean = mirror !== undefined;
    const composed: ILoftComposition = composeLoftNodes(tree, view);
    const alone: IMesh | null = composed.type === "part" && !symmetric
      ? meshLoftGrid(composed)
      : null;
    const body: ILoftComposition = alone
      ? composed
      : shareLoftSkin(composed, symmetric);
    const cut: IMesh = alone ?? contourLoftComposition(body, symmetric);
    const source: Float64Array = cut.parts.length > 1
      ? Float64Array.from(loftNetSource(tree, view))
      : new Float64Array();
    const net: INet = {
      ...prepareLoftSkinNet(cut, body, symmetric),
      source,
      layout: loftNetLayout(tree),
      directions: loftChartDirections(body),
      symmetric,
      view,
    };
    return { mesh: leaveView(view, cut), net };
  }

  /**
   * Give the vertices of a net on the same tree with parts of other sizes and places.
   *
   * The triangles stay those of the net. `lost` names the parts whose skins met in a
   * vertex of the net and meet nowhere near it now. For an incompatible tree
   * or a possible new join, contour the tree again. A small local residual alone
   * does not establish that the same surface is closest across a fold.
   *
   * @param tree The parts of the net in the same order. Its sketches state `places`
   *   wherever the number of sketches differs.
   */
  export function carry(
    net: INet,
    tree: INode,
    mirror?: IPlane,
    trace?: ICarryTrace,
  ): ICarry {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const layout = loftNetLayout(tree);
    const incompatible: string[] = [];
    if (
      net.symmetric !== (mirror !==
      undefined) ||
      !isSameLoftFrame(net.view, view)
    )
      incompatible.push("The plane of reflection changed.");
    if (net.layout.length !== layout.length)
      incompatible.push("The number of nodes changed.");
    for (let i = 0; i < Math.min(layout.length, net.layout.length); ++i)
      if (layout[i] !== net.layout[i])
        incompatible.push(`Node ${i} changed from ${net.layout[i]} to ${layout[i]}.`);
    if (incompatible.length) return { incompatible };
    const composed = composeLoftNodes(tree, view);
    loftChartDirections(composed).forEach((reversed, i) => {
      if (reversed !== net.directions[i])
        incompatible.push(`The winding of part ${i} changed.`);
    });
    if (incompatible.length) return { incompatible };
    if (trace?.cut && trace.cut.length !== 3 * net.owners.length)
      throw new RangeError("Expected one original position per net vertex.");
    // Both projection and join checks must sample the target surface that
    // mesh() would draw, including its shared holds and folds.
    const body = shareLoftSkin(composed, mirror !== undefined);
    const { positions, normals, charts, residual, pressed, lost } = carryLoftSkinNet(
      net,
      body,
      trace,
    );
    const joins = findAddedLoftJoins(
      net,
      body,
      positions,
      loftNetSource(tree, view),
      trace?.cut,
      view,
    );
    turnBack(view, positions, normals);
    const first: number | undefined = pressed[0];
    return {
      incompatible: null,
      positions,
      normals,
      charts,
      residual,
      pressed: {
        count: pressed.length,
        at: first === undefined
          ? null
          : [positions[3 * first]!, positions[3 * first + 1]!, positions[3 * first + 2]!],
      },
      ...joins,
      turned: tellTurnedLoftTriangles(net.indices, positions, normals),
      lost: lost.map(({ on }) => on.map(({ part }) => net.parts[part]!)),
      lostCrossings: lost,
    };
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
      return ([x, y, z]) => readLoftSolid(
        { solid, root: 0 },
        x,
        y,
        z,
      )!.distance;
    }
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const body: ILoftComposition = shareLoftSkin(
      composeLoftNodes(tree, view),
      mirror !== undefined,
    );
    return (point) => readLoftComposition(
      body,
      ...enterLoftFrame(view, ...point),
    )!.distance;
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

  /** Turn vertices that are seen from a frame back, in place. */
  function turnBack(
    view: ILoftFrame | null,
    positions: Float64Array,
    normals: Float64Array,
  ): void {
    if (!view) return;
    const [[p0, p1, p2], [q0, q1, q2], [r0, r1, r2]] = view.axes;
    const [o0, o1, o2] = view.origin;
    for (let i: number = 0; i < positions.length; i += 3) {
      const px: number = positions[i]!;
      const py: number = positions[i + 1]!;
      const pz: number = positions[i + 2]!;
      positions[i] = p0 * px + q0 * py + r0 * pz + o0;
      positions[i + 1] = p1 * px + q1 * py + r1 * pz + o1;
      positions[i + 2] = p2 * px + q2 * py + r2 * pz + o2;
      const nx: number = normals[i]!;
      const ny: number = normals[i + 1]!;
      const nz: number = normals[i + 2]!;
      normals[i] = p0 * nx + q0 * ny + r0 * nz;
      normals[i + 1] = p1 * nx + q1 * ny + r1 * nz;
      normals[i + 2] = p2 * nx + q2 * ny + r2 * nz;
    }
  }

  function leaveView(view: ILoftFrame | null, mesh: IMesh): IMesh {
    if (!view) return mesh;
    turnBack(view, mesh.positions, mesh.normals);
    const { count, at } = mesh.crumbs;
    return {
      ...mesh,
      crumbs: { count, at: at && leaveLoftFrame(view, ...at) },
      turned: tellTurnedLoftTriangles(
        mesh.indices,
        mesh.positions,
        mesh.normals,
      ),
    };
  }
}
