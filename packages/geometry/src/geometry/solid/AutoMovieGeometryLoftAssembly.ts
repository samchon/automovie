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
import type { ILoftProjection } from "../../internal/loft-solid/ILoftProjection";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidReadCache } from "../../internal/loft-solid/ILoftSolidReadCache";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { composeLoftNodes } from "../../internal/loft-solid/composeLoftNodes";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { createNearestScratch } from "../../internal/loft-solid/createNearestScratch";
import { enterLoftFrame } from "../../internal/loft-solid/enterLoftFrame";
import { faceLoftPlane } from "../../internal/loft-solid/faceLoftPlane";
import { isSameLoftFrame } from "../../internal/loft-solid/isSameLoftFrame";
import { leaveLoftFrame } from "../../internal/loft-solid/leaveLoftFrame";
import { meshLoftGrid } from "../../internal/loft-solid/meshLoftGrid";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { projectLoftSections } from "../../internal/loft-solid/projectLoftSections";
import { readLoftChart } from "../../internal/loft-solid/readLoftChart";
import { readLoftComposition } from "../../internal/loft-solid/readLoftComposition";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { reflectAcrossPlane } from "../../internal/loft-solid/reflectAcrossPlane";
import { sampleLoftCharts } from "../../internal/loft-solid/sampleLoftCharts";
import { shareLoftSkin } from "../../internal/loft-solid/shareLoftSkin";
import { slopeLoftReading } from "../../internal/loft-solid/slopeLoftReading";
import { tellTurnedLoftTriangles } from "../../internal/loft-solid/tellTurnedLoftTriangles";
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

  /** Oriented section boundaries before the rounds at joins and cuts. */
  export type IProjection = ILoftProjection;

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
      const place: ILoftFrame | null = partNode.places?.[0] ?? null;
      const placed = (solid: ILoftSolid): ILoftComposition.IPart => ({
        type: "part",
        name: partNode.name,
        solid,
        frame: place,
        root: 0,
      });
      let alone: IMesh | null = null;
      const solid: ILoftSolid = prepareLoftSolid(partNode.sketch, (grid) => {
        alone = meshLoftGrid(placed(grid));
        return alone !== null;
      });
      if (alone !== null) return alone;
      return contourLoftComposition(shareLoftSkin(placed(solid), false), false);
    }
    const body: ILoftComposition = composeLoftNodes(tree, view);
    // A part that joins nothing knows its surface already, unless it crosses itself.
    const alone: IMesh | null = body.type === "part" && !symmetric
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
   * Read the same joined skin as the contourer in one traversal per point.
   * Distance is negative in the material. The world normal points out of it,
   * including into a cut, and vanishes where the contributing slopes cancel.
   * Station and share are the dominant part's chart, unwrapped across a seam.
   * With `"columns"`, share is instead the fractional authored column index
   * divided by the number of columns, wrapped into [0, 1).
   * Equal absolute contributions keep the first part in the reading.
   */
  export function prepareField(
    tree: INode, mirror?: IPlane, chart: "chords" | "columns" = "chords",
  ): (point: AutoMovieVector3Tuple) => {
    readonly distance: number;
    readonly normal: AutoMovieVector3Tuple;
    readonly part: string;
    readonly station: number;
    readonly share: number;
  } {
    const view = mirror ? faceLoftPlane(mirror) : null;
    return fieldOf(prepareReading(tree, view, mirror !== undefined), view, chart);
  }

  /**
   * Prepare a field together with its ordered sections on a projection line.
   *
   * The section intervals combine the unsplit rulings of all placements by
   * union and difference. They identify sheets, including inside walls. Use
   * the callable field to locate the rounded surface within a chosen sheet.
   * Singular sections carry an ambiguity flag and need independent isolation.
   */
  export function prepareProjection(
    tree: INode, mirror?: IPlane, chart: "chords" | "columns" = "chords",
  ): ReturnType<typeof prepareField> & {
    readonly project: (origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple) => IProjection;
  } {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const body: ILoftComposition = shareLoftSkin(composeLoftNodes(tree, view, true), mirror !== undefined);
    return Object.assign(fieldOf(readBody(body, view), view, chart), {
      project: (origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple): IProjection =>
        projectLoftSections(body, view, origin, axis),
    });
  }

  function fieldOf(
    read: ReturnType<typeof prepareReading>,
    view: ILoftFrame | null,
    chart: "chords" | "columns",
  ): ReturnType<typeof prepareField> {
    return (point) => {
      const hit = read(point);
      const owner = hit.parts.reduce((a, b) => Math.abs(b.weight) > Math.abs(a.weight) ? b : a);
      const { charts, period, phases } = owner.part.solid;
      const [station, share] = readLoftChart(charts, period, owner.reading);
      const [x, y, z] = turnLoftFrame(view, ...slopeLoftReading(hit));
      const scale: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
      const a: number = scale ? x / scale : 0;
      const b: number = scale ? y / scale : 0;
      const c: number = scale ? z / scale : 0;
      const length: number = Math.sqrt(a * a + b * b + c * c);
      return {
        distance: hit.distance,
        normal: length ? [a / length, b / length, c / length] : [0, 0, 0],
        part: owner.part.name, station,
        share: chart === "columns" ? columnShare(phases!, share) : share,
      };
    };
  }

  function columnShare(phases: readonly number[], share: number): number {
    const count = phases.length - 1;
    const distance = (share - Math.floor(share)) * phases[count]!;
    let lo = 0;
    let hi = count;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (phases[mid]! <= distance) lo = mid;
      else hi = mid;
    }
    const offset = (distance - phases[lo]!) / (phases[hi]! - phases[lo]!);
    const value = (lo + offset) / count;
    return value === 1 ? 0 : value;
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
      const part: Parameters<typeof readLoftSolid>[0] = { solid, root: 0 };
      const scratch = { nearest: createNearestScratch(), hit: new Float64Array(3) };
      return ([x, y, z]) => readLoftSolid(
        part,
        x,
        y,
        z,
        Infinity,
        undefined,
        false,
        scratch,
      )!.distance;
    }
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const read = prepareReading(tree, view, mirror !== undefined);
    return (point) => read(point).distance;
  }

  function prepareReading(tree: INode, view: ILoftFrame | null, symmetric: boolean) {
    const body = shareLoftSkin(composeLoftNodes(tree, view), symmetric);
    return readBody(body, view);
  }

  function readBody(body: ILoftComposition, view: ILoftFrame | null) {
    const scratch = { nearest: createNearestScratch(), hit: new Float64Array(3) };
    const cache: ILoftSolidReadCache = {
      count: 0, solids: [], frames: [], limits: [], readings: [],
      turns: [], nearests: [], clears: [], windSlot: new Float64Array(3),
    };
    return (point: AutoMovieVector3Tuple): ILoftComposition.IReading => {
      const [x, y, z] = enterLoftFrame(view, ...point);
      cache.count = 0;
      return readLoftComposition(body, x, y, z, Infinity, undefined, false, scratch, cache)!;
    };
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
