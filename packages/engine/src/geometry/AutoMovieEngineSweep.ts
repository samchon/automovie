import {
  IAutoMovieMesh,
  type IAutoMovieBoneBuffer,
  type IAutoMovieCompileSweepFeature,
  type IAutoMovieCompileSweepFeatureOutput,
  type IAutoMovieCompileSweepGuideOutput,
  type IAutoMovieFitSubdivisionLimit,
  type IAutoMovieHoldSurfaceGirths,
  type IAutoMovieInterpolateMonotone,
  type IAutoMovieInterpolateSpline,
  type IAutoMovieLocateSurfaceCoordinate,
  type IAutoMovieLocateSurfaceVertices,
  type IAutoMovieLocateSweepPoint,
  type IAutoMovieMapSurfaceTier,
  type IAutoMovieMeshSweep,
  type IAutoMovieOrientSweep,
  type IAutoMovieParameterizeSweepSection,
  type IAutoMoviePlanSurfaceRigPatches,
  type IAutoMoviePlanSurfaceRigPatchesOutput,
  type IAutoMoviePoseSurfaceNetwork,
  type IAutoMoviePoseSweep,
  type IAutoMoviePrepareSurfaceConstruction,
  type IAutoMoviePreserveSweepVolume,
  type IAutoMovieResolvedBone,
  type IAutoMovieRigSurfaceBridge,
  type IAutoMovieRigSurfaceCurve,
  type IAutoMovieRigSurfaceNetwork,
  type IAutoMovieRigSweep,
  type IAutoMovieSampleParameterSweep,
  type IAutoMovieSampleSurfaceNetwork,
  type IAutoMovieSampleSweepSection,
  type IAutoMovieSolveSubdivisionLimit,
  type IAutoMovieSubdivisionParameter,
  type IAutoMovieSubdivisionStencil,
  type IAutoMovieSurfaceCage,
  type IAutoMovieSurfaceConstruction,
  type IAutoMovieSurfaceCoordinate,
  type IAutoMovieSurfaceCurveRig,
  type IAutoMovieSurfaceLayout,
  type IAutoMovieSurfaceLocation,
  type IAutoMovieSurfaceNetwork,
  type IAutoMovieSurfaceRegistry,
  type IAutoMovieSurfaceRig,
  type IAutoMovieSweep,
  type IAutoMovieSweepOrientation,
  type IAutoMovieSweepPath,
  type IAutoMovieSweepRig,
  type IAutoMovieSweepSection,
  type IAutoMovieSweepSectionRadial,
  type IAutoMovieSweepSpine,
  type IAutoMovieSweepSurface,
  type IAutoMovieSweepTransport,
} from "@automovie/interface";

