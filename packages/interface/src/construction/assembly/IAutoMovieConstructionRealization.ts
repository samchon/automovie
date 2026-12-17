import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieVector2Tuple } from "../../geometry/primitive/AutoMovieVector2Tuple";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieConstructionDiagnostic } from "./IAutoMovieConstructionDiagnostic";
import type { IAutoMovieConstructionNode } from "./IAutoMovieConstructionNode";
import type { IAutoMovieConstructionProfileSource } from "./IAutoMovieConstructionProfileSource";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMoviePreparedConstructionProfile } from "./IAutoMoviePreparedConstructionProfile";
import type { IAutoMovieSolidBlendChain } from "../blend/IAutoMovieSolidBlendChain";
import type { IAutoMovieSolidBody } from "../solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidJoin } from "../join/IAutoMovieSolidJoin";
import type { IAutoMovieSolidSurface } from "../solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTrim } from "../solid/IAutoMovieSolidTrim";
import type { IAutoMovieViewLoft } from "../chart/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../chart/IAutoMovieViewPart";

/** Data and callback contracts shared by the ConstructionRealization operations. */
export namespace IAutoMovieConstructionRealization {
  /**
   * Localized station-interval refinement inside a face's display grid,
   * preserving finer axial spacing over high-detail anatomical bands while the
   * rest of the face stays relaxed.
   */
  export interface IFaceGridWindow {
    /** Window start along the face's station axis, metres. */
    start: number;

    /** Window end along the face's station axis, metres (`> start`). */
    end: number;

    /**
     * Largest chord departure allowed when thinning stations in this window,
     * metres, positive.
     *
     * @exclusiveMinimum 0
     */
    stationChord: number;

    /**
     * Optional minimum spacing between consecutive kept stations, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    minStationStep?: number;

    /**
     * Optional maximum spacing between consecutive kept stations, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    maxStationStep?: number;
  }

  /**
   * Localized circumferential phase-density weighting for a periodic face's
   * display grid.
   */
  export interface IFacePhaseWindow {
    /** Window start phase, radians. */
    start: number;

    /** Window end phase (`> start`), radians. */
    end: number;

    /** Relative angular density weight (`> 1` concentrates phases; `1` is uniform). */
    weight: number;
  }

  /**
   * Per-face display-grid tessellation budget, decoupling display
   * triangulation density from the analytic loft surface's knot and relief
   * definition (after OpenCascade `BRepMesh_IncrementalMesh`).
   */
  export interface IFaceGrid {
    /**
     * Largest chord departure allowed when thinning interior draw stations,
     * metres, positive. Absent keeps all stations produced by `bisect`.
     *
     * @exclusiveMinimum 0
     */
    stationChord?: number;

    /**
     * Minimum spacing between consecutive interior draw stations, metres,
     * positive. Absent imposes no floor beyond `stationChord`.
     *
     * @exclusiveMinimum 0
     */
    minStationStep?: number;

    /**
     * Maximum spacing between consecutive draw stations, metres, positive.
     * Prevents overly elongated triangles on flat walls.
     *
     * @exclusiveMinimum 0
     */
    maxStationStep?: number;

    /**
     * Target circumferential phase count for the draw grid, an integer
     * multiple of 4, or absent to keep the chain's declared
     * phases. Always preserves `0` and `pi` alignment on periodic faces so
     * bilateral symmetry and quadrant diagonal mirroring hold.
     *
     * @minimum 12
     * @maximum 16384
     * @multipleOf 4
     */
    phases?: number;

    /**
     * Maximum distance in metres from an omitted source meridian sample to
     * its bracketing draw chord, tested at each original loft station before
     * axial thinning. Adds phases to the requested grid as needed. This
     * sampled bound does not cover the intervening analytic curve or fairing.
     *
     * @exclusiveMinimum 0
     */
    phaseChord?: number;

    /**
     * Exact meridians to retain in the face chart, in radians. A periodic
     * chart uses [0, period). An open chart includes both endpoints.
     */
    requiredPhases?: readonly number[];

