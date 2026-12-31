import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftAddedJoin } from "../../internal/loft-net/ILoftAddedJoin";
import type { ILoftCarryTrace } from "../../internal/loft-net/ILoftCarryTrace";
import type { ILoftSkinNet } from "../../internal/loft-net/ILoftSkinNet";
import type { ILoftTreeIndex } from "../../internal/loft-net/ILoftTreeIndex";
import { carryLoftSkinNet } from "../../internal/loft-net/carryLoftSkinNet";
import { findAddedLoftJoins } from "../../internal/loft-net/findAddedLoftJoins";
import { loftChartDirections } from "../../internal/loft-net/loftChartDirections";
import { loftNetLayout } from "../../internal/loft-net/loftNetLayout";
import { loftNetSource } from "../../internal/loft-net/loftNetSource";
import { prepareLoftSkinNet } from "../../internal/loft-net/prepareLoftSkinNet";
import { prepareLoftTreeIndex } from "../../internal/loft-net/prepareLoftTreeIndex";
import type { ILoftArrangement } from "../../internal/loft-solid/ILoftArrangement";
import type { ILoftClearance } from "../../internal/loft-solid/ILoftClearance";
import type { ILoftComposition } from "../../internal/loft-solid/ILoftComposition";
import type { ILoftFrame } from "../../internal/loft-solid/ILoftFrame";
import type { ILoftMesh } from "../../internal/loft-solid/ILoftMesh";
import type { ILoftNode } from "../../internal/loft-solid/ILoftNode";
import type { ILoftPlane } from "../../internal/loft-solid/ILoftPlane";
import type { ILoftProjection } from "../../internal/loft-solid/ILoftProjection";
import type { ILoftSketchBounds } from "../../internal/loft-solid/ILoftSketchBounds";
import type { ILoftSolid } from "../../internal/loft-solid/ILoftSolid";
import type { ILoftSolidReadCache } from "../../internal/loft-solid/ILoftSolidReadCache";
import type { ILoftSolidSketch } from "../../internal/loft-solid/ILoftSolidSketch";
import { arrangeLoftNodes } from "../../internal/loft-solid/arrangeLoftNodes";
import { boundLoftFaces } from "../../internal/loft-solid/boundLoftFaces";
import { boundLoftSketch } from "../../internal/loft-solid/boundLoftSketch";
import { composeLoftNodes } from "../../internal/loft-solid/composeLoftNodes";
import { contourLoftComposition } from "../../internal/loft-solid/contourLoftComposition";
import { createLoftSolids } from "../../internal/loft-solid/createLoftSolids";
import { createNearestScratch } from "../../internal/loft-solid/createNearestScratch";
import { enterLoftFrame } from "../../internal/loft-solid/enterLoftFrame";
import { faceLoftPlane } from "../../internal/loft-solid/faceLoftPlane";
import { faceLoftReading } from "../../internal/loft-solid/faceLoftReading";
import { isSameLoftFrame } from "../../internal/loft-solid/isSameLoftFrame";
import { leaveLoftFrame } from "../../internal/loft-solid/leaveLoftFrame";
import { listLoftClearances } from "../../internal/loft-solid/listLoftClearances";
import { loftArrangedParts } from "../../internal/loft-solid/loftArrangedParts";
import { meshLoftGrid } from "../../internal/loft-solid/meshLoftGrid";
import type { prepareLoftNormals } from "../../internal/loft-solid/prepareLoftNormals";
import { prepareLoftReadCache } from "../../internal/loft-solid/prepareLoftReadCache";
import { prepareLoftSolid } from "../../internal/loft-solid/prepareLoftSolid";
import { projectLoftSections } from "../../internal/loft-solid/projectLoftSections";
import { readLoftChart } from "../../internal/loft-solid/readLoftChart";
import { readLoftComposition } from "../../internal/loft-solid/readLoftComposition";
import { readLoftSolid } from "../../internal/loft-solid/readLoftSolid";
import { reduceLoftSketch } from "../../internal/loft-solid/reduceLoftSketch";
import { reflectAcrossPlane } from "../../internal/loft-solid/reflectAcrossPlane";
import { sampleLoftCharts } from "../../internal/loft-solid/sampleLoftCharts";
import { shareLoftSkin } from "../../internal/loft-solid/shareLoftSkin";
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
    /** Distance of whole faces from the surface, where the caller states a tolerance. Contour the tree again for open ones and for missed places. */
    readonly faces?: IMesh["faces"];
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
   * @param tolerance Distance of the faces from the joined surface that the caller allows, in
   *   sketch units. With it the result tells in `faces` which faces are proved to keep it. It
   *   also tells places of the surface that were found to have no face so near, such as those of a part
   *   thinner than its `detail`. That search reads single places and proves no full cover. The
   *   mesh stays the same, and `detail` decides how fine it is. The joined surface is the
   *   one that {@link prepareDistance} reads. Without a tolerance nothing is proved or measured.
   * @throws RangeError for a tolerance that is not positive or has no end.
   */
  export function mesh(tree: INode, mirror?: IPlane, tolerance?: number): IMesh {
    checkTolerance(tolerance);
    // The mesh is cut with the mirror at x = 0, and all places are seen from there.
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    return leaveView(view, cutTree(tree, view, mirror !== undefined, false, tolerance).cut);
  }

  function checkTolerance(tolerance: number | undefined): void {
    if (tolerance !== undefined && (tolerance <= 0 || tolerance === Infinity))
      throw new RangeError("The tolerance of the faces must be positive and finite.");
  }

  /**
   * Compose a tree and mesh it, seen from the frame of the plane.
   *
   * A part that joins nothing knows its surface already. It is meshed from its
   * own samples, and is indexed for distance queries only where it crosses
   * itself and has to be contoured, or where the distance of its faces is asked for.
   *
   * @param faces Keep the triangles of such a part, on which a net places its vertices.
   * @param tolerance As for {@link mesh}.
   */
  function cutTree(
    tree: INode, view: ILoftFrame | null, symmetric: boolean, faces: boolean, tolerance: number | undefined,
  ): { readonly body: ILoftComposition; readonly cut: IMesh } {
    const told = (body: ILoftComposition, cut: IMesh): ReturnType<typeof cutTree> => ({
      body, cut: tolerance === undefined ? cut : { ...cut, faces: boundLoftFaces(body, cut, symmetric, tolerance) },
    });
    let alone: IMesh | null = null;
    const part: ILoftComposition.IPart | null = loftAlone(tree, symmetric, (grid) => {
      alone = meshLoftGrid(grid);
      return alone !== null && tolerance === undefined && (faces ? "faces" : true);
    });
    if (part !== null && alone !== null) return told(part, alone);
    const body: ILoftComposition = shareLoftSkin(part ?? composeLoftNodes(tree, view), symmetric);
    return told(body, contourLoftComposition(body, symmetric));
  }

  /**
   * Loft a tree of one part that stands once, or give null for any other tree.
   *
   * @param suffices Tells from the sampled part how much of it is needed, as in `prepareLoftSolid`.
   */
  function loftAlone(
    tree: INode, symmetric: boolean, suffices: (part: ILoftComposition.IPart) => boolean | "faces",
  ): ILoftComposition.IPart | null {
    if (tree.type !== "part" || symmetric || (tree.places?.length ?? 0) > 1) return null;
    const { name, sketch, places } = tree;
    const placed = (solid: ILoftSolid): ILoftComposition.IPart => ({
      type: "part", name, solid, frame: places?.[0] ?? null, root: 0,
    });
    return placed(prepareLoftSolid(sketch, (grid) => suffices(placed(grid))));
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
   * @param tolerance As for {@link mesh}. It asks about the faces of this tree. {@link carry} asks again.
   * @throws RangeError for a tolerance that is not positive or has no end.
   */
  export function prepareNet(
    tree: INode,
    mirror?: IPlane,
    tolerance?: number,
  ): { readonly mesh: IMesh; readonly net: INet } {
    checkTolerance(tolerance);
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const symmetric: boolean = mirror !== undefined;
    const { body, cut } = cutTree(tree, view, symmetric, true, tolerance);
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
   * @param tolerance As for {@link mesh}. Another size can bend the surface inside a face, and `residual`
   *   tells of the vertices alone. With a tolerance `faces` names the faces that may lie farther off.
   * @throws RangeError for a tolerance that is not positive or has no end, and for a trace of another length.
   */
  export function carry(
    net: INet,
    tree: INode,
    mirror?: IPlane,
    trace?: ICarryTrace,
    tolerance?: number,
  ): ICarry {
    checkTolerance(tolerance);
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
    if (trace?.cut && trace.cut.length !== 3 * net.owners.length)
      throw new RangeError("Expected one original position per net vertex.");
    // Vertices walk from their saved places, so a part that joins nothing is searched only for the distance of its faces.
    const alone: ILoftComposition | null = loftAlone(tree, net.symmetric, () => tolerance === undefined && "faces");
    const composed: ILoftComposition = alone ?? composeLoftNodes(tree, view);
    loftChartDirections(composed).forEach((reversed, i) => {
      if (reversed !== net.directions[i])
        incompatible.push(`The winding of part ${i} changed.`);
    });
    if (incompatible.length) return { incompatible };
    // Both projection and join checks must sample the target surface that
    // mesh() would draw, including its shared holds and folds.
    const body: ILoftComposition = alone ?? shareLoftSkin(composed, net.symmetric);
    const index: ILoftTreeIndex = prepareLoftTreeIndex(body);
    const { positions, normals, charts, residual, pressed, lost } = carryLoftSkinNet(
      net,
      body,
      trace,
      index,
    );
    const joins = findAddedLoftJoins(
      net,
      body,
      positions,
      loftNetSource(tree, view),
      trace?.cut,
      view,
      index,
    );
    const faces: IMesh["faces"] = tolerance === undefined
      ? undefined
      : boundLoftFaces(body, { indices: net.indices, positions, normals }, net.symmetric, tolerance);
    turnBack(view, positions, normals);
    const first: number | undefined = pressed[0];
    return {
      incompatible: null,
      positions,
      normals,
      charts,
      residual,
      ...(faces && { faces: turnFacesBack(view, faces) }),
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
   *
   * The distance to each part misses that to its cubic loft by one `detail` at most, but for
   * rounding. The loft at the chart lies within half a detail of the place on the triangles that
   * was read. The normal of each part is that of its cubic loft at this chart, and a join
   * weighs the normals of its parts. At a tip, and where sketches meet in a point or fold flat, the loft
   * has no steady normal. A mean of those beside it stands in there.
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
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const normals: ILoftNormals = new Map();
    const parts: ILoftComposition = loftArrangedParts(arrangeLoftNodes(tree, view), createLoftSolids(false, normals));
    return fieldOf(readBody(shareLoftSkin(parts, mirror !== undefined), view), view, chart, normals);
  }

  /**
   * Prepare a field together with its ordered sections on a projection line.
   *
   * The section intervals combine the unsplit rulings of all placements by
   * union and difference. They identify sheets, including inside walls. Use
   * the callable field to locate the rounded surface within a chosen sheet.
   * Singular sections carry an ambiguity flag and need independent isolation.
   *
   * `clear` answers for the closed ball within `reach` of a point where one
   * placement of the part `owner` stands alone: no join, cut or filled gap
   * changes its reading anywhere in the ball. The answer reads as this field
   * does there, and lists the walls of that placement only. Undefined tells
   * nothing about the surface. Read the whole field and the whole line then.
   *
   * Parts are lofted when a call first needs them. A clear ball needs its owner
   * alone. The first whole reading or line lofts the tree once. Lines read the
   * unsplit cells. Only a whole field reading needs the shares of the joined skin.
   */
  export function prepareProjection(
    tree: INode, mirror?: IPlane, chart: "chords" | "columns" = "chords",
  ): ReturnType<typeof prepareField> & {
    readonly project: (origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple) => IProjection;
    /** @throws RangeError for a negative reach. */
    readonly clear: (origin: AutoMovieVector3Tuple, reach: number, owner: string) =>
      | (ReturnType<typeof prepareField> & {
        readonly project: (origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple) => IProjection;
      })
      | undefined;
  } {
    const view: ILoftFrame | null = mirror ? faceLoftPlane(mirror) : null;
    const arranged: ILoftArrangement = arrangeLoftNodes(tree, view);
    const normals: ILoftNormals = new Map();
    const solidOf: ReturnType<typeof createLoftSolids> = createLoftSolids(true, normals);
    const sectioned = (source: ILoftArrangement, joined: boolean) => {
      let body: ILoftComposition | undefined;
      let read: ReturnType<typeof prepareReading> | undefined;
      const composed = (): ILoftComposition => {
        body ??= loftArrangedParts(source, solidOf);
        return body;
      };
      const field = (): ReturnType<typeof prepareReading> => readBody(
        joined ? shareLoftSkin(composed(), mirror !== undefined, "reading") : composed(), view,
      );
      return Object.assign(fieldOf((point) => (read ??= field())(point), view, chart, normals), {
        project: (origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple): IProjection =>
          projectLoftSections(composed(), view, origin, axis),
      });
    };
    const bounds: Map<ISketch, ILoftSketchBounds> = new Map();
    const boundsOf = (sketch: ISketch): ILoftSketchBounds => {
      const known: ILoftSketchBounds | undefined = bounds.get(sketch);
      if (known) return known;
      const bound: ILoftSketchBounds = boundLoftSketch(sketch);
      bounds.set(sketch, bound);
      return bound;
    };
    const stands: Map<string, readonly {
      readonly clearance: ILoftClearance; readonly alone: ReturnType<typeof sectioned>;
    }[]> = new Map();
    const standsOf = (owner: string) => {
      const known = stands.get(owner);
      if (known) return known;
      const listed = listLoftClearances(arranged, owner, boundsOf).map((clearance) => ({
        clearance, alone: sectioned(clearance.part, false),
      }));
      stands.set(owner, listed);
      return listed;
    };
    return Object.assign(
      sectioned(arranged, true),
      {
        clear: (origin: AutoMovieVector3Tuple, reach: number, owner: string) => {
          if (reach < 0) throw new RangeError("The reach of a clear ball cannot be negative.");
          const [x, y, z] = enterLoftFrame(view, ...origin);
          for (const { clearance: { part, allow }, alone } of standsOf(owner)) {
            const most: number = allow(x, y, z, reach);
            // The bounds from the sketches come first, so a refusal lofts nothing.
            if (most < reach) continue;
            // The distance to the triangles changes by the reach at most. The curved surface
            // stands off them by the rise at most, at the middle and anywhere else in the ball.
            const farthest: number = Math.abs(alone(origin).distance) + reach + 2 * solidOf(part.sketch).rise;
            if (farthest <= most) return alone;
          }
          return undefined;
        },
      },
    );
  }

  /** Readers of the exact normals of the lofted parts, by their solids. */
  type ILoftNormals = Map<ILoftSolid, ReturnType<typeof prepareLoftNormals>>;

  function fieldOf(
    read: ReturnType<typeof prepareReading>,
    view: ILoftFrame | null,
    chart: "chords" | "columns",
    normals: ILoftNormals,
  ): ReturnType<typeof prepareField> {
    return (point) => {
      const hit = read(point);
      const owner = hit.parts.reduce((a, b) => Math.abs(b.weight) > Math.abs(a.weight) ? b : a);
      const { charts, period, phases } = owner.part.solid;
      const [station, share] = readLoftChart(charts, period, owner.reading);
      const [x, y, z] = turnLoftFrame(view, ...faceLoftReading(hit, normals));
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
   *
   * The distance to one sketch misses that to its cubic loft by one `detail` at most, but
   * for rounding. In a tree this holds for every part, and the joins are defined on
   * these distances.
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
    const cache: ILoftSolidReadCache = prepareLoftReadCache(body);
    return (point: AutoMovieVector3Tuple): ILoftComposition.IReading => {
      const [x, y, z] = enterLoftFrame(view, ...point);
      return readLoftComposition(body, x, y, z, Infinity, undefined, false, scratch, cache)!;
    };
  }

  /**
   * Drop sketches of a part, and then points round all of them, while the curves
   * through the others hold what was dropped.
   *
   * Each step drops the sketch or the point that deviates least, so another
   * choice can keep fewer. The curves along the part and those round the sketches that
   * stay each have the tolerance. The loft through the result is then measured. It
   * passes every point of the sketch, also a dropped point of a dropped sketch, within twice the
   * tolerance and twice its slack. If it does not, less is dropped, and at last nothing.
   *
   * @param tolerance Largest deviation of either set of curves in sketch units.
   *   Infinity sets no limit.
   * @param options `mirror` keeps the reflection of the sketches or of the
   *   points of every sketch. `pinned` points stay, as corners and turns do. `prominence`
   *   keeps the landmarks too: the sketches where the part is widest or
   *   narrowest and the points farthest from its middle or nearest to it, where
   *   the radius rises and falls by that much. `slack` adds a deviation of its own
   *   to every point of every sketch, for skin that nothing shows.
   * @returns Indices of the sketches and points that stay, in order, and their
   *   places, moved to where the curves fit best.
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

  /** Tell the places of a face report where they stand outside of a frame. */
  function turnFacesBack(
    view: ILoftFrame | null, { within, open, farthest, missed }: NonNullable<IMesh["faces"]>,
  ): NonNullable<IMesh["faces"]> {
    return {
      within,
      open: { count: open.count, at: open.at && leaveLoftFrame(view, ...open.at) },
      farthest: { distance: farthest.distance, at: farthest.at && leaveLoftFrame(view, ...farthest.at) },
      missed: { count: missed.count, at: missed.at && leaveLoftFrame(view, ...missed.at) },
    };
  }

  function leaveView(view: ILoftFrame | null, mesh: IMesh): IMesh {
    if (!view) return mesh;
    turnBack(view, mesh.positions, mesh.normals);
    const { count, at } = mesh.crumbs;
    return {
      ...mesh,
      ...(mesh.faces && { faces: turnFacesBack(view, mesh.faces) }),
      crumbs: { count, at: at && leaveLoftFrame(view, ...at) },
      turned: tellTurnedLoftTriangles(
        mesh.indices,
        mesh.positions,
        mesh.normals,
      ),
    };
  }
}