import { bufferBones as bufferBonesImplementation } from "../internal/mesh-sweep/bufferBones";
import { checkSweepFeature as checkSweepFeatureImplementation } from "../internal/mesh-sweep/checkSweepFeature";
import { compileSweep as compileSweepImplementation } from "../internal/mesh-sweep/compileSweep";
import { compileSweepFeature as compileSweepFeatureImplementation } from "../internal/mesh-sweep/compileSweepFeature";
import { compileSweepGuide as compileSweepGuideImplementation } from "../internal/mesh-sweep/compileSweepGuide";
import { compileSweepProfile as compileSweepProfileImplementation } from "../internal/mesh-sweep/compileSweepProfile";
import { frameSweepSpine as frameSweepSpineImplementation } from "../internal/mesh-sweep/frameSweepSpine";
import { interpolateMonotone as interpolateMonotoneImplementation } from "../internal/mesh-sweep/interpolateMonotone";
import { interpolateSpline as interpolateSplineImplementation } from "../internal/mesh-sweep/interpolateSpline";
import { loadSweepSpine as loadSweepSpineImplementation } from "../internal/mesh-sweep/loadSweepSpine";
import { locateSweepPoint as locateSweepPointImplementation } from "../internal/mesh-sweep/locateSweepPoint";
import { meshSweep as meshSweepImplementation } from "../internal/mesh-sweep/meshSweep";
import { orientSweep as orientSweepImplementation } from "../internal/mesh-sweep/orientSweep";
import { parameterizeSweepSection as parameterizeSweepSectionImplementation } from "../internal/mesh-sweep/parameterizeSweepSection";
import { pathSweepTransport as pathSweepTransportImplementation } from "../internal/mesh-sweep/pathSweepTransport";
import { poseSweep as poseSweepImplementation } from "../internal/mesh-sweep/poseSweep";
import { rigSweep as rigSweepImplementation } from "../internal/mesh-sweep/rigSweep";
import { sampleParameterSweep as sampleParameterSweepImplementation } from "../internal/mesh-sweep/sampleParameterSweep";
import { sampleSweepSection as sampleSweepSectionImplementation } from "../internal/mesh-sweep/sampleSweepSection";
import { transportSweepSpine as transportSweepSpineImplementation } from "../internal/mesh-sweep/transportSweepSpine";
import { fitSubdivisionLimit as fitSubdivisionLimitImplementation } from "../internal/subdivision-limit/fitSubdivisionLimit";
import { solveSubdivisionLimit as solveSubdivisionLimitImplementation } from "../internal/subdivision-limit/solveSubdivisionLimit";
import { stencilSubdivisionLimit as stencilSubdivisionLimitImplementation } from "../internal/subdivision-limit/stencilSubdivisionLimit";
import { holdSurfaceGirths as holdSurfaceGirthsImplementation } from "../internal/surface-rig/holdSurfaceGirths";
import { layoutSurfacePatches as layoutSurfacePatchesImplementation } from "../internal/surface-rig/layoutSurfacePatches";
import { layoutSurfaceTransition as layoutSurfaceTransitionImplementation } from "../internal/surface-rig/layoutSurfaceTransition";
import { locateSurfaceCoordinate as locateSurfaceCoordinateImplementation } from "../internal/surface-rig/locateSurfaceCoordinate";
import { locateSurfaceVertices as locateSurfaceVerticesImplementation } from "../internal/surface-rig/locateSurfaceVertices";
import { mapSurfaceTier as mapSurfaceTierImplementation } from "../internal/surface-rig/mapSurfaceTier";
import { planSurfaceRigPatches as planSurfaceRigPatchesImplementation } from "../internal/surface-rig/planSurfaceRigPatches";
import { poseSurfaceNetwork as poseSurfaceNetworkImplementation } from "../internal/surface-rig/poseSurfaceNetwork";
import { prepareSurfaceConstruction as prepareSurfaceConstructionImplementation } from "../internal/surface-rig/prepareSurfaceConstruction";
import { reachSurfaceCell as reachSurfaceCellImplementation } from "../internal/surface-rig/reachSurfaceCell";
import { registerSurfaceVertices as registerSurfaceVerticesImplementation } from "../internal/surface-rig/registerSurfaceVertices";
import { rigSurfaceBridge as rigSurfaceBridgeImplementation } from "../internal/surface-rig/rigSurfaceBridge";
import { rigSurfaceCoons as rigSurfaceCoonsImplementation } from "../internal/surface-rig/rigSurfaceCoons";
import { rigSurfaceCurve as rigSurfaceCurveImplementation } from "../internal/surface-rig/rigSurfaceCurve";
import { rigSurfaceNetwork as rigSurfaceNetworkImplementation } from "../internal/surface-rig/rigSurfaceNetwork";
import { sampleSurfaceNetwork as sampleSurfaceNetworkImplementation } from "../internal/surface-rig/sampleSurfaceNetwork";
import { integrateSweepVolume as integrateSweepVolumeImplementation } from "../internal/sweep-volume/integrateSweepVolume";
import { measureSweepVolume as measureSweepVolumeImplementation } from "../internal/sweep-volume/measureSweepVolume";
import { momentSweepSections as momentSweepSectionsImplementation } from "../internal/sweep-volume/momentSweepSections";
import { preserveSweepVolume as preserveSweepVolumeImplementation } from "../internal/sweep-volume/preserveSweepVolume";
import { settleSweepVolume as settleSweepVolumeImplementation } from "../internal/sweep-volume/settleSweepVolume";