    /**
     * Optional circumferential density windows applied when `phases` is set on
     * a periodic face. Symmetric windows produce bilaterally mirrored phases
     * with exact `0` and `pi` meridians.
     */
    phaseWindows?: readonly IFacePhaseWindow[];

    /**
     * Optional station windows overriding `stationChord`, `minStationStep` and
     * `maxStationStep` over localized regions of the face.
     */
    windows?: readonly IFaceGridWindow[];
  }

  /**
   * Realization controls and this invocation's optional evaluated source
   * context.
   */
  export interface IProps {
    /**
     * Receive the final raw mesh and its directed triangle reader once, after
     * closing and fairing. Omitted by default and never called without a skin.
     * The returned mesh and this argument are the same object. Keep it and
     * its source declarations immutable while retaining the reader. Release
     * the reader to release its mesh and declaration references. An observer
     * exception propagates to the caller.
     */
    onMesh?: (mesh: IMesh, triangle: ITriangleReader) => void;

    /**
     * The skin's chord tolerance: the largest distance between a triangle and
     * the surface it stands for, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    chord: number;

    /**
     * Per-face chord tolerance overrides keyed by construction node name (face
     * owner name), metres, positive. Absent entries use `chord`. Operator faces
     * (joins, port bands, split bands, continuations) are count/rows-driven and
     * ignore their entry.
     */
    chords?: ReadonlyMap<string, number>;

    /**
     * Per-face display-grid tessellation overrides keyed by construction node
     * name (face owner name). Applied only when drawing the skin, after every
     * join, port, split, continuation and trim has run on the full analytic
     * surfaces, so shared boundary cycles stay watertight and every drawn
     * vertex retains exact `[owner, station, phase]` coordinates.
     */
    grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>;

    /**
     * Draw and return the final skin unless false; operator records, boundary
     * publication, diagnostics and chord-derived work remain requested in
     * either mode.
     */
    skin?: boolean;

    /**
     * Evaluated millimetre parts selected only by explicit leaf keys. The map
     * serves this call; retained generating owners stay immutable while outputs
     * are read. Missing keys are diagnostics, never declaration sampling.
     */
    sources?: ReadonlyMap<string, IAutoMovieViewPart>;

    /**
     * Actual original piecewise families by pure profile node name. Complete
     * matching declarations and immutable source dependencies are required
     * through output-reader lifetime.
     */
    profiles?: ReadonlyMap<string, IAutoMovieConstructionProfileSource>;

    /**
     * Optional call-scoped pre-lofted view results keyed by exact
     * {@link IAutoMovieViewPart} object identity. Matching source leaves reuse
     * the immutable loft result instead of running `AutoMovieCoreViewLoft.create`
     * again; replaced or distinct part objects miss automatically.
     */
    lofts?: ReadonlyMap<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>;
  }

  /** A directed triangle corner on one live construction publication. */
  export interface IVertex {
    /** Opaque invocation identity. It cannot be restored from an archive. */
    readonly generation: symbol;

    /**
     * Original vertex ordinal before any downstream compaction or welding.
     *
     * @minimum 0
     */
    readonly raw: number;

    /**
     * Evaluating owner ordinal in the original mesh.
     *
     * @minimum 0
     */
    readonly owner: number;

    /**
     * Final published face evaluating the owner chart. An adjacent face may
     * use this same raw vertex in a different chart.
     *
     * @minimum 0
     */
    readonly face: number;

    /**
     * Exact borrowed source, view or join declaration for the registered
     * surface, or null for other generated charts. A matching name alone
     * cannot establish a source occurrence.
     */
    readonly declaration: IAutoMovieConstructionNode | null;

    /** Surface orientation after applying the face's inversion. */
    readonly orientation: 1 | -1;

    /** Original owner coordinates, station in millimetres and phase in radians on lofts. */
    readonly chart: AutoMovieVector2Tuple;

    /** Final emitted position in model metres, including any fairing. */
    readonly position: AutoMovieVector3Tuple;
  }