/** Public operations for Auto Movie Engine Sweep. */
export namespace AutoMovieEngineSweep {
  /**
   * Admit a finite sweep displacement feature.
   *
   * Require positive width, at least two points, in-domain points and one
   * value mode. Refusal names the indexed feature.
   */
  export function checkSweepFeature(
    f: IAutoMovieSweep.IFeature,
    index: number,
  ): void {
    return checkSweepFeatureImplementation(f, index);
  }

  /**
   * Compile a guide's wrapped angle and positive radius profile.
   *
   * An invalid profile or radius query throws.
   */
  export function compileSweepGuide(
    guide: IAutoMovieSweep.IGuide,
    index: number,
  ): IAutoMovieCompileSweepGuideOutput {
    return compileSweepGuideImplementation(guide, index);
  }

  /**
   * Compile a positive radius or scale over the full spine.
   *
   * Require increasing knots spanning `0` to `1` . Refuse invalid data and
   * nonpositive or nonfinite spline queries.
   */
  export function compileSweepProfile(
    entries: readonly IAutoMovieSweep.IKnot[],
    what: string,
  ): (u: number) => number {
    return compileSweepProfileImplementation(entries, what);
  }

  /**
   * Lay out the sweep rig's sweep, transition, Coons and bridge blocks.
   *
   * Preserve vertex registration order and cell reaches. Bind bridge probes
   * after cell resolution and before sealing. Invalid or overlapping patches,
   * duplicate names and incompatible sides or loops throw.
   */
  export function planSurfaceRigPatches(
    props: IAutoMoviePlanSurfaceRigPatches.IProps,
  ): IAutoMoviePlanSurfaceRigPatchesOutput {
    return planSurfaceRigPatchesImplementation(props);
  }

  /**
   * Register observation writers and read them after the final rest solve.
   *
   * Observations preserve cage topology and sampling cells. Curves use the
   * patch-boundary rig, and features use the compiled domain path. The reader
   * yields owned polylines once. Invalid segment counts and refused sweeps or
   * curves throw.
   */
  export function prepareSurfaceConstruction(
    props: IAutoMoviePrepareSurfaceConstruction.IProps,
  ): () => IAutoMovieSurfaceConstruction[] {
    return prepareSurfaceConstructionImplementation(props);
  }

  /**
   * Bind an in-place scale writer to a sealed sweep rig.
   *
   * Update shared orientation before writing scales. Settle to the authored
   * rest volume using prepared section moments. Apply the network's girth
   * corrections afterward.
   */
  export function preserveSweepVolume(
    props: IAutoMoviePreserveSweepVolume.IProps,
  ): () => void {
    return preserveSweepVolumeImplementation(props);
  }

  /**
   * Read a sample's neighbouring cell reaches on one axis.
   *
   * An absent reach is infinite. Negative steps reverse below and above.
   */
  export function reachSurfaceCell(
    step: number,
    first: boolean,
    last: boolean,
  ): [number, number] {
    return reachSurfaceCellImplementation(step, first, last);
  }

  /**
   * Bind a fixed-cell writer for parameter-corresponding sweep sections.
   *
   * Average signed coordinates before world placement, applying the scale
   * inside the axial average. Coordinates are in model metres. Rejection of
   * invalid or unrepresentable reaches, weights or coordinates leaves the
   * output untouched.
   */
  export function sampleParameterSweep(
    props: IAutoMovieSampleParameterSweep.IProps,
  ): (out: Float64Array, offset: number) => void {
    return sampleParameterSweepImplementation(props);
  }

  /**
   * Sample a surface network's rest control cage at one tier.
   *
   * Limit fitting defaults to enabled. Apply {@link rigSurfaceNetwork} 's
   * topology and refusals. For repeated posing, prepare the rig once.
   */
  export function sampleSurfaceNetwork(
    props: IAutoMovieSampleSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceCage {
    return sampleSurfaceNetworkImplementation(props);
  }

  /**
   * Sample positive radii in metres at evenly spaced polar angles.
   *
   * Start at section +X and advance counterclockwise. Require at least three
   * samples, and a section that winds counterclockwise around its origin. The
   * finite star-shape check can miss changes between probes.
   */
  export function sampleSweepSection(
    props: IAutoMovieSampleSweepSection.IProps,
  ): number[] {
    return sampleSweepSectionImplementation(props);
  }

  /**
   * Prepare rest-to-pose motion buffers.
   *
   * Before the first update and after reset, copy points and directions
   * without changing their bits.
   */
  export function bufferBones(
    rest: readonly IAutoMovieResolvedBone[],
  ): IAutoMovieBoneBuffer {
    return bufferBonesImplementation(rest);
  }

  /**
   * Compile an evaluable sweep in metres.
   *
   * Direction correspondence is the default. Guides use Gordon's 1969
   * interpolation and override stations where they disagree. Features apply
   * before the scale profile. Parameter correspondence preserves loops and
   * rejects guides and features.
   *
   * The spine supplies the section frame, with station rotations interpolated
   * and held beyond their knots. The surface retains the authored sweep.
   * Rejected features, profiles, station data and nonpositive or nonfinite
   * queries throw.
   */
  export function compileSweep(sweep: IAutoMovieSweep): IAutoMovieSweepSurface {
    return compileSweepImplementation(sweep);
  }

  /**
   * Compile a sweep feature's smooth path and radial displacement.
   *
   * Use the centripetal Catmull-Rom curve of Yuksel, Schaefer and Keyser
   * (2011). The domain distance uses spine length and pre-feature radius in
   * metres. The local search can miss the nearest point. The band vanishes
   * with continuous curvature at its width.
   */
  export function compileSweepFeature(
    feature: IAutoMovieSweep.IFeature,
    scale: IAutoMovieCompileSweepFeature.IScale,
  ): IAutoMovieCompileSweepFeatureOutput {
    return compileSweepFeatureImplementation(feature, scale);
  }

  /**
   * Fit quad controls to Catmull-Clark limit targets.
   *
   * Use consistent manifold quads and one packed target per vertex. Pinned
   * controls keep their targets. Return the largest unpinned residual after
   * the extent-scaled tolerance or iteration limit. Invalid indices, isolated
   * vertices and invalid boundary valences throw.
   *
   * The limit stencil follows Halstead, Kass and DeRose (1993).
   */
  export function fitSubdivisionLimit(
    props: IAutoMovieFitSubdivisionLimit.IProps,
  ): IAutoMovieFitSubdivisionLimit.IResult {
    return fitSubdivisionLimitImplementation(props);
  }

  /**
   * Compile a spine curve, tangent and rotation-minimizing frames.
   *
   * Use centripetal Catmull-Rom interpolation from Yuksel, Schaefer and Keyser
   * (2011) and the double-reflection transport of Wang, Juttler, Zheng and Liu
   * (2008). Authored end tangents set direction. Degenerate paths, vanishing
   * tangents or an incompatible start normal throw.
   */
  export function frameSweepSpine(
    spine: IAutoMovieSweepSpine,
  ): IAutoMovieSweepPath {
    return frameSweepSpineImplementation(spine);
  }

  /**
   * Solve radial factors for declared Catmull-Clark limit perimeters.
   *
   * Require each girth ring to run once around one sweep at a unique station,
   * with regular incident rows and a positive finite perimeter. Use Broyden's
   * joint solve with a `1e-9` tolerance and at most 24 fits. Invalid geometry,
   * unrepresentable updates and nonconvergence throw.
   */
  export function holdSurfaceGirths(
    props: IAutoMovieHoldSurfaceGirths.IProps,
  ): void {
    return holdSurfaceGirthsImplementation(props);
  }

  /**
   * Integrate cubic metres from section moments, scales and frames.
   *
   * Use three moments and one midpoint scale per step, and twelve frame
   * components per half step including both endpoints. Self-intersections
   * count overlapping volume more than once.
   */
  export function integrateSweepVolume(
    moments: Float64Array,
    scales: Float64Array,
    frames: Float64Array,
  ): number {
    return integrateSweepVolumeImplementation(moments, scales, frames);
  }

  /**
   * Build a shape-preserving cubic interpolant using Fritsch and Carlson
   * (1980).
   *
   * Open knots extend flat and periodic knots wrap across the seam. A single
   * knot gives a constant. Empty, nonfinite or unordered knots, mismatched
   * values and an invalid period throw.
   */
  export function interpolateMonotone(
    props: IAutoMovieInterpolateMonotone.IProps,
  ): (x: number) => number {
    return interpolateMonotoneImplementation(props);
  }

  /**
   * Build a C2 spline under tension with a sampled overshoot policy.
   *
   * The scan does not bound extrema, and positive knots can yield negative
   * values. Open knots extend flat and periodic knots wrap. Empty, nonfinite
   * or unordered knots, mismatched values and an invalid period throw.
   */
  export function interpolateSpline(
    props: IAutoMovieInterpolateSpline.IProps,
  ): (x: number) => number {
    return interpolateSplineImplementation(props);
  }

  /**
   * Write regular or explicit quad cage patches.
   *
   * Preserve order, weld wrapped geometry and keep separate seam UV slots.
   * Validate the entire patch and directed UV endpoints before appending
   * buffers.
   */
  export function layoutSurfacePatches(
    network: IAutoMovieSurfaceNetwork,
  ): IAutoMovieSurfaceLayout {
    return layoutSurfacePatchesImplementation(network);
  }

  /**
   * Lay out a quad band between two sweep resolutions.
   *
   * Use positive integer dimensions and at most a two-to-one column ratio.
   * Unequal counts must differ by an even number. Quads use counterclockwise
   * patch coordinates from the `t = 0` ring to `t = 1` .
   */
  export function layoutSurfaceTransition(
    start: number,
    end: number,
    rows: number,
  ): Array<
    [
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
    ]
  > {
    return layoutSurfaceTransitionImplementation(start, end, rows);
  }

  /**
   * Prepare a spine transport from the authored path.
   *
   * The frame table is optional. Degenerate tangents and rejected transport
   * inputs throw.
   */
  export function loadSweepSpine(
    spine: IAutoMovieSweepSpine,
    frames: boolean,
  ): IAutoMovieSweepTransport {
    return loadSweepSpineImplementation(spine, frames);
  }

  /**
   * Resolve a normalized patch coordinate to its cage face.
   *
   * Regular grids select a row-major slot. A transition uses the first
   * admissible bilinear inverse in patch order. Singular or folded faces do
   * not supply an address.
   */
  export function locateSurfaceCoordinate(
    props: IAutoMovieLocateSurfaceCoordinate.IProps,
  ): IAutoMovieSubdivisionParameter {
    return locateSurfaceCoordinateImplementation(props);
  }

  /**
   * Resolve incident-face addresses to stable network coordinates.
   *
   * The network and cage must list the same patches in order. Require finite
   * corners from one patch per quad. Keep vertex order, with an empty result
   * for empty input.
   */
  export function locateSurfaceVertices(
    props: IAutoMovieLocateSurfaceVertices.IProps,
  ): IAutoMovieSurfaceLocation[] {
    return locateSurfaceVerticesImplementation(props);
  }

  /**
   * Locate a point relative to a direction-correspondence sweep.
   *
   * Return the spine parameter, polar turn and signed radial offset in metres.
   * The sampled plane search can miss roots and then uses the nearer end
   * plane. Parameter correspondence throws.
   */
  export function locateSweepPoint(
    props: IAutoMovieLocateSweepPoint.IProps,
  ): IAutoMovieLocateSweepPoint.IResult {
    return locateSweepPointImplementation(props);
  }

  /**
   * Transfer a quad-local address between tiers of one network.
   *
   * Use the shared patch list and bilinear patch coordinates. Reject
   * out-of-range faces, coordinates outside `[0, 1]` , or incompatible tiers.
   */
  export function mapSurfaceTier(
    props: IAutoMovieMapSurfaceTier.IProps,
  ): IAutoMovieMapSurfaceTier.IResult {
    return mapSurfaceTierImplementation(props);
  }

  /**
   * Measure sweep volume in cubic metres between end sections.
   *
   * Extend Hyun et al. (2005), Section 3.1, with section first moments for
   * off-centre profiles. Self-intersections count overlapping volume more than
   * once.
   */
  export function measureSweepVolume(surface: IAutoMovieSweepSurface): number {
    return measureSweepVolumeImplementation(surface);
  }

  /**
   * Triangulate a sweep with normals and metric UVs.
   *
   * Rows default to spine-point chord shares. Parameter-corresponding polygons
   * retain their corners, and other loops default to 32 samples. Caps and flat
   * shading are enabled by default.
   *
   * Rejected sweeps, invalid samples or regions, and inconsistent ring winding
   * throw. The author controls self-intersection.
   */
  export function meshSweep(props: IAutoMovieMeshSweep.IProps): IAutoMovieMesh {
    return meshSweepImplementation(props);
  }

  /**
   * Prepare unscaled section areas and first moments.
   *
   * Read the midpoints of 400 axial steps. Each row gives area in square
   * metres and moments in cubic metres.
   */
  export function momentSweepSections(
    surface: IAutoMovieSweepSurface,
  ): Float64Array {
    return momentSweepSectionsImplementation(surface);
  }

  /**
   * Prepare in-place station rotations for the sweep's section planes.
   *
   * Use the transported frame or the fixed start basis. Added turns
   * interpolate as in Hyun et al. (2005) and hold beyond the end stations.
   */
  export function orientSweep(
    props: IAutoMovieOrientSweep.IProps,
  ): IAutoMovieSweepOrientation {
    return orientSweepImplementation(props);
  }

  /**
   * Parameterize a retained section curve on the wrapped interval `[0, 1)` .
   *
   * Each segment occupies an equal parameter span. Use the uniform cubic basis
   * of Piegl and Tiller (1997) for B-splines. Reject radial sections, invalid
   * half-axes or exponents, and invalid point counts.
   */
  export function parameterizeSweepSection(
    section: Exclude<IAutoMovieSweepSection, IAutoMovieSweepSectionRadial>,
  ): IAutoMovieParameterizeSweepSection.IResult {
    return parameterizeSweepSectionImplementation(section);
  }

  /**
   * Expose an updated, framed transport as a path reader.
   *
   * Queries see later updates to the retained transport. Length is captured at
   * wrapping.
   */
  export function pathSweepTransport(
    transport: IAutoMovieSweepTransport,
  ): IAutoMovieSweepPath {
    return pathSweepTransportImplementation(transport);
  }

  /**
   * Pose bound sweeps and move free geometry with its assigned bones.
   *
   * Keep topology, names and tier counts. Unbound geometry stays at rest.
   * Volume preservation defaults to false. Unknown bindings or rejected sweeps
   * throw.
   */
  export function poseSurfaceNetwork(
    props: IAutoMoviePoseSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceNetwork {
    return poseSurfaceNetworkImplementation(props);
  }

  /**
   * Pose a sweep's spine and section frames with their assigned bones.
   *
   * Use the sweep deformation of Hyun et al. (2005). A two-bone joint takes
   * the midpoint rotation. Optional volume preservation adjusts joint scales
   * after features. Source sections are shared.
   *
   * Missing bones, mismatched bindings and rejected rest sweeps throw.
   */
  export function poseSweep(
    props: IAutoMoviePoseSweep.IProps,
  ): IAutoMovieSweep {
    return poseSweepImplementation(props);
  }

  /**
   * Register one writer slot per surface identity.
   *
   * Keep the finest reach on each sampled side and bind dependent writers at
   * finalization. Preserve registration order. Registration or binding after
   * finalization and repeat finalization throw.
   */
  export function registerSurfaceVertices(
    sweepRig: (name: string) => IAutoMovieSweepRig,
  ): IAutoMovieSurfaceRegistry {
    return registerSurfaceVerticesImplementation(sweepRig);
  }

  /**
   * Bind an in-place cubic-Hermite bridge interior writer.
   *
   * Join corresponding loop points and scale tangent length by tension times
   * chord. Read loop vertices from the same buffer the writer fills.
   */
  export function rigSurfaceBridge(
    props: IAutoMovieRigSurfaceBridge.IProps,
  ): (targets: Float64Array) => void {
    return rigSurfaceBridgeImplementation(props);
  }

  /**
   * Bind an in-place Coons interior writer from four patch sides.
   *
   * Use row-major grid addresses and the blend of Coons (1967). Read
   * boundaries from the same buffer the writer fills.
   */
  export function rigSurfaceCoons(
    grid: number[][],
  ): (targets: Float64Array) => void {
    return rigSurfaceCoonsImplementation(grid);
  }

  /**
   * Compile a network curve for per-pose evaluation.
   *
   * At sweep endpoints use the local tangent plane. Bound through points and
   * direction references follow their bone. Refuse a normal approach or
   * invalid spine transport during update.
   */
  export function rigSurfaceCurve(
    props: IAutoMovieRigSurfaceCurve.IProps,
  ): IAutoMovieSurfaceCurveRig {
    return rigSurfaceCurveImplementation(props);
  }

  /**
   * Compile a tier's rest cage and fixed topology for repeated posing.
   *
   * Weld by stable identity and use each corner's finest incident cell reach.
   * Fit limit targets by default while retaining pins and blend controls.
   * Bindings require rest bones. Observation-only samples leave the cage
   * unchanged.
   *
   * Reject unknown or repeated names, invalid counts, incompatible or
   * overlapping patches, unresolved bindings and failed rest fits.
   */
  export function rigSurfaceNetwork(
    props: IAutoMovieRigSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceRig {
    return rigSurfaceNetworkImplementation(props);
  }

  /**
   * Prepare a sweep rig open for sample registration.
   *
   * Bind shapes before sealing and update posed frames in place. Cartesian
   * cells average signed coordinates. Apply girth after optional volume
   * settlement. Unrepresentable updates or samples throw without publishing
   * invalid values.
   *
   * Invalid sweeps or bindings, negative probe reaches and registration after
   * sealing throw.
   */
  export function rigSweep(
    props: IAutoMovieRigSweep.IProps,
  ): IAutoMovieSweepRig {
    return rigSweepImplementation(props);
  }

  /**
   * Estimate the scale that brings a posed sweep to its rest volume.
   *
   * Use the secant adjustment of Hyun et al. (2005), Section 4.4, with factors
   * at least `0.1` . Return the last trial at the `1e-6` volume tolerance, a
   * stalled result, or the iteration limit.
   */
  export function settleSweepVolume(
    target: number,
    volume: (factor: number) => number,
  ): number {
    return settleSweepVolumeImplementation(target, volume);
  }

  /**
   * Fit Catmull-Clark controls in place while keeping pinned targets.
   *
   * Overwrite the caller's scratch and positions. Return the largest free
   * residual in target units after 2,000 sweeps or the extent-scaled
   * tolerance. Return zero when all targets are held.
   */
  export function solveSubdivisionLimit(
    props: IAutoMovieSolveSubdivisionLimit.IProps,
  ): number {
    return solveSubdivisionLimitImplementation(props);
  }

  /**
   * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
   *
   * Use the interior rule of Halstead, Kass and DeRose (1993) and the boundary
   * cubic B-spline rule. Invalid quad indices, isolated vertices and boundary
   * valences other than zero or two throw.
   */
  export function stencilSubdivisionLimit(
    faces: ReadonlyArray<readonly number[]>,
    count: number,
  ): IAutoMovieSubdivisionStencil {
    return stencilSubdivisionLimitImplementation(faces, count);
  }

  /**
   * Allocate a spine transport for at least two points.
   *
   * Use centripetal Catmull-Rom from Yuksel, Schaefer and Keyser (2011) and
   * optional double-reflection frames from Wang, Juttler, Zheng and Liu
   * (2008). Degenerate geometry or nonfinite input throws on update.
   */
  export function transportSweepSpine(
    count: number,
    frames: boolean,
  ): IAutoMovieSweepTransport {
    return transportSweepSpineImplementation(count, frames);
  }
}