  /**
   * Read the three directed corners in final index order. Each answer owns
   * its chart and position tuples. Unknown triangles and ambiguous or missing
   * owners return geometry findings.
   *
   * @param ordinal Zero-based triangle index in the original mesh.
   * @returns Directed raw vertices or ordered findings with a null value.
   */
  export type ITriangleReader = (
    ordinal: number,
  ) => IAutoMovieResult<readonly [IVertex, IVertex, IVertex], IAutoMovieGeometryError, null>;

  /**
   * Realization controls that explicitly decline the final skin, selecting the
   * `IWithoutSkin` result whose `mesh` is `null`.
   */
  export interface IWithoutSkinProps extends IProps {
    /** Skip final tessellation; every other record is still produced. */
    skin: false;
  }

  /**
   * Realization controls that request the final skin, selecting the
   * `IRealization` result with its tessellated `mesh`.
   */
  export interface IWithSkinProps extends IProps {
    /** Draw the final skin; omitted means the same. */
    skin?: true;
  }

  /**
   * A retained join, named as its node and two seed faces, sharing the realized
   * operator records.
   */
  export interface IJoin {
    /** The join node's name, which also names its blend's chain and face. */
    name: string;

    /**
     * The host face the trace started on (`seed.hostFace`); the curve may cross
     * onto neighbouring faces.
     */
    hostFace: string;

    /** The part face that meets the host (`seed.partFace`). */
    partFace: string;

    /** The join's traced curve, rails and columns, millimetres. */
    join: IAutoMovieSolidJoin.IJoin;

    /** Its blend as a chain of two layers, millimetres. */
    blend: IAutoMovieSolidBlendChain.IBlend;
  }

  /**
   * Tessellated skin arrays with metre positions and owner-local chart
   * coordinates.
   */
  export interface IMesh {
    /** Flat `[x, y, z, ...]` vertex positions, metres. */
    positions: number[];

    /**
     * Flat triangle indices, three per triangle, counter-clockwise seen from
     * outside the solid.
     */
    indices: number[];

    /**
     * Flat `[owner, a, b]` per vertex: the index into `owners` of the face that
     * evaluates it and its chart point there, millimetres of station and
     * radians of phase on a lofted face.
     */
    coordinates: number[];

    /**
     * The faces' surface names by owner index: a view part's name, or a join's
     * for its blend.
     */
    owners: string[];
  }

  /**
   * A construction result, including retained operator records, body, mesh and
   * every reported premise failure.
   */
  export interface IRealization {
    /** The construction's name. */
    name: string;

    /**
     * Every view part's chain, in the tree's depth-first order, each named
     * after its part, millimetres.
     */
    chains: IAutoMovieLoftChain[];

    /**
     * Every face's surface: each chain's lofted surface, then each blend's,
     * named as their owners are, millimetres.
     */
    surfaces: IAutoMovieSolidSurface[];

    /**
     * Retained original piecewise families and actual source/neighborhood/atlas
     * readers; absent in older manually assembled results. Metadata names alone
     * certify no evaluated binding weights.
     */
    profiles?: IAutoMoviePreparedConstructionProfile.IPrepared[];

    /**
     * Every join that kept its premises, in the order the tree applies them
     * (hosts before the joins on them).
     */
    joins: IAutoMovieConstructionRealization.IJoin[];

    /** Every trim that kept its premises, in the order the tree applies them. */
    trims: IAutoMovieSolidTrim.ITrim[];

    /** The body of trimmed faces sharing their boundaries, as data. */
    body: IAutoMovieSolidBody.IPublished;

    /** The skin drawn from the body, every shared boundary vertex for vertex. */
    mesh: IAutoMovieConstructionRealization.IMesh;

    /**
     * Every premise the tree could not keep, in the order met; empty for a
     * clean construction.
     */
    diagnostics: IAutoMovieConstructionDiagnostic[];
  }

  /**
   * A realization that skipped the final skin, with the same units and records
   * as {@link IRealization}.
   */
  export interface IWithoutSkin extends Omit<
    IAutoMovieConstructionRealization.IRealization,
    "mesh"
  > {
    /** Skin not requested; this is not an empty tessellated mesh. */
    mesh: null;
  }
}
