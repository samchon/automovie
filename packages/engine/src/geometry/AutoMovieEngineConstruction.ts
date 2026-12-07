import {
  type AutoMovieVector2Tuple,
  type AutoMovieVector3Tuple,
  type AutoMovieViewLoftInputsQuarters,
  type AutoMovieViewLoftInputsScalar,
  type IAutoMovieAxis,
  type IAutoMovieBlendCrossJet,
  type IAutoMovieConstruction,
  type IAutoMovieConstructionBandEdge,
  type IAutoMovieConstructionBandProfile,
  type IAutoMovieConstructionBandProfile64,
  type IAutoMovieConstructionBridgeRealize,
  type IAutoMovieConstructionContinuation,
  type IAutoMovieConstructionCurve,
  type IAutoMovieConstructionKnownPort,
  type IAutoMovieConstructionKnownPortSide,
  type IAutoMovieConstructionKnownPortSource,
  type IAutoMovieConstructionNativeProfile,
  type IAutoMovieConstructionNode,
  type IAutoMovieConstructionOutlineParameter,
  type IAutoMovieConstructionPort,
  type IAutoMovieConstructionPortCurve,
  type IAutoMovieConstructionPortField,
  type IAutoMovieConstructionPortLoop,
  type IAutoMovieConstructionProfile,
  type IAutoMovieConstructionProfileBody,
  type IAutoMovieConstructionProfileGuide,
  type IAutoMovieConstructionProfileLoop,
  type IAutoMovieConstructionProfilePiece,
  type IAutoMovieConstructionProfileRealize,
  type IAutoMovieConstructionProfileSource,
  type IAutoMovieConstructionRealization,
  type IAutoMovieConstructionSkinCut,
  type IAutoMovieConstructionSplit,
  type IAutoMovieConstructionSplitBand,
  type IAutoMovieConstructionSplitCompose,
  type IAutoMovieConstructionSplitSeam,
  type IAutoMovieConstructionState,
  type IAutoMovieFairSolidMesh,
  type IAutoMovieFamily,
  type IAutoMovieGridSolidMeshGrid,
  type IAutoMovieGridSolidMeshSample,
  type IAutoMovieLoftChain,
  type IAutoMovieLoftSectionFrame,
  type IAutoMovieLoftSectionJet,
  type IAutoMovieLoftSectionPhase,
  type IAutoMovieLoftViewRead,
  type IAutoMovieLoftViewSource,
  type IAutoMovieLoftWorldJetLocal,
  type IAutoMovieLoftWorldJetWorld,
  type IAutoMovieMark,
  type IAutoMovieOpenSolidMeshResult,
  type IAutoMoviePreparedConstructionKnownPort,
  type IAutoMoviePreparedConstructionProfile,
  type IAutoMovieResult,
  type IAutoMovieResultFailure,
  type IAutoMovieSampleConstructionCurves,
  type IAutoMovieSolidAtlas,
  type IAutoMovieSolidBody,
  type IAutoMovieSolidCycle,
  type IAutoMovieSolidMesh,
  type IAutoMovieSolidMeshConstraints,
  type IAutoMovieSolidMeshIncidence,
  type IAutoMovieSolidMeshLoop,
  type IAutoMovieSolidMeshPlan,
  type IAutoMovieSolidSurface,
  type IAutoMovieSolidTraceTrialTrial,
  type IAutoMovieViewAxis,
  type IAutoMovieViewAxisJet,
  type IAutoMovieViewHermite,
  type IAutoMovieViewLoftInputsInputs,
  type IAutoMovieViewOutline,
  type IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { finiteBinary64Grid } from "../math/internal/finiteBinary64Grid";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineConstructionContinuation } from "./AutoMovieEngineConstructionContinuation";
import { AutoMovieEngineConstructionPortBand } from "./AutoMovieEngineConstructionPortBand";
import { AutoMovieEngineConstructionPortCurve } from "./AutoMovieEngineConstructionPortCurve";
import { AutoMovieEngineConstructionPortField } from "./AutoMovieEngineConstructionPortField";
import { AutoMovieEngineConstructionProfile } from "./AutoMovieEngineConstructionProfile";
import { AutoMovieEngineConstructionProfileBody } from "./AutoMovieEngineConstructionProfileBody";
import { AutoMovieEngineConstructionProfileTopology } from "./AutoMovieEngineConstructionProfileTopology";
import { AutoMovieEngineConstructionRing } from "./AutoMovieEngineConstructionRing";
import { AutoMovieEngineConstructionSplitBand } from "./AutoMovieEngineConstructionSplitBand";
import { AutoMovieEngineConstructionSplitCompose } from "./AutoMovieEngineConstructionSplitCompose";
import { AutoMovieEngineConstructionSplitEdge } from "./AutoMovieEngineConstructionSplitEdge";
import { AutoMovieEngineConstructionSplitSeam } from "./AutoMovieEngineConstructionSplitSeam";
import { AutoMovieEngineConstructionState } from "./AutoMovieEngineConstructionState";
import { AutoMovieEngineConstructionViews } from "./AutoMovieEngineConstructionViews";
import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftChain } from "./AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftFrame } from "./AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftFrameSource } from "./AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSection } from "./AutoMovieEngineLoftSection";
import { AutoMovieEngineLoftSectionConnect } from "./AutoMovieEngineLoftSectionConnect";
import { AutoMovieEngineLoftSectionNative } from "./AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftSectionSource } from "./AutoMovieEngineLoftSectionSource";
import { AutoMovieEngineLoftViewRead } from "./AutoMovieEngineLoftViewRead";
import { AutoMovieEngineLoftViewSource } from "./AutoMovieEngineLoftViewSource";
import { AutoMovieEngineSolidBody } from "./AutoMovieEngineSolidBody";
import { AutoMovieEngineSolidBodyMerge } from "./AutoMovieEngineSolidBodyMerge";
import { AutoMovieEngineSolidCycle } from "./AutoMovieEngineSolidCycle";
import { AutoMovieEngineSolidDomain } from "./AutoMovieEngineSolidDomain";
import { AutoMovieEngineSolidMeshAuthorities } from "./AutoMovieEngineSolidMeshAuthorities";
import { AutoMovieEngineSolidMeshConstraints } from "./AutoMovieEngineSolidMeshConstraints";
import { AutoMovieEngineSolidMeshIncidence } from "./AutoMovieEngineSolidMeshIncidence";
import { AutoMovieEngineSolidMeshLoop } from "./AutoMovieEngineSolidMeshLoop";
import { AutoMovieEngineSolidMeshTessellate } from "./AutoMovieEngineSolidMeshTessellate";
import { AutoMovieEngineSolidMeshWrite } from "./AutoMovieEngineSolidMeshWrite";
import { AutoMovieEngineSolidRibbon } from "./AutoMovieEngineSolidRibbon";
import type { AutoMovieEngineSolidTraceSolve } from "./AutoMovieEngineSolidTraceSolve";
import { AutoMovieEngineSolidVector } from "./AutoMovieEngineSolidVector";
import { AutoMovieEngineViewOutline } from "./AutoMovieEngineViewOutline";
import { AutoMovieEngineViewOutlineRead } from "./AutoMovieEngineViewOutlineRead";
import { AutoMovieEngineViewParameter } from "./AutoMovieEngineViewParameter";
import { AutoMovieConstructionSplitHost } from "./construction/AutoMovieConstructionSplitHost";
import { AutoMovieSolidTraceObservation } from "./construction/AutoMovieSolidTraceObservation";
import type { Loop } from "./construction/internal/Loop";
import { isOnSolidChartSegment } from "./construction/internal/isOnSolidChartSegment";
import { originalViewJet } from "./construction/internal/originalViewJet";
import { prepareSplitForkSkin } from "./construction/internal/prepareSplitForkSkin";
import { realizeConstruction } from "./construction/internal/realizeConstruction";
import { roundSplitBandForks } from "./construction/internal/roundSplitBandForks";

/*
 * Existing vector lengths and analytic chart-cross arithmetic.
 */

/*
 * Share of the first-corner split's bend below which a full cell takes its
 * other diagonal (`bend`). A cell whose two splits bend alike, as the nearly
 * square cells over f1's upper lip do, keeps its first corner, so a face is cut
 * alike wherever no split is clearly flatter. Compared on
 * `shoulder.high-oblique` and `head.front`: at 0.5 the deltoid's cap kept its
 * check; at 0.9 the check is gone but for a few cells at its top edge and the
 * lip is cut as it was before any cell was turned.
 *
 * A cell neither of whose splits bends under this share of the other's is
 * undecided, and all of a face's undecided cells take one diagonal family: the
 * one whose diagonals are the shorter in sum over them. Undecided cells had
 * kept their first corner, which is the chart's, not the skin's: a mirrored
 * chart runs its phases the other way, so its first corner is the original's
 * other one, and f1's -Z hand was cut unlike the +Z hand's mirror image (its
 * vertices 0.5 mm off, 2 mm once the fork fills slid along those edges). Read
 * on lengths summed over the face, a face cut alike stays cut alike and its
 * mirror is cut as its mirror image; only a face whose two families sum to
 * exactly the same length falls back to the first corner.
 */
const BEND: number = 0.9;

/*
 * Relative difference under which a face's two diagonal families count as
 * equally long, and its undecided cells keep the first corner. Summing some
 * thousands of lengths carries a relative rounding near 1e-13, so 1e-9 stands
 * four decades above the noise and far under any difference a face's shape
 * makes; `test_construction_determinism` realizes one assembly at two sizes and
 * requires the same cells.
 */
const DIAGONAL_ROUNDING: number = 1e-9;

/*
 * Smallest nonzero difference the filter accepts: a fourth power stays above
 * 2^-800, inside the normal range; a representation boundary, not a geometry
 * tolerance.
 */
const SMALLEST: number = 2 ** -200;

/*
 * Largest difference the filter accepts: a fourth power stays below 2^800,
 * inside the finite range.
 */
const LARGEST: number = 2 ** 200;

/*
 * Legend text and colour of each curve kind, keyed so the compiler refuses a
 * kind without one.
 */
const LEGEND: Readonly<Record<IAutoMovieConstructionCurve.Kind, ILegendEntry>> =
  {
    section: { label: "section curve", color: 0x59a0f4 },
    guide: { label: "guide curve", color: 0x59cb89 },
    axis: { label: "axis curve", color: 0x00e5ff },
  };

/*
 * Smallest normal binary64 magnitude; a representation boundary, not a geometry
 * tolerance.
 */
const NORMAL: number = 2 ** -1022;

/*
 * Existing jointed initial-up conditioning policy: projected direction length
 * must exceed this share of the target length. This is a numerical admission
 * limit, not geometric parallelism or an anatomical constant.
 */
const MINIMUM_RELATIVE_NORMAL: number = 1e-9;

/** Public operations for Auto Movie Engine Construction. */
export namespace AutoMovieEngineConstruction {
  /** Realize an admitted construction tree with the requested skin behavior. */
  export function realize(
    construction: IAutoMovieConstruction,
    props: IAutoMovieConstructionRealization.IWithoutSkinProps,
  ): IAutoMovieConstructionRealization.IWithoutSkin;

  /**
   * Realize an admitted construction tree with its required final mesh, when
   * the skin request is omitted or true.
   */
  export function realize(
    construction: IAutoMovieConstruction,
    props: IAutoMovieConstructionRealization.IWithSkinProps,
  ): IAutoMovieConstructionRealization.IRealization;

  /**
   * Realize an admitted construction tree for a runtime boolean skin request.
   * Either result can return, so callers distinguish a mesh from null.
   */
  export function realize(
    construction: IAutoMovieConstruction,
    props: IAutoMovieConstructionRealization.IProps,
  ):
    | IAutoMovieConstructionRealization.IRealization
    | IAutoMovieConstructionRealization.IWithoutSkin;

  export function realize(
    construction: IAutoMovieConstruction,
    props: IAutoMovieConstructionRealization.IProps,
  ):
    | IAutoMovieConstructionRealization.IRealization
    | IAutoMovieConstructionRealization.IWithoutSkin {
    return realizeConstruction(construction, props);
  }

  /**
   * Admit already matching native ends without rewriting either chain.
   *
   * Complete native scalar2 and signed frame2 determine every phase and mixed
   * derivative by the existing native and world product rules. Compatibility
   * rows are validated at their own density and remain unchanged. The admitted
   * additional displacement is absent or phase-constant lift2; reliefs and
   * phase-dependent lifts require another whole-boundary certificate.
   *
   * Regularity uses a sufficient analytic condition: the frame's first axis
   * derivatives lie in the section plane, and the complete station velocity has
   * a nonzero normal component. Thus it cannot be parallel to any nonzero
   * native phase tangent. A turning plane is explicitly unsupported by this
   * admission. Every compatibility row is checked, with the existing
   * source/span lookup costs, before constant-size boundary preparation.
   * Temporary source/frame records have call lifetime; no source fit or module
   * cache is introduced.
   */
  export function constructionBoundary(
    host: IAutoMovieLoftChain,
    hostEnd: "bottom" | "top",
    part: IAutoMovieLoftChain,
    partEnd: "bottom" | "top",
    sign: 1 | -1,
  ): string | null {
    for (const chain of [host, part]) {
      const fault: string | null = rows(chain);
      if (fault !== null) return fault;
      if ((chain.reliefs?.length ?? 0) !== 0)
        return "Different section orders require native ends without relief fields.";
    }
    if (
      host.rule !== part.rule ||
      (host.mirrored ?? false) !== (part.mirrored ?? false) ||
      host.orientation !== part.orientation
    )
      return "The native ends have different phase or outward-orientation conventions.";
    const a: IAutoMovieLoftChain.ILayer = end(host, hostEnd);
    const b: IAutoMovieLoftChain.ILayer = end(part, partEnd);
    const firstResult: IAutoMovieResult<IAutoMovieFamily> =
      AutoMovieEngineLoftSectionConnect.capture(host, a.y, sign);
    const lastResult: IAutoMovieResult<IAutoMovieFamily> =
      AutoMovieEngineLoftSectionConnect.capture(part, b.y);
    if (!firstResult.success) return firstResult.reason;
    if (!lastResult.success) return lastResult.reason;
    const first: IAutoMovieFamily = firstResult.value;
    const last: IAutoMovieFamily = lastResult.value;
    if (first.kind !== "native" || last.kind !== "native")
      return "Different section orders require two actual native boundary families.";
    for (const key of ["extents", "shoulders"] as const)
      for (let q: number = 0; q < 4; q++)
        for (let derivative: number = 0; derivative < 3; derivative++)
          if (
            !close(
              first.inputs[key][q]![derivative]!,
              last.inputs[key][q]![derivative]!,
            )
          )
            return `The native ends differ in ${key} ${q}, physical order ${derivative}.`;

    const firstFrames = frames(a);
    const lastFrames = frames(b);
    if (!firstFrames.success) return firstFrames.reason;
    if (!lastFrames.success) return lastFrames.reason;
    const fa: Frames = firstFrames.value;
    const fb: Frames = lastFrames.value;
    for (let derivative: number = 0; derivative < 3; derivative++)
      for (const key of ["origin", "u", "v"] as const) {
        const factor: number =
          (derivative === 1 ? sign : 1) * (key === "v" ? sign : 1);
        for (let k: number = 0; k < 3; k++)
          if (!close(factor * fa[derivative]![key][k]!, fb[derivative]![key][k]!))
            return `The native ends differ in frame ${key}, physical order ${derivative}.`;
      }
    const firstLift = lift(a, host.order);
    const lastLift = lift(b, part.order);
    if (!firstLift.success) return firstLift.reason;
    if (!lastLift.success) return lastLift.reason;
    const la: readonly number[] = firstLift.value;
    const lb: readonly number[] = lastLift.value;
    for (let derivative: number = 0; derivative < 3; derivative++)
      if (
        !close((derivative === 1 ? 1 : sign) * la[derivative]!, lb[derivative]!)
      )
        return `The native ends differ in lift, physical order ${derivative}.`;
    for (const [field, frame, displacement] of [
      [first, fa, la],
      [last, fb, lb],
    ] as const) {
      const fault: string | null = regular(field, frame, displacement);
      if (fault !== null) return fault;
    }
    return null;
  }

  /**
   * Realize a continuation with a band
   * (`IAutoMovieConstructionContinuation.band`): the host's open end and the
   * part's ring at `rail` inside it joined by one band round the whole ring, so
   * two faces whose sections have different orders meet without either taking
   * the other's.
   *
   * The band is a split's band with one stretch, the host's whole end ring, and
   * no seam (`AutoMovieEngineConstructionSplitBand.fan`): its start ribbon is
   * the host's own 2-jet along its station line out of its end, its end ribbon
   * the part's own 2-jet at the rail toward its kept side, both scaled by the
   * strip's one factor, so the band is G2 to both. The ring's vertices are the
   * host's end cycle and the band's start cycle, the rail's vertices the band's
   * end cycle and the part's rail cycle, each segment naming the face across
   * it, as a split's are.
   *
   * Steps: walk the host and admit its end (realized, no pole there, not
   * already cut); take the checkpoint; walk the part and admit its face and its
   * rail (realized after the checkpoint, the rail inside its domain, its side
   * not already cut); build the band; then add, in one step, the ring and rail
   * vertices, the band's face and its cycles, the host's end cycle and the
   * part's rail cycle. A broken premise restores the checkpoint and records one
   * diagnostic under the continuation's name; a foreign error restores it and
   * propagates.
   *
   * @param node The continuation, its band declared.
   * @param body The body the faces join.
   * @param state The walk's state.
   * @param walk Realizes a subtree.
   * @param report Records a diagnostic.
   */
  export function constructionBridgeRealize(
    node: IAutoMovieConstructionBridgeRealize.INode,
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    walk: (node: IAutoMovieConstructionNode) => void,
    report: (node: string, contract: string, detail: string) => void,
  ): void {
    walk(node.host);
    const hostIndex: number | undefined = state.faces.get(node.hostFace);
    const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
      node.hostFace,
    );
    if (hostIndex === undefined || hostChain === undefined)
      return report(
        node.name,
        "host face",
        `the host face ${node.hostFace} was not realized`,
      );
    const hostKind: "start" | "end" = node.hostEnd === "bottom"
      ? "start"
      : "end";
    if (AutoMovieEngineLoftChain.closed(hostChain, node.hostEnd))
      return report(
        node.name,
        "shared end",
        `the host face's ${node.hostEnd} end closes in a pole`,
      );
    if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
      return report(
        node.name,
        "shared end",
        `the host face's ${node.hostEnd} end is already cut away or shared`,
      );
    const snapshot: IAutoMovieConstructionState.ISnapshot =
      AutoMovieEngineConstructionState.snap(body, state);
    function fail(detail: string): void {
      report(node.name, "band", detail);
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
    }
    try {
      walk(node.part);
      const partIndex: number | undefined = state.faces.get(node.partFace);
      const partChain: IAutoMovieLoftChain | undefined = state.chains.get(
        node.partFace,
      );
      if (
        partIndex === undefined ||
        partIndex < snapshot.faces ||
        partChain === undefined
      )
        return fail(`the part face ${node.partFace} was not realized`);
      const partKind: "start" | "end" =
        node.partEnd === "bottom" ? "start" : "end";
      if (AutoMovieEngineSolidBody.ended(body, partIndex, partKind))
        return fail(
          `the part face ${node.partFace}'s ${node.partEnd} side is already cut away`,
        );
      const n: number = node.band.count;
      const turn: number = 2 * Math.PI;
      function clock(k: number): number {
        return (turn * k) / n;
      }
      const host: IAutoMovieSolidSurface = body.faces[hostIndex]!.surface;
      const hostStation: number = AutoMovieEngineLoftChain.station(
        hostChain,
        node.hostEnd,
      );
      const hostInto: 1 | -1 = node.hostEnd === "bottom" ? -1 : 1;
      const part: IAutoMovieSolidSurface = body.faces[partIndex]!.surface;
      const into: 1 | -1 = node.partEnd === "bottom" ? 1 : -1;
      const rail: number =
        AutoMovieEngineLoftChain.station(partChain, node.partEnd) +
        into * node.band.rail * AutoMovieEngineConstructionViews.SCALE;
      const [first, last]: [number, number] = part.domain ?? [
        partChain.layers[0]!.y,
        partChain.layers[partChain.layers.length - 1]!.y,
      ];
      if (rail <= first || rail >= last)
        return fail(
          `the part face ${node.partFace}'s rail at station ${rail} mm lies outside its domain [${first}, ${last}] mm`,
        );

      // One stretch round the whole ring, from the host's phase 0, and no seam: the split's band with its corner turn idle.
      const bandResult = AutoMovieEngineConstructionSplitBand.fan(
        {
          name: node.name,
          host: { surface: host, station: hostStation, into: hostInto },
          child: { surface: part, station: rail, into },
          stretches: [{ kind: "arc", from: 0, to: turn, columns: n }],
          corner: 0,
          correspondence: node.band.correspondence ?? "length",
        },
        n,
      );
      if (!bandResult.success) return fail(bandResult.reason);
      const band: IAutoMovieConstructionSplitBand.IFan = bandResult.value;
      // The one arc covers every column, so every column reads its host phase.
      const phases: number[] = band.phases.map((phi: number | null): number => {
        if (phi === null)
          throw new Error("A bridge band's single arc reads every host phase");
        return phi;
      });

      // The shared vertices: the host's end ring at the band's columns and the part's rail at their matched phases.
      const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
      const hostOwner: number = AutoMovieEngineSolidMeshWrite.owner(mesh, host);
      const ring: number[] = phases.map((phi: number): number =>
        AutoMovieEngineSolidMeshWrite.vertex(
          mesh,
          host.jet(hostStation, phi).p,
          hostOwner,
          hostStation,
          phi,
        ),
      );
      const partOwner: number = AutoMovieEngineSolidMeshWrite.owner(mesh, part);
      const rails: number[] = band.childPhases.map((psi: number): number =>
        AutoMovieEngineSolidMeshWrite.vertex(
          mesh,
          part.jet(rail, psi).p,
          partOwner,
          rail,
          psi,
        ),
      );
      function next(phases: readonly number[], k: number): number {
        return k + 1 < n
          ? phases[k + 1]!
          : phases[0]! + Math.sign(phases[n - 1]! - phases[0]!) * turn;
      }

      // The band's face: rows evenly over its span, the last one its length exactly.
      const rows: number = node.band.rows;
      const face: number =
        body.faces.push({
          surface: band.surface,
          stations: Array.from(
            { length: rows + 1 },
            (_: unknown, k: number): number =>
              k === rows ? band.length : (band.length * k) / rows,
          ),
          phases: Array.from({ length: n }, (_: unknown, k: number): number =>
            clock(k),
          ),
          cycles: [],
        }) - 1;
      body.faces[hostIndex]!.cycles.push({
        kind: hostKind,
        vertices: ring.slice(),
        chart: phases.map((phi: number): [number, number] => [hostStation, phi]),
        neighbours: ring.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
            face,
            from: [0, clock(k)],
            to: [0, clock(k + 1)],
          }),
        ),
      });
      body.faces[face]!.cycles.push(
        {
          kind: "start",
          vertices: ring.slice(),
          chart: ring.map((_: number, k: number): [number, number] => [
            0,
            clock(k),
          ]),
          neighbours: ring.map(
            (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
              face: hostIndex,
              from: [hostStation, phases[k]!],
              to: [hostStation, next(phases, k)],
            }),
          ),
        },
        {
          kind: "end",
          vertices: rails.slice(),
          chart: rails.map((_: number, k: number): [number, number] => [
            band.length,
            clock(k),
          ]),
          neighbours: rails.map(
            (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
              face: partIndex,
              from: [rail, band.childPhases[k]!],
              to: [rail, next(band.childPhases, k)],
            }),
          ),
        },
      );

      // The part's rail cycle in increasing part phase.
      const rising: boolean = band.childPhases[n - 1]! > band.childPhases[0]!;
      const order: number[] = Array.from(
        { length: n },
        (_: unknown, j: number): number => (rising ? j : n - 1 - j),
      );
      body.faces[partIndex]!.cycles.push({
        kind: partKind,
        vertices: order.map((k: number): number => rails[k]!),
        chart: order.map((k: number): [number, number] => [
          rail,
          band.childPhases[k]!,
        ]),
        neighbours: order.map(
          (k: number, j: number): IAutoMovieSolidCycle.INeighbour => {
            const following: number = order[(j + 1) % n]!;
            const wraps: boolean = j + 1 === n;
            return {
              face,
              from: [band.length, clock(k)],
              to: [
                band.length,
                clock(following) + (wraps ? (rising ? turn : -turn) : 0),
              ],
            };
          },
        ),
      });
      state.faces.set(node.name, face);
      state.chains.set(node.name, band.chain);
      state.chainList.push(band.chain);
      state.chainSurfaces.push(band.surface);
    } catch (error: unknown) {
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
      if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
      report(node.name, "band", error.message);
    }
  }

  /**
   * Retain a continuation only while both actual open ends survive its subtree.
   *
   * The host is realized first. The ordinary continuation override then admits
   * or re-expresses the part's endpoint before its surface is published. After
   * all part operations, both endpoints must still be available before one ring
   * is allocated. Failed numeric admission restores the host checkpoint and
   * records the continuation's name. Foreign errors restore it and propagate
   * unchanged. Nested continuations targeting another end of the same leaf
   * apply every enclosing pending boundary before their own boundary. Each
   * pending owner records its actual result, and the previous map entry is
   * restored even when a subtree throws.
   *
   * The call mutates the existing body/state. Its snapshot costs O(F+C) for
   * existing faces and cycles; operator, source and O(samples) ring work retain
   * their existing owners. The checkpoint and callbacks have call lifetime.
   */
  export function constructionContinuationRealize(
    node: IAutoMovieConstructionContinuation,
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    walk: (node: IAutoMovieConstructionNode) => void,
    report: (node: string, contract: string, detail: string) => void,
  ): void {
    // Two ends whose sections cannot share one ring are joined by a band (`IAutoMovieConstructionContinuation.band`).
    if (node.band !== undefined)
      return constructionBridgeRealize(
        { ...node, band: node.band },
        body,
        state,
        walk,
        report,
      );
    walk(node.host);
    const hostIndex: number | undefined = state.faces.get(node.hostFace);
    const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
      node.hostFace,
    );
    if (hostIndex === undefined || hostChain === undefined)
      return report(
        node.name,
        "host face",
        `the host face ${node.hostFace} was not realized`,
      );
    const hostKind: "start" | "end" = node.hostEnd === "bottom"
      ? "start"
      : "end";
    if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
      return report(
        node.name,
        "shared end",
        `the host face's ${node.hostEnd} end is already cut away by a join or a trim`,
      );
    const snapshot: IAutoMovieConstructionState.ISnapshot =
      AutoMovieEngineConstructionState.snap(body, state);
    const previous: IAutoMovieConstructionState.IOverride | undefined =
      state.overrides.get(node.partFace);
    const override: IAutoMovieConstructionState.IOverride = {
      apply: (
        chain: IAutoMovieLoftChain,
      ): IAutoMovieResult<IAutoMovieLoftChain> => {
        // Both ends of one leaf can belong to enclosing continuation nodes.
        // Preserve their endpoint transformations and their distinct outcomes.
        let inherited: IAutoMovieLoftChain = chain;
        if (previous !== undefined) {
          const result: IAutoMovieResult<IAutoMovieLoftChain> =
            previous.apply(chain);
          if (!result.success) {
            previous.error = result.reason;
            return result;
          }
          previous.applied = true;
          inherited = result.value;
        }
        return AutoMovieEngineConstructionContinuation.apply(
          hostChain,
          node.hostEnd,
          inherited,
          node.partEnd,
        );
      },
      applied: false,
      error: null,
    };

    /*
     * Keep the diagnostic while discarding every post-checkpoint part effect.
     */
    function fail(detail: string): void {
      report(node.name, "shared end", detail);
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
    }
    state.overrides.set(node.partFace, override);
    try {
      walk(node.part);
      const partIndex: number | undefined = state.faces.get(node.partFace);
      if (!override.applied || partIndex === undefined)
        return fail(
          override.error ?? `the part face ${node.partFace} was not realized`,
        );
      const partKind: "start" | "end" =
        node.partEnd === "bottom" ? "start" : "end";
      if (AutoMovieEngineSolidBody.ended(body, partIndex, partKind))
        return fail(
          `the part face's ${node.partEnd} end was cut away or shared by its subtree`,
        );
      if (hostChain.samples < 3)
        return fail("the shared ring needs at least three host phase samples");
      const partChain: IAutoMovieLoftChain = state.chains.get(node.partFace)!;
      AutoMovieEngineConstructionRing.create(body, {
        host: hostIndex,
        hostStation: AutoMovieEngineLoftChain.station(hostChain, node.hostEnd),
        hostKind,
        part: partIndex,
        partStation: AutoMovieEngineLoftChain.station(partChain, node.partEnd),
        partKind,
        count: hostChain.samples,
        sign: AutoMovieEngineConstructionContinuation.sign(
          node.hostEnd,
          node.partEnd,
        ),
      });
    } catch (error: unknown) {
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
      if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
      report(node.name, "shared end", error.message);
    } finally {
      if (previous === undefined) state.overrides.delete(node.partFace);
      else state.overrides.set(node.partFace, previous);
    }
  }

  /**
   * Actual-field C2 band using a quintic partition of unity, without contact
   * recovery.
   *
   * With P and Q the two complete pulled-back original fields, B=(1-h)P+hQ and
   * h=10v^3-15v^4+6v^5. At each rail h and its first two derivatives select the
   * corresponding whole field total2. Interior derivatives use both fields and
   * all chart/product-rule terms, so boundary jets are never extrapolated. The
   * emitted kernel chart is (transverse, original clock), so its second
   * coordinate carries the actual period. Swapping total2 and the outward sign
   * preserves the authored tangential-cross-transverse orientation.
   *
   * This returns a surface reader, not a final skin or a global topology proof.
   * Each actual jet query refuses overflowing or rank-zero output; whole-domain
   * fold/self-intersection and sewn-rail atlas publication remain separate
   * realization obligations. Supplied neighboring fields/maps must be C2 on the
   * rectangle, including their explicit actual validity domains.
   */
  export function constructionKnownPort(
    source: IAutoMovieConstructionKnownPortSource,
  ): IAutoMoviePreparedConstructionKnownPort.IPrepared {
    const definition: IAutoMovieConstructionKnownPort = structuredClone(
      source.definition,
    );
    if (
      !constructionKnownPortInterval(definition.domain) ||
      !definition.name ||
      (definition.orientation !== 1 && definition.orientation !== -1) ||
      (definition.period !== undefined && definition.period <= 0)
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "A known port needs increasing clock bounds, identity and outward sign.",
      );
    if (
      definition.period !== undefined &&
      definition.domain[1] !== definition.domain[0] + definition.period
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "A periodic known port must own one complete original clock period.",
      );
    const parent: IAutoMovieConstructionKnownPortSide = side(
      source,
      definition.parent,
    );
    const child: IAutoMovieConstructionKnownPortSide = side(
      source,
      definition.child,
    );
    for (const current of [parent, child])
      if (
        !constructionKnownPortInterval(current.map.domain) ||
        !constructionKnownPortInterval(current.map.transverse) ||
        current.map.domain[0] > definition.domain[0] ||
        current.map.domain[1] < definition.domain[1] ||
        current.map.transverse[0] > 0 ||
        current.map.transverse[1] < 1
      )
        AutoMovieEngineLoftAdmissionError.refuse(
          "A known port map does not own the complete band rectangle.",
        );

    /*
     * Preserve actual open limits; a period is metadata, not permission to change
     * clocks.
     */
    function admit(u: number, v: number): void {
      if (u < definition.domain[0] || u > definition.domain[1] || v < 0 || v > 1)
        AutoMovieEngineLoftAdmissionError.refuse(
          "A known port query is outside its actual band domain.",
        );
    }
    return {
      name: definition.name,
      domain: [0, 1],
      orientation: definition.orientation === 1 ? -1 : 1,
      definition,
      rails: { parent, child },
      ...(definition.period === undefined ? {} : { period: definition.period }),
      point: (transverse: number, clock: number): ConstructionKnownPortVector => {
        admit(clock, transverse);
        if (transverse === 0 || transverse === 1)
          return point(transverse === 0 ? parent : child, clock, transverse);
        const weight: readonly [number, number, number] = weights(transverse);
        const value: ConstructionKnownPortVector = combine(
          point(parent, clock, transverse),
          point(child, clock, transverse),
          weight[0],
        );
        vector(value);
        return value;
      },
      jet: (transverse: number, clock: number): IAutoMovieSolidSurface.IJet => {
        admit(clock, transverse);
        if (transverse === 0 || transverse === 1)
          return transpose(
            constructionKnownPortRegular(
              pullback(transverse === 0 ? parent : child, clock, transverse),
            ),
          );
        const a: IAutoMovieSolidSurface.IJet = pullback(
          parent,
          clock,
          transverse,
        );
        const b: IAutoMovieSolidSurface.IJet = pullback(child, clock, transverse);
        const [h, d, dd]: readonly [number, number, number] = weights(transverse);
        const out: IAutoMovieSolidSurface.IJet = {
          p: combine(a.p, b.p, h),
          u: combine(a.u, b.u, h),
          v: AutoMovieEngineSolidVector.add(
            combine(a.v, b.v, h),
            difference(a.p, b.p, d),
          ),
          uu: combine(a.uu, b.uu, h),
          uv: AutoMovieEngineSolidVector.add(
            combine(a.uv, b.uv, h),
            difference(a.u, b.u, d),
          ),
          vv: AutoMovieEngineSolidVector.add(
            AutoMovieEngineSolidVector.add(
              combine(a.vv, b.vv, h),
              difference(a.v, b.v, 2 * d),
            ),
            difference(a.p, b.p, dd),
          ),
        };
        return transpose(constructionKnownPortRegular(out));
      },
    };
  }

  /**
   * Exact native-source adapter to the original piecewise-profile reader.
   *
   * No raw loft or compatibility coefficients are constructed. Existing scalar,
   * cap, conic and physical2 owners remain authoritative; the actual axis is
   * borrowed. The source has one full-period piece with its original polar
   * clock, without imposing that representation on composed profile families.
   */
  export function constructionNativeProfile(
    part: IAutoMovieViewPart,
    identity: IAutoMovieConstructionNativeProfile.IIdentity,
  ): IAutoMovieConstructionProfileSource {
    if (
      !identity.material ||
      !identity.binding ||
      !identity.revisions.source ||
      !identity.revisions.constraints ||
      !identity.revisions.topology
    )
      throw new AutoMovieEngineLoftAdmissionError(
        "Native profile requires actual material/binding owners and source dependency identities.",
      );
    const prepared: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieEngineLoftViewSource.create(part);
    if (prepared === null || prepared.source === null)
      throw new AutoMovieEngineLoftAdmissionError(
        `Native profile needs its actual direct scalar source: ${JSON.stringify(prepared?.diagnostics ?? [])}`,
      );
    const source: IAutoMovieLoftViewSource.ISource = prepared.source;
    const curveId: string = `${part.name}.native`;
    const domain: [number, number] = [
      source.domain[0] / 1000,
      source.domain[1] / 1000,
    ];
    const definition: IAutoMovieConstructionProfile = {
      name: part.name,
      domain,
      plane: `${part.name}.plane`,
      loops: [
        {
          id: `${part.name}.loop`,
          kind: "outer",
          orientation: 1,
          domain: [...domain],
          pole: part.pole,
          pieces: [
            {
              id: curveId,
              source: curveId,
              clock: [0, 2 * Math.PI],
              direction: 1,
              branch: part.name,
            },
          ],
        },
      ],
      guides: [0, 1, 2, 3].map(
        (q: number): IAutoMovieConstructionProfileGuide => ({
          id: `${part.name}.guide.${q}`,
          piece: curveId,
          clock: (q * Math.PI) / 2,
        }),
      ),
      regions: [
        {
          id: part.name,
          logicalParts: [part.name],
          pieces: [curveId],
          material: identity.material,
          binding: identity.binding,
        },
      ],
      revisions: { ...identity.revisions },
    };

    /*
     * Caller lifetime bounds reuse to the latest immutable station only.
     */
    let latest: Station | undefined;
    function at(station: number): Station {
      if (station < source.domain[0] || station > source.domain[1])
        throw new AutoMovieEngineLoftAdmissionError(
          "Native profile query is outside its actual source domain.",
        );
      if (latest?.at === station) return latest;
      const reading: IAutoMovieResult<IAutoMovieLoftViewRead.IValues> =
        AutoMovieEngineLoftViewRead.values(source, station);
      if (!reading.success)
        throw new AutoMovieEngineLoftAdmissionError(reading.reason);
      const values: IAutoMovieLoftViewRead.IValues = reading.value;
      const value: Station = {
        at: station,
        point: values.extents.every((extent: number): boolean => extent === 0)
          ? null
          : AutoMovieEngineLoftSectionNative.point(values),
        values,
        phase: undefined,
        jet: undefined,
      };
      latest = value;
      return value;
    }
    const curve: IAutoMovieConstructionProfileSource.ICurve = {
      domain: source.domain,
      clock: [0, 2 * Math.PI],
      period: 2 * Math.PI,
      point: (station: number, phase: number): [number, number] =>
        at(station).point?.(phase) ?? [0, 0],
      phase: (
        station: number,
        phase: number,
      ): IAutoMovieConstructionProfileSource.IPhase => {
        const current: Station = at(station);
        if (current.point === null) return { p: [0, 0], t: [0, 0], tt: [0, 0] };
        current.phase ??= AutoMovieEngineLoftSectionNative.phase(current.values);
        return current.phase(phase);
      },
      jet: (
        station: number,
        phase: number,
      ): IAutoMovieConstructionProfileSource.IJet | null => {
        const current: Station = at(station);
        if (current.point === null) return null;
        if (current.jet === undefined) {
          const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
            AutoMovieEngineLoftViewRead.jets(source, station);
          if (!inputs.success) return null;
          current.jet = AutoMovieEngineLoftSectionNative.jet(inputs.value);
        }
        return current.jet(phase);
      },
    };
    return {
      definition,
      plane: { id: definition.plane, axis: part.axis },
      curves: new Map([[curveId, curve]]),
    };
  }

  /**
   * One original radial port-chart address in kernel mm and radians.
   *
   * The caller supplies the admitted loop, clock and radial share. Arithmetic
   * grouping is the existing PortCurve.chart law: (share*a)_cos(clock) and
   * ((share_sense)*b)*sin(clock). A mathematically equivalent regrouping can
   * cross a literal Float64 source-domain endpoint, so both operators and
   * numerical source constraints consume this function.
   */
  export function constructionPortAddress(
    loop: IAutoMovieConstructionPortLoop,
    clock: number,
    share: number,
  ): [number, number] {
    const y0: number = loop.centre.station * 1000;
    const p0: number = loop.centre.phase;
    const a: number = loop.semi.stationMetres * 1000;
    const b: number = loop.semi.phaseRadians;
    return [
      y0 + share * a * Math.cos(clock),
      p0 + share * loop.sense * b * Math.sin(clock),
    ];
  }

  /**
   * A finite inward radial endpoint whose literal port address stays admitted.
   *
   * `station` is the actual closed source domain in kernel mm; `phase` is the
   * caller's closed chart branch in radians. Loop station inputs retain public
   * metres. The returned dimensionless Q is greater than originalShare > 0.
   * Both that original control and Q are certified with the actual address
   * owner. Fixed-clock rounded coordinates are monotone on their intervening
   * interval. The caller still admits any separately selected q=0 endpoint at
   * its source.
   *
   * For s=RN(y0+RN(RN(q*a)*c)), c>0 requires the rounded inner product to be at
   * most down(down(U-y0)/c). Dividing that threshold downward by positive a
   * bounds q. For c<0, use up(L-y0) before the negative division. Every
   * threshold is representable, so monotonic rounding preserves each sufficient
   * inequality. Phase uses the same proof: sense=+/-1 is an exact sign change
   * and RN is sign symmetric, while the final certificate retains the original
   * product order.
   *
   * This is a conservative inner endpoint, not the largest representable Q.
   * Unrepresentable inverse steps and failed literal certificates refuse. A
   * level root only at the omitted boundary need not remain bracketed; no claim
   * of complete finite-input support or root-branch uniqueness is made.
   */
  export function constructionPortRadialRange(
    loop: IAutoMovieConstructionPortLoop,
    clock: number,
    station: readonly [number, number],
    phase: readonly [number, number],
    originalShare: number,
  ): number {
    const y0: number = loop.centre.station * 1000;
    const p0: number = loop.centre.phase;
    const a: number = loop.semi.stationMetres * 1000;
    const b: number = loop.semi.phaseRadians;
    if (
      a <= 0 ||
      b <= 0 ||
      originalShare <= 0 ||
      !(loop.sense === 1 || loop.sense === -1)
    )
      throw new Error(
        "Port radial range needs a clock, centre, positive axes/share and signed phase sense.",
      );
    if (station[0] >= station[1] || phase[0] >= phase[1])
      throw new Error(
        "Port radial range needs increasing closed source and phase bounds.",
      );

    /*
     * Certify the actual composed Float64 address without reading or moving a
     * source.
     */
    function admit(share: number, role: string): void {
      const [s, t]: [number, number] = constructionPortAddress(
        loop,
        clock,
        share,
      );
      if (s < station[0] || s > station[1] || t < phase[0] || t > phase[1])
        throw new Error(
          "Port radial range " + role + " fails literal source/phase admission.",
        );
    }
    admit(originalShare, "original control");

    /*
     * Bound one original multiply-multiply-add coordinate. The amplitude is
     * positive; a zero final direction has no upper limit. Negative sense in
     * phase is an exact sign change, not a regrouping of the address evaluator.
     */
    function bound(
      centre: number,
      amplitude: number,
      direction: number,
      interval: readonly [number, number],
      owner: string,
    ): number | null {
      if (direction === 0) return null;
      let step: string = "boundary subtraction";
      try {
        const distance: number = AutoMovieEngineMath.adjacentFloat64(
          (direction > 0 ? interval[1] : interval[0]) - centre,
          direction < 0,
        );
        step = "direction division";
        const inner: number = AutoMovieEngineMath.adjacentFloat64(
          distance / direction,
          false,
        );
        step = "amplitude division";
        return AutoMovieEngineMath.adjacentFloat64(inner / amplitude, false);
      } catch (error: unknown) {
        throw new Error(
          "Port radial range " +
            owner +
            " " +
            step +
            " is unavailable: " +
            (error instanceof Error ? error.message : String(error)),
        );
      }
    }

    const stationLimit: number | null = bound(
      y0,
      a,
      Math.cos(clock),
      station,
      "station",
    );
    const phaseLimit: number | null = bound(
      p0,
      b,
      loop.sense * Math.sin(clock),
      phase,
      "phase",
    );
    const maximum: number | null =
      stationLimit === null
        ? phaseLimit
        : phaseLimit === null
          ? stationLimit
          : Math.min(stationLimit, phaseLimit);
    if (maximum === null || maximum <= originalShare)
      throw new Error(
        "Port radial range has no representable positive outer endpoint beyond its original control.",
      );
    admit(maximum, "candidate endpoint");
    return maximum;
  }

  /**
   * Realize a port (`IAutoMovieConstructionPort`): the host's port curve cut
   * out of its face as a hole, a band from that curve to the part's rail
   * (`AutoMovieEngineConstructionSplitBand.strip`, the split's own strip with
   * the monotone ribbon scale), all sharing their boundary vertices.
   *
   * Steps: walk the host and admit its face; take the checkpoint; walk the part
   * and admit its face and rail (realized after the checkpoint, the rail inside
   * its domain, the rail's side not already cut; a curved rail, `rails`, is the
   * periodic cubic through its distances, every column's ring point, chart and
   * ribbon taken at that column's own station on it); build the band, whose
   * start ribbons are the host surface's 2-jet across the port curve (the
   * ellipse, each column scaled from the centre by the loop's share when it
   * declares a shape) toward the curve's centre; then add, in one step, the
   * port curve's vertices on the host (its hole cycle), the rail's vertices on
   * the part (its rail cycle) and the band face with its two station-end
   * cycles, every segment naming the face across it. The band's chain and
   * surface join the realization's chains and surfaces.
   *
   * A broken premise restores the checkpoint and records one diagnostic under
   * the port's name; a foreign error restores it and propagates unchanged.
   *
   * One owner per seam, read between the columns as well as at them: the port
   * curve (`AutoMovieEngineConstructionPortCurve.curve`, the loop's ellipse
   * with its shares joined by the periodic cubic) is the host's seam, and the
   * rail field (one station, or the periodic cubic through `rails`) the part's.
   * The host's hole keeps the outside of that curve and maps a point inside it
   * to the band at its radial foot's clock; the band's face is the exact band
   * (`AutoMovieEngineConstructionPortBand`), whose start edge is the host on
   * that curve and whose end edge is the part on its rail, each with the side's
   * own cross 2-jet; the band's start and end cycles and the part's rail cycle
   * map across by the same curve and correspondence
   * (`IAutoMovieSolidCycle.IExact`). No second interpolation of either seam
   * exists. The column strip still admits the columns, finds their ribbon
   * factors and publishes its chain as the band's column record. A profiled
   * band is the exact band carried in by its profiles' displacement
   * (`AutoMovieEngineConstructionSplitBand.profiled`,
   * `AutoMovieEngineConstructionPortBand.carried`), laid along the exact band's
   * own normal, so it keeps the same seams and readers; its published chain is
   * the profiled column strip.
   */
  export function constructionPortRealize(
    node: IAutoMovieConstructionPort,
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    walk: (node: IAutoMovieConstructionNode) => void,
    report: (node: string, contract: string, detail: string) => void,
    prepared?: IAutoMovieConstructionState.ISnapshot,
  ): void {
    if (prepared === undefined) walk(node.host);
    const hostIndex: number | undefined = state.faces.get(node.hostFace);
    if (hostIndex === undefined || !state.chains.has(node.hostFace))
      return report(
        node.name,
        "host face",
        `the host face ${node.hostFace} was not realized`,
      );
    const snapshot: IAutoMovieConstructionState.ISnapshot =
      prepared ?? AutoMovieEngineConstructionState.snap(body, state);

    /*
     * Keep the diagnostic while discarding every post-checkpoint effect.
     */
    function fail(detail: string): void {
      report(node.name, "port", detail);
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
    }
    try {
      if (prepared === undefined) walk(node.part);
      const index: number | undefined = state.faces.get(node.partFace);
      const chain: IAutoMovieLoftChain | undefined = state.chains.get(
        node.partFace,
      );
      if (index === undefined || index < snapshot.faces || chain === undefined)
        return fail(`the part face ${node.partFace} was not realized`);
      const kind: "start" | "end" = node.partEnd === "bottom" ? "start" : "end";
      if (
        body.faces[index]!.cycles.some(
          (c: IAutoMovieSolidCycle.ICycle): boolean => c.kind === kind,
        )
      )
        return fail(
          `the part face ${node.partFace}'s ${node.partEnd} side is already cut away`,
        );
      const part: IAutoMovieSolidSurface = body.faces[index]!.surface;
      const into: 1 | -1 = node.partEnd === "bottom" ? 1 : -1;
      const end: number =
        chain.layers[node.partEnd === "bottom"
          ? 0
          : chain.layers.length - 1]!.y;
      const rail: number = end + into * node.rail * AutoMovieEngineConstructionViews.SCALE;

      // The rail's station at each part phase: one station, or the periodic cubic through the declared distances. The part's rail cycle,
      // the column strip and the exact band all read this one field.
      const railField: IAutoMovieConstructionPortField.IField =
        node.rails === undefined
          ? AutoMovieEngineConstructionPortField.constant(rail)
          : AutoMovieEngineConstructionPortField.periodic(
              node.rails.map(
                (x: number): number => end + into * x * AutoMovieEngineConstructionViews.SCALE,
              ),
            );
      const profile: ((psi: number) => number) | undefined =
        node.rails === undefined
          ? undefined
          : (psi: number): number => railField.at(psi)[0];
      function railAt(psi: number): number {
        return profile === undefined ? rail : profile(psi);
      }
      const [first, last]: [number, number] = part.domain ?? [
        chain.layers[0]!.y,
        chain.layers[chain.layers.length - 1]!.y,
      ];
      const reach: number[] =
        node.rails === undefined
          ? [rail]
          : Array.from(
              { length: 8 * node.rails.length },
              (_: unknown, j: number): number =>
                railAt((2 * Math.PI * j) / (8 * node.rails!.length)),
            );
      if (!reach.every((s: number): boolean => s > first && s < last))
        return fail(
          `the part face ${node.partFace}'s rail at stations ${Math.min(...reach)} to ${Math.max(...reach)} mm leaves its domain [${first}, ${last}] mm`,
        );

      // The port curve on the host's chart (station mm, phase rad) and its
      // chart direction toward the curve's centre, per unit of transverse.
      const host: IAutoMovieSolidSurface = body.faces[hostIndex]!.surface;
      const n: number = node.count;
      const turn: number = 2 * Math.PI;
      function clock(k: number): number {
        return (turn * k) / n;
      }
      // The port curve, the one owner of the host's seam: its columns are its samples, the host's hole reads it between them, and the
      // exact band's start edge is the host on it (`AutoMovieEngineConstructionPortCurve.curve`).
      const curveResult: ReturnType<
        typeof AutoMovieEngineConstructionPortCurve.curve
      > = AutoMovieEngineConstructionPortCurve.curve(node.loop, n, host.period);
      if (!curveResult.success) return fail(curveResult.reason);
      const portCurve: IAutoMovieConstructionPortCurve.ICurve = curveResult.value;
      const { addresses: chart, inward }: IAutoMovieConstructionPortCurve.ICurve =
        portCurve;
      const jets: IAutoMovieSolidSurface.IJet[] = chart.map(
        (c: [number, number]): IAutoMovieSolidSurface.IJet =>
          host.jet(c[0], c[1]),
      );
      const loop: AutoMovieVector3Tuple[] = jets.map(
        (j: IAutoMovieSolidSurface.IJet): AutoMovieVector3Tuple => [
          j.p[0],
          j.p[1],
          j.p[2],
        ],
      );
      function near(
        k: number,
        L: number,
      ): IAutoMovieResult<IAutoMovieBlendCrossJet> {
        const j: IAutoMovieSolidSurface.IJet = jets[k]!;
        const [du, dv]: [number, number] = inward[k]!;
        const speed: number = AutoMovieEngineSolidVector.norm(
          AutoMovieEngineSolidVector.combine([
            [du, j.u],
            [dv, j.v],
          ]),
        );
        if (speed <= 0)
          return {
            success: false,
            reason: `column ${k}: the host's chart direction into the port has no speed`,
          };
        return {
          success: true,
          value: AutoMovieEngineSolidRibbon.of(
            host,
            chart[k]![0],
            chart[k]![1],
            du,
            dv,
            L / speed,
          ),
        };
      }
      const outward: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
        AutoMovieEngineSolidVector.scale(
          AutoMovieEngineSolidVector.cross(jets[0]!.u, jets[0]!.v),
          host.orientation,
        ),
      );
      if (outward === null)
        return fail(
          "the host's tangent plane at the port's clock origin is degenerate",
        );
      const bandResult = AutoMovieEngineConstructionSplitBand.strip(
        node.band,
        loop,
        near,
        outward,
        {
          surface: part,
          station: rail,
          into,
          ...(profile === undefined ? {} : { along: profile }),
        },
        undefined,
        node.correspondence ?? "angle",
        node.ribbons ?? "common",
      );
      if (!bandResult.success)
        return fail(`band ${node.band}: ${bandResult.reason}`);
      const band = bandResult.value;

      // The band's face: the exact band on both seams (`AutoMovieEngineConstructionPortBand`), the column strip's own values joined round the
      // loop.
      const built: ReturnType<typeof AutoMovieEngineConstructionPortBand.create> =
        AutoMovieEngineConstructionPortBand.create({
          name: node.band,
          host,
          curve: portCurve,
          child: { surface: part, rail: railField, into },
          childPhases: band.childPhases,
          field: band.field,
          length: band.length,
          orientation: band.surface.orientation,
        });
      if (!built.success) return fail(`band ${node.band}: ${built.reason}`);
      const exact: IAutoMovieConstructionBandEdge = built.value;

      // A profiled band: the exact band carried in by the profiles' displacement, the profiled column strip less the plain one, its
      // cross sections laid along the exact band's normal. The seams and their readers stay the exact band's.
      const shapedResult =
        (node.profiles ?? []).length === 0
          ? null
          : AutoMovieEngineConstructionSplitBand.profiled(
              band,
              (node.profiles ?? []).map(
                (
                  p: IAutoMovieConstructionBandProfile,
                ): IAutoMovieConstructionBandProfile64 => ({
                  ...p,
                  knots: p.knots.map(
                    ([t, depth]: [number, number]): [number, number] => [
                      t,
                      depth * AutoMovieEngineConstructionViews.SCALE,
                    ],
                  ),
                }),
              ),
              exact.surface,
            );
      // A band without profiles has no profiled result to refuse.
      if (shapedResult !== null && !shapedResult.success)
        return fail(`band ${node.band}: ${shapedResult.reason}`);
      const shaped: IAutoMovieConstructionSplitBand.IProfiled | null =
        shapedResult === null ? null : shapedResult.value;
      const surface: IAutoMovieSolidSurface =
        shaped === null
          ? exact.surface
          : AutoMovieEngineConstructionPortBand.carried(
              exact.surface,
              shaped.surface,
              band.surface,
            );
      const stations: number[] = Array.from(
        { length: node.rows + 1 },
        (_: unknown, i: number): number =>
          i === node.rows ? band.length : (band.length * i) / node.rows,
      );
      const published: IAutoMovieLoftChain = {
        ...(shaped === null ? band.chain : shaped.chain),
        solid: { surface, stations },
      };

      // Shared vertices: the port curve on the host, the rail on the part.
      const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
      const hostOwner: number = AutoMovieEngineSolidMeshWrite.owner(mesh, host);
      const hole: number[] = chart.map(
        (c: [number, number], k: number): number =>
          AutoMovieEngineSolidMeshWrite.vertex(
            mesh,
            loop[k]!,
            hostOwner,
            c[0],
            c[1],
          ),
      );
      const partOwner: number = AutoMovieEngineSolidMeshWrite.owner(mesh, part);
      const ring: number[] = band.childPhases.map((psi: number): number =>
        AutoMovieEngineSolidMeshWrite.vertex(
          mesh,
          part.jet(railAt(psi), psi).p,
          partOwner,
          railAt(psi),
          psi,
        ),
      );
      const face: number =
        body.faces.push({
          surface,
          stations,
          phases: Array.from({ length: n }, (_: unknown, k: number): number =>
            clock(k),
          ),
          cycles: [],
        }) - 1;

      // The host's hole along the port curve: it keeps the outside of the curve itself between its vertices, and maps a point inside to
      // the band's start edge at the clock of its radial foot, where the band stands on the host's same point.
      body.faces[hostIndex]!.cycles.push({
        kind: "hole",
        vertices: hole,
        chart: chart.map((c: [number, number]): [number, number] => [
          c[0],
          c[1],
        ]),
        neighbours: hole.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
            face,
            from: [0, clock(k)],
            to: [0, clock(k + 1)],
          }),
        ),
        exact: {
          count: n,
          kept: (u: number, v: number): boolean => !portCurve.inside(u, v),
          across: (u: number, v: number): [number, number] => [
            0,
            portCurve.clock(u, v),
          ],
        },
      });

      // The band's two station-end cycles.
      const sign: number = Math.sign(
        band.childPhases[n - 1]! - band.childPhases[0]!,
      );
      body.faces[face]!.cycles.push(
        {
          kind: "start",
          vertices: hole.slice(),
          chart: hole.map((_: number, k: number): [number, number] => [
            0,
            clock(k),
          ]),
          neighbours: hole.map(
            (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
              face: hostIndex,
              from: chart[k]!,
              to: chart[(k + 1) % n]!,
            }),
          ),
          // Its station-0 line is already exact; a point before it maps to the host on the port curve at its own clock.
          exact: {
            count: n,
            across: (_: number, v: number): [number, number] =>
              portCurve.at(v).point,
          },
        },
        {
          kind: "end",
          vertices: ring.slice(),
          chart: ring.map((_: number, k: number): [number, number] => [
            band.length,
            clock(k),
          ]),
          neighbours: ring.map(
            (_: number, k: number): IAutoMovieSolidCycle.INeighbour => ({
              face: index,
              from: [railAt(band.childPhases[k]!), band.childPhases[k]!],
              to: [
                railAt(band.childPhases[(k + 1) % n]!),
                k + 1 < n
                  ? band.childPhases[k + 1]!
                  : band.childPhases[0]! + sign * turn,
              ],
            }),
          ),
          // Its station-L line is already exact; a point past it maps to the part's rail at the band's correspondence of its clock.
          exact: {
            count: n,
            across: (_: number, v: number): [number, number] => exact.rail(v),
          },
        },
      );

      // The part's rail cycle in increasing part phase.
      const rising: boolean = sign > 0;
      const order: number[] = Array.from(
        { length: n },
        (_: unknown, j: number): number => (rising ? j : n - 1 - j),
      );
      body.faces[index]!.cycles.push({
        kind,
        vertices: order.map((k: number): number => ring[k]!),
        chart: order.map((k: number): [number, number] => [
          railAt(band.childPhases[k]!),
          band.childPhases[k]!,
        ]),
        // A curved rail is the exact curve the band ends on between its columns (each column ends on it, `AutoMovieEngineConstructionSplitBand.strip`,
        // and the band's chain runs between them), so the part keeps the stations past that curve, not past the chords through the columns:
        // on f1's arm under its armpit band those chords stood up to 0.032 mm past the band's end mid-column, a strip of the arm that belonged
        // to neither face, and the slit cutter's host rail crossed the seam through it. A straight rail's chords are the rail itself.
        ...(profile === undefined ? {} : { along: railAt }),
        // A point past the rail maps to the band's end edge at the clock whose rail point stands at its phase.
        exact: {
          count: n,
          across: (_: number, v: number): [number, number] => [
            band.length,
            exact.clock(v),
          ],
        },
        neighbours: order.map(
          (k: number, j: number): IAutoMovieSolidCycle.INeighbour => {
            const next: number = order[(j + 1) % n]!;
            return {
              face,
              from: [band.length, clock(k)],
              to: [
                band.length,
                clock(next) + (j + 1 === n ? (rising ? turn : -turn) : 0),
              ],
            };
          },
        ),
      });
      if (node.recess === true)
        for (const cavity of body.faces.slice(snapshot.faces, face))
          cavity.inverted = cavity.inverted !== true;
      state.faces.set(node.band, face);
      state.chains.set(node.band, published);
      state.chainList.push(published);
      state.chainSurfaces.push(surface);
    } catch (error: unknown) {
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
      if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
      report(node.name, "port", error.message);
    }
  }

  /**
   * Resolve one pure profile leaf to its actual invocation-owned original
   * family.
   *
   * A detached declaration is compared structurally without property-order or
   * object-identity assumptions. Actual curve/frame functions then prepare the
   * retained atlas, physical2 grids and shared mesh boundaries once. Initial
   * source/preparation failures become a named leaf diagnostic, matching source
   * leaf admission; appended body/list changes roll back to the same
   * checkpoint. Exceptions from later retained readers keep their existing
   * operator policy.
   */
  export function constructionProfileRealize(
    node: IAutoMovieConstructionProfileRealize.INode,
    context: ReadonlyMap<string, IAutoMovieConstructionProfileSource> | undefined,
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    tolerance: number,
  ): void {
    const snapshot: IAutoMovieConstructionState.ISnapshot =
      AutoMovieEngineConstructionState.snap(body, state);
    try {
      const source: IAutoMovieConstructionProfileSource | undefined =
        context?.get(node.name);
      const { type: _type, ...definition }: typeof node = node;
      if (source === undefined || !equal(definition, source.definition))
        throw new Error(
          "The invocation has no matching complete original profile declaration.",
        );
      const prepared: IAutoMoviePreparedConstructionProfile.IPrepared =
        AutoMovieEngineConstructionProfile.create(source);
      const ends: IAutoMovieConstructionProfileBody.IEnd[] =
        AutoMovieEngineConstructionProfileBody.append(
          body,
          prepared,
          tolerance,
        );
      for (let index: number = snapshot.faces; index < body.faces.length; index++)
        state.faces.set(body.faces[index]!.surface.name, index);
      (state.profiles ??= []).push(prepared);
      (state.profileEnds ??= []).push(...ends);
    } catch (error: unknown) {
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
      state.diagnostics.push({
        node: node.name,
        contract: "profile source",
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  /**
   * Close actual collapsed profile tips through the drawn source boundary.
   *
   * Every ring arc must still occur in its own face's actual open mesh record,
   * and every tip address must remain in the analytic kept region. A complete
   * removed tip stays absent; a cutting loop meeting the original cap strip or
   * a partial or missing original ring is diagnosed without a replacement fan.
   * The actual tip Point0 requires no physical2.
   */
  export function constructionProfileSkin(
    body: IAutoMovieSolidBody.IBody,
    ends: readonly IAutoMovieConstructionProfileBody.IEnd[],
    open: readonly (readonly IAutoMovieSolidMesh.IOpen[])[],
    report: (node: string, contract: string, detail: string) => void,
  ): void {
    if (ends.length === 0) return;
    const pairs: Set<string>[] = open.map(
      (list: readonly IAutoMovieSolidMesh.IOpen[]): Set<string> => {
        const edges: Set<string> = new Set();
        for (const boundary of list)
          for (let k: number = 0; k < boundary.vertices.length; k++)
            edges.add(
              AutoMovieEngineSolidMeshConstraints.pairKey(
                boundary.vertices[k]!,
                boundary.vertices[(k + 1) % boundary.vertices.length]!,
              ),
            );
        return edges;
      },
    );
    for (const end of ends) {
      const first: number = Math.min(end.station, end.regular);
      const last: number = Math.max(end.station, end.regular);
      const faces: Set<number> = new Set(
        end.checks.map((arc: (typeof end.checks)[number]): number => arc.face),
      );
      if (
        [...faces].some((face: number): boolean =>
          body.faces[face]!.cycles.some(
            (cut: (typeof body.faces)[number]["cycles"][number]): boolean =>
              cut.chart.some(
                (p: [number, number], i: number): boolean =>
                  Math.min(p[0], cut.chart[(i + 1) % cut.chart.length]![0]) <=
                    last &&
                  Math.max(p[0], cut.chart[(i + 1) % cut.chart.length]![0]) >=
                    first,
              ),
          ),
        )
      ) {
        report(
          end.surface.name,
          "profile pole",
          "An actual cutting loop meets the original collapsed-cap strip; a trimmed cap patch is not supported.",
        );
        continue;
      }
      const kept: boolean[] = end.checks.map(
        (arc: (typeof end.checks)[number]): boolean =>
          AutoMovieEngineSolidBodyMerge.kept(
            body.faces[arc.face]!,
            end.station,
            arc.phase,
          ),
      );
      if (kept.every((value: boolean): boolean => !value)) continue;
      if (
        !kept.every(Boolean) ||
        end.checks.some(
          (arc: (typeof end.checks)[number]): boolean =>
            !pairs[arc.face]?.has(
              AutoMovieEngineSolidMeshConstraints.pairKey(arc.from, arc.to),
            ),
        )
      ) {
        report(
          end.surface.name,
          "profile pole",
          "The actual collapsed tip has no complete retained source ring in the drawn faces.",
        );
        continue;
      }
      const owner: number = AutoMovieEngineSolidMeshWrite.owner(
        body.mesh,
        end.surface,
      );
      const apex: number = AutoMovieEngineSolidMeshWrite.vertex(
        body.mesh,
        end.surface.point!(end.station, 0),
        owner,
        end.station,
        0,
      );
      const triangles: [number, number, number][] = end.vertices.map(
        (id: number, k: number): [number, number, number] => [
          id,
          end.vertices[(k + 1) % end.vertices.length]!,
          apex,
        ],
      );
      AutoMovieEngineSolidMeshTessellate.close(
        body.mesh,
        triangles,
        end.surface,
        false,
      );
    }
  }

  /**
   * Exact world chart of one original interval, retained or in its actual
   * neighborhood.
   *
   * The default physical domain is the loop's retained metre interval converted
   * once to kernel mm. An explicit domain reads the same original curve/plane
   * on their actual supported neighborhood; it extends no function by fitting
   * or Taylor data. A complete periodic original permits its actual phase
   * aliases. Other piece charts retain their bounded normalized interval.
   */
  export function constructionProfileSurface(
    source: IAutoMovieConstructionProfileSource,
    family: string,
    loop: IAutoMovieConstructionProfileLoop,
    piece: IAutoMovieConstructionProfilePiece,
    curve: IAutoMovieConstructionProfileSource.ICurve,
    originalDomain?: readonly [number, number],
  ): IAutoMovieSolidSurface {
    const domain: [number, number] =
      originalDomain === undefined
        ? [1000 * loop.domain[0], 1000 * loop.domain[1]]
        : [...originalDomain];
    const period: number | undefined =
      originalDomain === undefined
        ? AutoMovieEngineConstructionProfileTopology.period(loop, piece, curve)
        : curve.period === undefined
          ? undefined
          : curve.period / (piece.clock[1] - piece.clock[0]);
    // The upper bound detects overflow of this code's own period quotient, not
    // an invalid input.
    if (period !== undefined && (period <= 0 || period === Infinity))
      AutoMovieEngineLoftAdmissionError.refuse(
        "Original profile period is not representable in this piece clock.",
      );
    const factor: number = piece.direction * (piece.clock[1] - piece.clock[0]);
    function clock(station: number, phase: number): number {
      const value: number =
        piece.clock[piece.direction === 1 ? 0 : 1] + factor * phase;
      const outside: boolean =
        originalDomain === undefined
          ? period === undefined && (phase < 0 || phase > 1)
          : curve.period === undefined &&
            (value < curve.clock[0] || value > curve.clock[1]);
      if (station < domain[0] || station > domain[1] || outside)
        AutoMovieEngineLoftAdmissionError.refuse(
          `Original piece ${piece.id} query is outside its actual chart.`,
        );
      return value;
    }
    return {
      name: `${family}/${piece.id}`,
      domain,
      period,
      orientation: loop.surfaceOrientation ?? 1,
      point: (station: number, phase: number): [number, number, number] => {
        const local: AutoMovieVector2Tuple = curve.point(
          station,
          clock(station, phase),
        );
        const frame: IAutoMovieLoftSectionFrame = source.plane.axis.at(station);
        const point: [number, number, number] = [0, 1, 2].map(
          (k: number): number =>
            frame.origin[k]! + local[0] * frame.u[k]! + local[1] * frame.v[k]!,
        ) as [number, number, number];
        // Detects overflow of this code's own placement, not an invalid input.
        if (point.some(AutoMovieEngineMath.overflowsBinary64))
          AutoMovieEngineLoftAdmissionError.refuse(
            `Original piece ${piece.id} point is not representable in world millimetres.`,
          );
        return point;
      },
      jet: (station: number, phase: number): IAutoMovieSolidSurface.IJet => {
        const local: IAutoMovieConstructionProfileSource.IJet | null =
          curve.jet(station, clock(station, phase));
        if (local === null)
          AutoMovieEngineLoftAdmissionError.refuse(
            `Original piece ${piece.id} has unavailable physical total2.`,
          );
        const frame: ReturnType<NonNullable<typeof source.plane.axis.jet>> =
          source.plane.axis.jet?.(station) ?? null;
        if (frame === null)
          AutoMovieEngineLoftAdmissionError.refuse(
            "Original profile requires actual complete plane2.",
          );
        const rows: number[][] = [
          frame!.value,
          frame!.first,
          frame!.second,
        ].map(frameRow);
        const scaled: IAutoMovieConstructionProfileSource.IJet = {
          ...local!,
          t: constructionProfileSurfaceScale(local!.t, factor),
          st: constructionProfileSurfaceScale(local!.st, factor),
          tt: constructionProfileSurfaceScale(local!.tt, factor * factor),
        };
        const world: IAutoMovieLoftWorldJetWorld = loftWorldJet(scaled, rows);
        const normal: number[] = [
          world.s[1] * world.t[2] - world.s[2] * world.t[1],
          world.s[2] * world.t[0] - world.s[0] * world.t[2],
          world.s[0] * world.t[1] - world.s[1] * world.t[0],
        ];
        const size: number = Math.hypot(...normal);
        if (size === 0)
          AutoMovieEngineLoftAdmissionError.refuse(
            `Original piece ${piece.id} has no regular world chart at this query.`,
          );
        return {
          p: world.p,
          u: world.s,
          v: world.t,
          uu: world.ss,
          uv: world.st,
          vv: world.tt,
        };
      },
    };
  }

  /**
   * Realize a split (`IAutoMovieConstructionSplit`): the host's open end
   * divided by the seam chord into both children's loops, each spanned to its
   * child's rail by a band (`AutoMovieEngineConstructionSplitBand`), all
   * sharing their boundary vertices.
   *
   * Steps: walk the host and admit its end (realized, no pole there, not
   * already cut); take the checkpoint; build the curved seam once when a
   * profile is declared (`AutoMovieEngineConstructionSplitSeam`, refused with
   * the split's diagnostic before either child is lofted); walk both children
   * and admit each face and rail (realized after the checkpoint, the rail
   * inside its domain, the rail's side not already cut); build both bands; then
   * add to the body, in one step, the ring vertices on the host's end (both
   * arcs, the seam's two corners shared), the chord's inner vertices (evaluated
   * on band 0, shared by band 1), each child's rail vertices, both band faces
   * with their two station-end cycles, the host's end cycle and each child's
   * rail cycle, every segment naming the face across it. The bands' chains and
   * surfaces join the realization's chains and surfaces, so every consumer of a
   * chain (the skin, a later join or trim naming a band) reads them as any
   * face.
   *
   * A broken premise restores the checkpoint and records one diagnostic under
   * the split's name: both children, both bands and the host's end stand as
   * they were, since one child alone would leave the shared chord open. A
   * foreign error restores the checkpoint and propagates unchanged.
   */
  export function constructionSplitRealize(
    node: IAutoMovieConstructionSplit,
    body: IAutoMovieSolidBody.IBody,
    state: IAutoMovieConstructionState.IState,
    walk: (node: IAutoMovieConstructionNode) => void,
    report: (node: string, contract: string, detail: string) => void,
  ): void {
    if ((node.outer ?? []).length > 0)
      return fan(node, body, state, walk, report);
    walk(node.host);
    const hostIndex: number | undefined = state.faces.get(node.hostFace);
    const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
      node.hostFace,
    );
    if (hostIndex === undefined || hostChain === undefined)
      return report(
        node.name,
        "host face",
        `the host face ${node.hostFace} was not realized`,
      );
    const hostKind: "start" | "end" = node.hostEnd === "bottom"
      ? "start"
      : "end";
    if (
      node.hostCut === undefined &&
      AutoMovieEngineLoftChain.closed(hostChain, node.hostEnd)
    )
      return report(
        node.name,
        "split end",
        `the host face's ${node.hostEnd} end closes in a pole`,
      );
    if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
      return report(
        node.name,
        "split end",
        `the host face's ${node.hostEnd} end is already cut away or shared`,
      );
    const snapshot: IAutoMovieConstructionState.ISnapshot =
      AutoMovieEngineConstructionState.snap(body, state);

    /*
     * Keep the diagnostic while discarding every post-checkpoint effect.
     */
    function fail(detail: string): void {
      report(node.name, "split", detail);
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
    }
    try {
      const n: number = node.count;
      const m: number = n / 2;
      const turn: number = 2 * Math.PI;
      function clock(k: number): number {
        return (turn * k) / n;
      }
      const hostFace: IAutoMovieSolidBody.IFace = body.faces[hostIndex]!;
      const nativeHost: IAutoMovieSolidSurface = hostFace.surface;
      const hostInto: 1 | -1 = node.hostEnd === "bottom" ? -1 : 1;

      // The end section's normal out of the host: the stations advance along
      // `v x u` of a section's frame (`AutoMovieEngineLoftFrame`), so the outward
      // normal at the last station is `v x u` and at the first its negative.
      const layer: IAutoMovieLoftChain.ILayer =
        hostChain.layers[
          node.hostEnd === "bottom" ? 0 : hostChain.layers.length - 1
        ]!;
      const frame: IAutoMovieLoftSectionFrame =
        layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y);
      const endNormal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
        AutoMovieEngineSolidVector.scale(
          AutoMovieEngineSolidVector.cross(frame.v, frame.u),
          hostInto,
        ),
      );
      const hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null =
        AutoMovieEngineConstructionSplitCompose.basis(frame, hostInto);
      const cutResult: IAutoMovieResult<AutoMovieConstructionSplitHost.IBoundary> | undefined =
        node.hostCut === undefined
          ? undefined
          : AutoMovieConstructionSplitHost.create(
              node.hostCut,
              hostFace,
              hostChain,
              hostBasis,
              hostInto,
              n,
            );
      if (cutResult !== undefined && !cutResult.success)
        return fail(`host cut: ${cutResult.reason}`);
      const cut: AutoMovieConstructionSplitHost.IBoundary | undefined = cutResult?.value;
      const normal: AutoMovieVector3Tuple | null = cut?.normal ?? endNormal;
      if (normal === null) return fail("the host's end section has no plane");
      const host: IAutoMovieSolidSurface = cut?.surface ?? nativeHost;
      const hostStation: number =
        cut === undefined
          ? AutoMovieEngineLoftChain.station(hostChain, node.hostEnd)
          : 0;
      const hostAt: (phi: number) => number =
        cut?.at ?? ((): number => hostStation);

      // A composed end: the children are lofted first, and the forks, the seam plane's bisector and both rails follow from their skins.
      let admitted: IFace[] | undefined;
      let derived: IAutoMovieConstructionSplitCompose.IDerived | undefined;
      if (node.compose !== undefined) {
        const made = admit(node, body, state, snapshot, walk);
        if (!made.success) return fail(made.reason);
        admitted = made.value;
        const composed = compose(
          node,
          node.compose,
          host,
          hostStation,
          hostBasis,
          made.value,
        );
        if (!composed.success) return fail(`compose: ${composed.reason}`);
        derived = composed.value;
      }

      // The curved seam, built once from the host so both bands read one curve.
      const [a, b]: [number, number] = derived?.seams[0] ?? [
        node.seam.startPhaseRad,
        node.seam.endPhaseRad,
      ];
      const heading: AutoMovieVector3Tuple | undefined =
        node.profile?.heading ?? derived?.headings[0];
      const matchForks: boolean =
        node.profile !== undefined &&
        node.compose === undefined &&
        node.hostCut !== undefined &&
        !("plane" in node.hostCut);
      let seam: IConstructionSplitRealizeSeam | undefined;
      if (node.profile !== undefined || derived !== undefined) {
        const S: number = AutoMovieEngineConstructionViews.SCALE;
        const made: ReturnType<
          typeof AutoMovieEngineConstructionSplitSeam.create
        > = AutoMovieEngineConstructionSplitSeam.create(
          {
            host,
            station: hostStation,
            into: hostInto,
            seam: { startPhaseRad: a, endPhaseRad: b },
            normal,
            // A composed end's seam is its children's valley (`IAutoMovieConstructionSplitCompose.IDerived.valleys`), already in mm.
            knots:
              derived !== undefined
                ? derived.valleys[0]!.map(profileKnotFromValley)
                : (node.profile?.knots ?? []).map(
                    ({
                      alongM,
                      depthM,
                    }: IAutoMovieConstructionSplit.IProfileKnot): IAutoMovieConstructionSplitSeam.IProfileKnotMm => ({
                      alongMm: alongM * S,
                      depthMm: depthM * S,
                    }),
                  ),
            ...(heading === undefined ? {} : { heading }),
          },
          matchForks,
        );
        if (!made.success) return fail(`seam: ${made.reason}`);
        seam = { curve: made.value, corner: node.profile?.corner ?? 0 };
      }
      let exactSeam: IAutoMovieConstructionSplitSeam.ISeam | undefined =
        seam?.curve;
      if (cut !== undefined && exactSeam === undefined) {
        const straight: IAutoMovieResult<IAutoMovieConstructionSplitSeam.ISeam> =
          AutoMovieEngineConstructionSplitSeam.straight({
            host,
            station: hostStation,
            seam: { startPhaseRad: a, endPhaseRad: b },
            normal,
          });
        if (!straight.success) return fail(`seam: ${straight.reason}`);
        exactSeam = straight.value;
      }

      const forkSkin =
        matchForks && exactSeam !== undefined
          ? prepareSplitForkSkin(
              host,
              hostStation,
              hostInto === 1 ? -1 : 1,
              [a, b],
              exactSeam,
            )
          : undefined;

      // The children, once the host's end and seam are admitted (a refused
      // seam lofts neither child).
      if (admitted === undefined) {
        const made = admit(node, body, state, snapshot, walk);
        if (!made.success) return fail(made.reason);
        admitted = made.value;
      }

      // Each child's face and rail, then its band.
      const children: IConstructionSplitRealizeChildrenItem[] = [];
      for (let i: number = 0; i < 2; ++i) {
        const child: IAutoMovieConstructionSplit.IChild = node.children[i]!;
        const { index, surface, into, kind }: IFace = admitted[i]!;
        const read = railOf(
          child,
          admitted[i]!,
          derived?.cuts[i],
          hostBasis,
          n,
        );
        if (!read.success) return fail(read.reason);
        const rail: IRail = read.value;
        const bandResult = AutoMovieEngineConstructionSplitBand.create({
          name: child.band,
          host: { surface: host, station: hostStation, into: hostInto },
          arc: i === 0 ? [a, b] : [b, a + turn],
          normal,
          child: {
            surface,
            station: rail.station,
            into,
            ...(rail.cut === undefined ? {} : { along: rail.at }),
          },
          count: n,
          crease: child.crease,
          ...(child.correspondence === undefined
            ? {}
            : { correspondence: child.correspondence }),
          ...(seam === undefined ? {} : { seam }),
        });
        if (!bandResult.success)
          return fail(`band ${child.band}: ${bandResult.reason}`);
        const band = bandResult.value;
        // A composed end's band reads its loop from its owners between columns too: the host's ring on the arc, the shared seam on the chord.
        const exactLoop =
          (derived !== undefined || cut !== undefined) && exactSeam !== undefined
            ? chordLoop(
                host,
                hostStation,
                i === 0 ? [a, b] : [b, a + turn],
                exactSeam,
              )
            : undefined;
        const edgeResult = rail.cut === undefined && cut === undefined
          ? undefined
          : AutoMovieEngineConstructionSplitEdge.carried(
              band.surface,
              band.length,
              surface,
              railJet(rail),
              band.childPhases,
              exactLoop?.at,
            );
        // Without a rail or host cut there is no exact edge to refuse.
        if (edgeResult !== undefined && !edgeResult.success)
          return fail(`band ${child.band}: ${edgeResult.reason}`);
        const edge: IAutoMovieConstructionBandEdge | undefined =
          edgeResult === undefined ? undefined : edgeResult.value;
        const rounded: IAutoMovieSolidSurface =
          edge !== undefined && exactLoop !== undefined
            ? roundSplitBandForks(edge.surface, band.length, exactLoop.forks)
            : (edge?.surface ?? band.surface);
        children.push({
          index,
          surface,
          rail,
          kind,
          band,
          face: forkSkin?.carry(rounded, band.length, i === 1) ?? rounded,
          edge,
        });
      }

      // Shared vertices: each arc's ring points before its end corner, the
      // chord's inner points on band 0, each child's rail points.
      const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
      const hostOwner: number = AutoMovieEngineSolidMeshWrite.owner(
        mesh,
        nativeHost,
      );
      const ring: number[][] = children.map(
        (c: (typeof children)[number]): number[] =>
          c.band.hostPhases.slice(0, m).map((phi: number): number => {
            const station: number = hostAt(phi);
            return AutoMovieEngineSolidMeshWrite.vertex(
              mesh,
              nativeHost.jet(station, phi).p,
              hostOwner,
              station,
              phi,
            );
          }),
      );
      const zero: (typeof children)[number] = children[0]!;
      const chordFace: IAutoMovieSolidSurface =
        cut === undefined ? zero.band.surface : zero.face;
      const zeroOwner: number = AutoMovieEngineSolidMeshWrite.owner(
        mesh,
        chordFace,
      );
      const chord: Map<number, number> = new Map();
      for (let k: number = m + 1; k < n; ++k)
        chord.set(
          k,
          AutoMovieEngineSolidMeshWrite.vertex(
            mesh,
            chordFace.jet(0, clock(k)).p,
            zeroOwner,
            0,
            clock(k),
          ),
        );

      // Each band's loop: its arc (its end corner is the other arc's start),
      // then the chord (band 1 reads band 0's chord point `3 n/2 - k`).
      const loops: number[][] = children.map(
        (_: (typeof children)[number], i: number): number[] =>
          Array.from({ length: n }, (__: unknown, k: number): number =>
            k < m
              ? ring[i]![k]!
              : k === m
                ? ring[1 - i]![0]!
                : chord.get(i === 0 ? k : 3 * m - k)!,
          ),
      );
      const rails: number[][] = children.map(
        (c: (typeof children)[number]): number[] => {
          const owner: number = AutoMovieEngineSolidMeshWrite.owner(
            mesh,
            c.surface,
          );
          return c.band.childPhases.map((psi: number): number =>
            AutoMovieEngineSolidMeshWrite.vertex(
              mesh,
              c.surface.jet(c.rail.at(psi), psi).p,
              owner,
              c.rail.at(psi),
              psi,
            ),
          );
        },
      );

      // The band faces.
      const faces: number[] = children.map(
        (c: (typeof children)[number]): number =>
          body.faces.push({
            surface: c.face,
            stations: Array.from(
              { length: node.rows + 1 },
              (_: unknown, i: number): number =>
                i === node.rows
                  ? c.band.length
                  : (c.band.length * i) / node.rows,
            ),
            phases: Array.from({ length: n }, (_: unknown, k: number): number =>
              clock(k),
            ),
            cycles: [],
          }) - 1,
      );

      // The host's end cycle: arc 0 then arc 1, increasing host phase.
      const hostPhase: number[] = [
        ...children[0]!.band.hostPhases.slice(0, m),
        ...children[1]!.band.hostPhases.slice(0, m),
      ];
      const hostVertices: number[] = [...ring[0]!, ...ring[1]!];
      const parentCycle: IAutoMovieSolidCycle.ICycle = {
        kind: hostKind,
        vertices: hostVertices,
        chart: hostPhase.map((phi: number): [number, number] => [
          hostAt(phi),
          phi,
        ]),
        neighbours: hostVertices.map(
          (_: number, h: number): IAutoMovieSolidCycle.INeighbour => {
            const i: number = h < m ? 0 : 1;
            const k: number = h - i * m;
            return {
              face: faces[i]!,
              from: [0, clock(k)],
              to: [0, clock(k + 1)],
            };
          },
        ),
      };
      hostFace.cycles.push(
        cut === undefined
          ? parentCycle
          : AutoMovieConstructionSplitHost.parentCycle(parentCycle, cut),
      );

      children.forEach((c: (typeof children)[number], i: number): void => {
        const other: number = 1 - i;
        const loop: number[] = loops[i]!;
        const start: IAutoMovieSolidCycle.ICycle = {
          kind: "start",
          vertices: loop,
          chart: loop.map((_: number, k: number): [number, number] => [
            0,
            clock(k),
          ]),
          neighbours: loop.map(
            (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
              if (k < m)
                return {
                  face: hostIndex,
                  from: [hostAt(c.band.hostPhases[k]!), c.band.hostPhases[k]!],
                  to: [
                    hostAt(c.band.hostPhases[k + 1]!),
                    c.band.hostPhases[k + 1]!,
                  ],
                };
              // On the chord: the other band's same point, `3 n/2 - k`, and its next one back.
              const across: number = clock(3 * m - k);
              return {
                face: faces[other]!,
                from: [0, across],
                to: [0, across - turn / n],
              };
            },
          ),
        };
        body.faces[faces[i]!]!.cycles.push(
          cut === undefined ? start : AutoMovieConstructionSplitHost.bandCycle(start, hostIndex, cut),
          bandRailCycle(c, rails[i]!, n, clock, turn),
        );

        const chain: IAutoMovieLoftChain =
          c.face === c.band.surface
            ? c.band.chain
            : {
                ...c.band.chain,
                solid: { surface: c.face, stations: body.faces[faces[i]!]!.stations },
              };
        publishChildRail(
          body,
          state,
          node.children[i]!.band,
          faces[i]!,
          { ...c, band: { ...c.band, chain } },
          rails[i]!,
          n,
          clock,
          turn,
        );
      });
    } catch (error: unknown) {
      AutoMovieEngineConstructionState.restore(body, state, snapshot);
      if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
      report(node.name, "split", error.message);
    }
  }

  /**
   * Read an original positive section's world total2 without first lofting it.
   *
   * Source and axis must belong to the same immutable original part. The axis's
   * physical jet must differentiate its at map in this same station coordinate.
   * This reads no chain, fitted frame, lift, relief or Cartesian Taylor
   * extension. A finite jet is not a regularity, outward-orientation or
   * owned-domain proof. Closed-pole/source failures and absent axis2 return a
   * failure naming the refused premise. Exceptions from the actual axis
   * callback or its returned getters keep their identity.
   */
  export function loftViewWorldJet(
    source: IAutoMovieLoftViewSource.ISource,
    axis: IAutoMovieAxis,
    station: number,
    phase: number,
  ): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
    return originalViewJet.at(source, axis, station, phase);
  }

  /**
   * Apply the existing frame product rule to a complete local total2.
   *
   * The caller supplies all six local pairs and three complete nine-number
   * frame rows: origin/u/v value, first and second station derivatives. Station
   * derivatives share physical millimetres; phase units stay with the caller's
   * original or exactly mapped clock. Missing input is not zero. Input getters
   * and malformed-array exceptions propagate; a computed world reading that
   * overflows raises the existing numeric admission error.
   */
  export function loftWorldJet(
    local: IAutoMovieLoftWorldJetLocal,
    f: number[][],
  ): IAutoMovieLoftWorldJetWorld {
    const [f0, f1, f2] = f as [number[], number[], number[]];
    const o: AutoMovieVector3Tuple[] = [
      [f0[0]!, f0[1]!, f0[2]!],
      [f1[0]!, f1[1]!, f1[2]!],
      [f2[0]!, f2[1]!, f2[2]!],
    ];
    const U: AutoMovieVector3Tuple[] = [
      [f0[3]!, f0[4]!, f0[5]!],
      [f1[3]!, f1[4]!, f1[5]!],
      [f2[3]!, f2[4]!, f2[5]!],
    ];
    const W: AutoMovieVector3Tuple[] = [
      [f0[6]!, f0[7]!, f0[8]!],
      [f1[6]!, f1[7]!, f1[8]!],
      [f2[6]!, f2[7]!, f2[8]!],
    ];
    const p: AutoMovieVector3Tuple = [0, 0, 0];
    const ds: AutoMovieVector3Tuple = [0, 0, 0];
    const dt: AutoMovieVector3Tuple = [0, 0, 0];
    const dss: AutoMovieVector3Tuple = [0, 0, 0];
    const dst: AutoMovieVector3Tuple = [0, 0, 0];
    const dtt: AutoMovieVector3Tuple = [0, 0, 0];
    for (let k: number = 0; k < 3; k++) {
      const u0: number = U[0]![k]!;
      const u1: number = U[1]![k]!;
      const u2: number = U[2]![k]!;
      const w0: number = W[0]![k]!;
      const w1: number = W[1]![k]!;
      const w2: number = W[2]![k]!;
      p[k] = total(o[0]![k]!, times(u0, local.p[0]), times(w0, local.p[1]));
      ds[k] = total(
        o[1]![k]!,
        times(u0, local.s[0]),
        times(u1, local.p[0]),
        times(w0, local.s[1]),
        times(w1, local.p[1]),
      );
      dt[k] = total(times(u0, local.t[0]), times(w0, local.t[1]));
      dss[k] = total(
        o[2]![k]!,
        times(u0, local.ss[0]),
        times(times(2, u1), local.s[0]),
        times(u2, local.p[0]),
        times(w0, local.ss[1]),
        times(times(2, w1), local.s[1]),
        times(w2, local.p[1]),
      );
      dst[k] = total(
        times(u0, local.st[0]),
        times(u1, local.t[0]),
        times(w0, local.st[1]),
        times(w1, local.t[1]),
      );
      dtt[k] = total(times(u0, local.tt[0]), times(w0, local.tt[1]));
    }
    const out: IAutoMovieLoftWorldJetWorld = {
      p,
      s: ds,
      t: dt,
      ss: dss,
      st: dst,
      tt: dtt,
    };
    return out;
  }

  /**
   * Read a feasible Newton host trial, using declared atlas adjacency at a
   * closed chart boundary.
   *
   * The atlas maps an exterior proposal to the nearest shared boundary's foot
   * in its neighbour. That is only a numerical initialization: the meeting
   * solver must evaluate its actual residual there and accept descent before
   * changing faces. No exterior source value or imagined continuation is read.
   * An optional internal observation records only the guard already executed;
   * it cannot change a trial, crossing budget or query sequence.
   */
  export function solidTraceTrial(
    host: IAutoMovieSolidAtlas,
    face: number,
    u: number,
    v: number,
    canCross: boolean,
    observation?: AutoMovieEngineSolidTraceSolve.IObservation,
  ): IAutoMovieSolidTraceTrialTrial | null {
    if (observation !== undefined) observation.trial = null;
    const current: IAutoMovieSolidSurface | undefined = host.faces[face];
    if (current === undefined)
      return AutoMovieSolidTraceObservation.reject(observation, "invalid-host-chart", [u, v], face);
    if (AutoMovieEngineSolidDomain.contains(current, u)) {
      const jet: IAutoMovieSolidSurface.IJet | null =
        AutoMovieEngineSolidDomain.jet(current, u, v);
      return jet === null
        ? AutoMovieSolidTraceObservation.reject(
            observation,
            "host-jet-unavailable",
            [u, v],
            face,
          )
        : { face, u, v, crossed: false, jet };
    }
    if (!canCross)
      return AutoMovieSolidTraceObservation.reject(
        observation,
        "host-crossing-budget",
        [u, v],
        face,
      );
    const next: ReturnType<IAutoMovieSolidAtlas["across"]> = host.across(
      face,
      u,
      v,
    );
    if (next === null)
      return AutoMovieSolidTraceObservation.reject(observation, "host-open-boundary", [u, v], face);
    const surface: IAutoMovieSolidSurface | undefined = host.faces[next.face];
    if (surface === undefined)
      return AutoMovieSolidTraceObservation.reject(
        observation,
        "host-receiver-unavailable",
        [next.u, next.v],
        next.face,
      );
    const jet: IAutoMovieSolidSurface.IJet | null =
      AutoMovieEngineSolidDomain.jet(surface, next.u, next.v);
    return jet === null
      ? AutoMovieSolidTraceObservation.reject(
          observation,
          "host-jet-unavailable",
          [next.u, next.v],
          next.face,
        )
      : { ...next, crossed: true, jet };
  }

  /**
   * Enclose the existing Hermite reader's first derivative on its knot span.
   *
   * The immutable preparation is the existing owner's actual binary64 xs, first
   * knot derivatives and quintic increment coefficients. Derivative units are
   * per selected source parameter, not a normalized station or world speed.
   * Negative bounds are valid; a consumer requiring positivity checks lower>0.
   *
   * Each real degree-four derivative numerator is converted to Bernstein form
   * with outward arithmetic. Its convex hull bounds every rounded local t in
   * [0,1]: monotonic subtraction/division keeps the reader's t in that
   * interval. The actual span h=xs[i+1]-xs[i] and every literal knot derivative
   * are included.
   *
   * The literal reader contains thirteen arithmetic operations after t is
   * known, including the left-associated (t_5)_c5 term. With u=EPSILON/2,
   * eta=MIN_VALUE, Q=sum(j_abs(cj),j=1..5), its additional error is bounded by
   * gamma13_Q/h + eta*((11+abs(c5))/h+1)/(1-13u). Eleven predivide errors have
   * downstream weight at most 1/h; the t*5 error has weight abs(c5)/h, and the
   * final division has weight one. This is separate from outward coefficient
   * conversion. The inflated prefix magnitude must also be finite, so an
   * overflowing proof returns a named refusal.
   *
   * This is a sufficient enclosure, not exact extrema or universal finite-input
   * support. It changes no evaluator, parameter, coefficient or input array.
   *
   * @param curve Immutable preparation produced by the existing Hermite owner.
   * @returns Finite lower/upper derivative bounds, or a named
   *   invalid/unrepresentable-proof refusal.
   */
  export function viewHermiteDerivativeRange(
    curve: IAutoMovieViewHermite.ICurve,
  ): IAutoMovieResult<readonly [number, number]> {
    let stage: string = "input";
    try {
      const n: number = curve.xs.length;
      if (
        n < 2 ||
        curve.first.length !== n ||
        curve.coefficients.length !== n - 1
      )
        throw new Error("inconsistent source dimensions");
      let lower: number = Infinity;
      let upper: number = -Infinity;
      for (const first of curve.first) {
        lower = Math.min(lower, first);
        upper = Math.max(upper, first);
      }
      const u: number = Number.EPSILON / 2;
      const denominator: number = 1 - 13 * u;
      const gamma: Interval = divide(
        viewHermiteDerivativeRangePoint(13 * u),
        denominator,
      );
      for (let i: number = 0; i + 1 < n; i++) {
        stage = "span " + i;
        const h: number = curve.xs[i + 1]! - curve.xs[i]!;
        if (h <= 0) throw new Error("source interval is not positive");
        const c: readonly number[] = curve.coefficients[i]!;
        if (c.length !== 5)
          throw new Error("quintic coefficients are not complete");
        const d: Interval[] = [
          viewHermiteDerivativeRangePoint(c[0]!),
          multiply(
            viewHermiteDerivativeRangePoint(2),
            viewHermiteDerivativeRangePoint(c[1]!),
          ),
          multiply(
            viewHermiteDerivativeRangePoint(3),
            viewHermiteDerivativeRangePoint(c[2]!),
          ),
          multiply(
            viewHermiteDerivativeRangePoint(4),
            viewHermiteDerivativeRangePoint(c[3]!),
          ),
          multiply(
            viewHermiteDerivativeRangePoint(5),
            viewHermiteDerivativeRangePoint(c[4]!),
          ),
        ];
        const controls: Interval[] = [
          d[0]!,
          add(d[0]!, divide(d[1]!, 4)),
          add(add(d[0]!, divide(d[1]!, 2)), divide(d[2]!, 6)),
          add(
            add(
              add(
                d[0]!,
                divide(multiply(viewHermiteDerivativeRangePoint(3), d[1]!), 4),
              ),
              divide(d[2]!, 2),
            ),
            divide(d[3]!, 4),
          ),
          add(add(add(add(d[0]!, d[1]!), d[2]!), d[3]!), d[4]!),
        ];
        let magnitude: Interval = viewHermiteDerivativeRangePoint(0);
        for (const coefficient of d)
          magnitude = add(
            magnitude,
            viewHermiteDerivativeRangePoint(Math.max(Math.abs(coefficient[0]), Math.abs(coefficient[1]))),
          );
        const weight: Interval = add(
          viewHermiteDerivativeRangePoint(11),
          viewHermiteDerivativeRangePoint(Math.abs(c[4]!)),
        );
        const eta: Interval = viewHermiteDerivativeRangePoint(Number.MIN_VALUE);

        // Finite inflated prefixes are a premise of the usual rounding model;
        // the separately bounded t*5 intermediate cannot overflow.
        divide(add(magnitude, multiply(eta, weight)), denominator);
        const error: number = add(
          divide(multiply(gamma, magnitude), h),
          divide(
            multiply(
              eta,
              add(divide(weight, h), viewHermiteDerivativeRangePoint(1)),
            ),
            denominator,
          ),
        )[1];
        if (error < 0) throw new Error("negative reader allowance");
        const hull: Interval = divide(
          enclose(
            Math.min(...controls.map((control: Interval): number => control[0])),
            Math.max(...controls.map((control: Interval): number => control[1])),
          ),
          h,
        );
        const bounded: Interval = enclose(
          AutoMovieEngineMath.adjacentFloat64(hull[0] - error, false),
          AutoMovieEngineMath.adjacentFloat64(hull[1] + error, true),
        );
        lower = Math.min(lower, bounded[0]);
        upper = Math.max(upper, bounded[1]);
      }
      return { success: true, value: enclose(lower, upper) };
    } catch (error: unknown) {
      return {
        success: false,
        reason: `Hermite derivative range ${stage}: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /** Prepare ViewLoft's existing value readers, reusing retained direct sources. */
  export function viewLoftInputs(
    part: IAutoMovieViewPart,
    source: IAutoMovieLoftViewSource.ISource | null,
    report: (contract: string, detail: string) => void,
  ): IAutoMovieViewLoftInputsInputs | null {
    const reused: Partial<Record<string, IAutoMovieViewOutline.IOutline>> = {};
    if (source !== null) {
      for (const [q, name] of [
        "front positive",
        "side positive",
        "front negative",
        "side negative",
      ].entries())
        reused[name] = source.extents[q]!;
      if (source.fullness.kind === "shoulder") {
        reused.shoulder = source.fullness.owner;
        source.fullness.departures?.forEach(
          (outline: IAutoMovieViewOutline.IOutline, q: number): void => {
            reused[`departure ${q}`] = outline;
          },
        );
      } else
        source.fullness.shoulders.forEach(
          (outline: IAutoMovieViewOutline.IOutline, q: number): void => {
            reused[`top shoulder ${q}`] = outline;
          },
        );
    }
    const ends: IAutoMovieViewOutline.IEnds = {};
    if (part.pole === "bottom" || part.pole === "both")
      ends.bottom = part.stations[0]!;
    if (part.pole === "top" || part.pole === "both")
      ends.top = part.stations[part.stations.length - 1]!;

    /*
     * Preserve source identity and every original admission/read diagnostic.
     */
    function curve(
      name: string,
      outline: IAutoMovieViewPart.IOutline,
      closing: boolean = false,
    ): AutoMovieViewLoftInputsScalar | null {
      let prepared: IAutoMovieViewOutline.IOutline | undefined = reused[name];
      if (prepared === undefined) {
        const result: IAutoMovieViewOutline.IResult =
          AutoMovieEngineViewOutline.create(outline, closing ? ends : {});
        if (!result.success) {
          report(result.contract, `${name}: ${result.detail}`);
          return null;
        }
        prepared = result.value;
      }
      const source: IAutoMovieViewOutline.IOutline = prepared;
      return (station: number): number | null => {
        const value: IAutoMovieResult<number> = AutoMovieEngineViewOutlineRead.value(
          source,
          station,
        );
        if (!value.success) {
          report("outline", `${name}: ${value.reason}`);
          return null;
        }
        return value.value;
      };
    }

    /*
     * An absent departure is the authored constant-zero departure law.
     */
    function quarters(
      name: string,
      outlines:
        | IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline>
        | undefined,
    ): AutoMovieViewLoftInputsQuarters | null {
      if (outlines === undefined)
        return (): IAutoMovieViewPart.IQuarters<number> => [0, 0, 0, 0];
      const readers: (AutoMovieViewLoftInputsScalar | null)[] = outlines.map(
        (
          outline: IAutoMovieViewPart.IOutline,
          q: number,
        ): AutoMovieViewLoftInputsScalar | null => curve(`${name} ${q}`, outline),
      );
      if (
        readers.some(
          (reader: AutoMovieViewLoftInputsScalar | null): boolean =>
            reader === null,
        )
      )
        return null;
      // Every quarter is read, so each rejected read is reported once.
      return (station: number): IAutoMovieViewPart.IQuarters<number> | null => {
        const values: (number | null)[] = readers.map(
          (reader: AutoMovieViewLoftInputsScalar | null): number | null =>
            reader!(station),
        );
        return values.some((value: number | null): boolean => value === null)
          ? null
          : (values as IAutoMovieViewPart.IQuarters<number>);
      };
    }
    const lateral: AutoMovieViewLoftInputsScalar | null = curve(
      "front positive",
      part.front.positive,
      true,
    );
    const medial: AutoMovieViewLoftInputsScalar | null = curve(
      "front negative",
      part.front.negative,
      true,
    );
    const ahead: AutoMovieViewLoftInputsScalar | null = curve(
      "side positive",
      part.side.positive,
      true,
    );
    const behind: AutoMovieViewLoftInputsScalar | null = curve(
      "side negative",
      part.side.negative,
      true,
    );
    const fullness: IAutoMovieViewPart.IFullness = part.fullness;
    const owner: AutoMovieViewLoftInputsScalar | null =
      fullness.kind === "girth"
        ? curve("girth", fullness.girth, true)
        : fullness.kind === "shoulder"
          ? curve("shoulder", fullness.shoulder)
          : (): number => 0;
    const shoulders: AutoMovieViewLoftInputsQuarters | null =
      fullness.kind === "top"
        ? quarters("top shoulder", fullness.shoulders)
        : quarters("departure", fullness.departures);
    return lateral === null ||
      medial === null ||
      ahead === null ||
      behind === null ||
      owner === null ||
      shoulders === null
      ? null
      : { lateral, medial, ahead, behind, owner, shoulders };
  }

  /**
   * Assemble finite domain sides without subdividing an authoritative trim
   * edge.
   *
   * Existing points on each side are retained in order. A new sampling point
   * inside a trim segment is omitted; it would otherwise split one side of a
   * shared seam with an index that its neighbour never received. An exact
   * existing boundary point is reused before requesting a new grid point. The
   * callback extends only the caller's local point catalogue, not a mesh.
   */
  export function domainSolidMesh(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    trim: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    stations: readonly number[],
    phases: readonly number[],
    at: (i: number, j: number) => number,
    period?: number,
  ): IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[]> {
    if (period !== undefined && period <= 0)
      return { success: false, reason: "domain period must be positive" };
    if (
      stations.some(
        (value: number, k: number): boolean => k > 0 && value <= stations[k - 1]!,
      ) ||
      phases.some(
        (value: number, k: number): boolean => k > 0 && value <= phases[k - 1]!,
      )
    )
      return {
        success: false,
        reason: "domain grid needs strictly increasing coordinates",
      };
    if (stations.length < 2 || phases.length < 2)
      return { success: true, value: [] };
    const sides: Side[] = [
      { axis: 0, index: 0 },
      { axis: 0, index: stations.length - 1 },
    ];
    if (period === undefined)
      sides.push({ axis: 1, index: 0 }, { axis: 1, index: phases.length - 1 });
    const result: IAutoMovieSolidMeshConstraints.ISegment[] = [];
    for (const side of sides) {
      const made: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[]> =
        row(
          vertices,
          trim,
          stations,
          phases,
          at,
          side.axis,
          side.index,
          period,
        );
      if (!made.success) return made;
      result.push(...made.value);
    }
    return { success: true, value: result };
  }

  /**
   * Fair a drawn mesh over the regions about given vertices: the discrete
   * thin-plate fill of a hole, the triangles within each region moved so that
   * the bi-Laplacian of their positions vanishes, with the two rings of
   * vertices outside the region held where they are.
   *
   * Where a construction leaves a corner that no single surface owns, as at a
   * split's fork, where the host's end and two bands meet, every band turns
   * sharply beside the corner and the skin shows a notch or a crease there;
   * where a part is merged onto its host, the narrow blend between them leaves
   * a notch wherever the trace turns sharply. The orthodox remedy in the
   * branching-surface literature trims a neighbourhood of the corner or the
   * seam from the meeting surfaces and fills the hole with a patch G1 to its
   * rim (Gabrielides, Ginnis and Kaklis 2007). On the realized mesh that patch
   * is the minimizer of the discrete thin-plate energy `sum_k |U x_k|^2` over
   * the region's vertices `x`: `U` the umbrella operator, `U x_k = sum_j (x_j -
   * x_k)` over the neighbours `j` of `k` (Kobbelt, Campagna, Vorsatz and Seidel
   * 1998, "Interactive multi-resolution modeling on arbitrary meshes"), its
   * rows taken at the region's vertices and the first ring outside it. Its
   * stationary point is `U^2 x = 0` on the region, the fairing fill of Botsch
   * and Kobbelt 2004 ("An intuitive framework for real-time freeform
   * modeling"), whose solution meets the fixed first ring with the tangent
   * planes the second ring gives it, so the fill is G1 to the skin it leaves.
   * The umbrella's weights are all one, so the system is linear and its weights
   * cannot change sign. The cotangent Laplacian (Pinkall and Polthier 1993),
   * which keeps a planar patch where it is, was tried first: a split's bands
   * are meshed in graded rows and fans, and round f1's forks their obtuse and
   * folded triangles gave negative weights that turned the fill's own triangles
   * over (edges folding by 90 degrees or more round the toes rose from 70 to
   * 106 to 170, as the negative weights were clamped at zero or kept); the
   * umbrella also slides each vertex toward its neighbours' mean, which evens
   * those fans out, and folded fewer (51).
   *
   * The mesh's coincident vertices are read as one (distinct IDs a shared
   * boundary may hold at one position) and moved together, so no seam opens. A
   * region is the vertices whose shortest path along the mesh's edges from the
   * nearest of its sources is shorter than its radius: one source is a disc
   * about a point, a curve's vertices a band along the curve. A region does not
   * reach across a gap to skin the path does not cross. Overlapping regions are
   * solved as one. The system is solved by conjugate gradients on the
   * displacements, symmetric and positive definite on a region whose rim holds
   * it; each coordinate is solved apart.
   *
   * A moved vertex keeps its owner and chart coordinates, which then name the
   * surface point it was moved from: the fill belongs to no surface. Topology,
   * indices and every vertex outside the regions are unchanged.
   *
   * @param mesh The drawn mesh, mm; its positions are changed in place.
   * @param regions Each region's sources as vertex indices of the mesh, at
   *   least one, and its radius along the mesh, mm, positive and finite.
   * @returns How many distinct positions were moved.
   */
  export function fairSolidMesh(
    mesh: IAutoMovieSolidMesh.IMesh,
    regions: IAutoMovieFairSolidMesh.IRegions,
  ): number {
    const count: number = mesh.positions.length / 3;
    if (regions.length === 0) return 0;
    for (const region of regions)
      if (
        region.vertices.length === 0 ||
        region.vertices.some((v: number): boolean => v < 0 || v >= count) ||
        region.radius <= 0
      )
        throw new Error(
          `fairAutoMovieSolidMesh: a region of radius ${region.radius} has no sources, a source that is no vertex, or no positive radius`,
        );
    function at(v: number): [number, number, number] {
      return [
        mesh.positions[3 * v]!,
        mesh.positions[3 * v + 1]!,
        mesh.positions[3 * v + 2]!,
      ];
    }

    // Only vertices within a generous ball of some source matter: a path shorter than the radius stays inside the ball of that radius, and
    // the two fixed rings lie within two edges more, which the ball's margin of three radii covers on any mesh whose edges near a region
    // are shorter than a radius. The sources are hashed in cells as wide as the largest reach, so each vertex reads 27 cells.
    const cell: number =
      3 * Math.max(...regions.map((r: { radius: number }): number => r.radius));
    function key(p: readonly number[]): string {
      return p.map((x: number): number => Math.floor(x / cell)).join(",");
    }
    const cells: Map<string, IFairSolidMeshCellsEntryItem[]> = new Map();
    for (const region of regions)
      for (const v of region.vertices) {
        const p: [number, number, number] = at(v);
        const k: string = key(p);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k)!.push({ p, reach: 3 * region.radius });
      }
    function near(v: number): boolean {
      const p: [number, number, number] = at(v);
      const c: number[] = p.map((x: number): number => Math.floor(x / cell));
      for (let i: number = -1; i <= 1; ++i)
        for (let j: number = -1; j <= 1; ++j)
          for (let k: number = -1; k <= 1; ++k)
            for (const s of cells.get(`${c[0]! + i},${c[1]! + j},${c[2]! + k}`) ??
              [])
              if (
                Math.hypot(p[0] - s.p[0], p[1] - s.p[1], p[2] - s.p[2]) < s.reach
              )
                return true;
      return false;
    }

    // Coincident vertices read as one: each near vertex's representative is the first near vertex at its exact position.
    const representative: Map<number, number> = new Map();
    const members: Map<number, number[]> = new Map();
    const byPosition: Map<string, number> = new Map();
    for (let v: number = 0; v < count; ++v) {
      if (!near(v)) continue;
      const position: string = at(v).join(",");
      const first: number | undefined = byPosition.get(position);
      const r: number = first ?? v;
      if (first === undefined) {
        byPosition.set(position, v);
        members.set(v, []);
      }
      representative.set(v, r);
      members.get(r)!.push(v);
    }

    // Each representative's neighbours along the edges of the triangles whose three vertices are near.
    const neighbours: Map<number, Set<number>> = new Map();
    for (let t: number = 0; t < mesh.indices.length; t += 3) {
      const ids: (number | undefined)[] = [0, 1, 2].map(
        (k: number): number | undefined =>
          representative.get(mesh.indices[t + k]!),
      );
      if (ids.some((id: number | undefined): boolean => id === undefined))
        continue;
      const [a, b, c] = ids as [number, number, number];
      if (a === b || b === c || c === a) continue;
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ] as [number, number][]) {
        if (!neighbours.has(p)) neighbours.set(p, new Set());
        if (!neighbours.has(q)) neighbours.set(q, new Set());
        neighbours.get(p)!.add(q);
        neighbours.get(q)!.add(p);
      }
    }
    function length(p: number, q: number): number {
      const [x, y]: [number, number, number][] = [at(p), at(q)];
      return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    }

    // Each region by Dijkstra's search along the edges from all its sources at once, on a binary heap of `[distance, vertex]`.
    const free: Set<number> = new Set();
    for (const region of regions) {
      const distance: Map<number, number> = new Map();
      const heap: [number, number][] = [];
      function push(d: number, v: number): void {
        heap.push([d, v]);
        for (let i: number = heap.length - 1; i > 0; ) {
          const parent: number = (i - 1) >> 1;
          if (heap[parent]![0] <= heap[i]![0]) break;
          [heap[parent], heap[i]] = [heap[i]!, heap[parent]!];
          i = parent;
        }
      }
      function pop(): [number, number] {
        const top: [number, number] = heap[0]!;
        const last: [number, number] = heap.pop()!;
        if (heap.length > 0) {
          heap[0] = last;
          for (let i: number = 0; ; ) {
            const [l, r]: number[] = [2 * i + 1, 2 * i + 2];
            let least: number = i;
            if (l < heap.length && heap[l]![0] < heap[least]![0]) least = l;
            if (r < heap.length && heap[r]![0] < heap[least]![0]) least = r;
            if (least === i) break;
            [heap[least], heap[i]] = [heap[i]!, heap[least]!];
            i = least;
          }
        }
        return top;
      }
      for (const v of region.vertices) {
        const source: number = representative.get(v)!;
        distance.set(source, 0);
        push(0, source);
      }
      while (heap.length > 0) {
        const [d, v] = pop();
        if (d > distance.get(v)!) continue;
        free.add(v);
        for (const w of neighbours.get(v) ?? []) {
          const next: number = d + length(v, w);
          if (next < region.radius && next < (distance.get(w) ?? Infinity)) {
            distance.set(w, next);
            push(next, w);
          }
        }
      }
    }

    // The two fixed rings: the first holds the fill's position at its rim, the second, with the first, its tangent plane there.
    function ring(inside: Set<number>): Set<number> {
      const out: Set<number> = new Set();
      for (const v of inside)
        for (const w of neighbours.get(v) ?? []) if (!inside.has(w)) out.add(w);
      return out;
    }
    const first: Set<number> = ring(free);
    const rows: Set<number> = new Set([...free, ...first]);
    const second: Set<number> = ring(rows);
    const local: Set<number> = new Set([...rows, ...second]);
    if (
      second.size === 0 ||
      [...rows].some((v: number): boolean => !neighbours.has(v))
    )
      throw new Error(
        "fairAutoMovieSolidMesh: a region covers its whole component, so no rim holds it",
      );

    // Dense local numbering: the regions' vertices first, then the first ring, then the second.
    const order: number[] = [...free, ...first, ...second];
    const index: Map<number, number> = new Map(
      order.map((v: number, i: number): [number, number] => [v, i]),
    );
    const [nFree, nRows, nLocal]: number[] = [free.size, rows.size, local.size];

    // The umbrella's rows at the regions and their first ring: each vertex's neighbours along the mesh's edges, all weighted one.
    const start: Int32Array = new Int32Array(nRows + 1);
    const columns: number[] = [];
    for (let i: number = 0; i < nRows; ++i) {
      for (const w of neighbours.get(order[i]!)!) columns.push(index.get(w)!);
      start[i + 1] = columns.length;
    }
    const column: Int32Array = Int32Array.from(columns);

    // The energy's operator on a displacement zero off the regions, `U^T U` at their vertices with `U` read at the rows, and its
    // diagonal for a Jacobi preconditioner: the valence squared plus one for every neighbour that is a row.
    const z: Float64Array = new Float64Array(nLocal);
    function umbrella(x: Float64Array, i: number): number {
      let sum: number = -(start[i + 1]! - start[i]!) * x[i]!;
      for (let k: number = start[i]!; k < start[i + 1]!; ++k)
        sum += x[column[k]!]!;
      return sum;
    }
    function apply(x: Float64Array, out: Float64Array): void {
      for (let k: number = 0; k < nRows; ++k) z[k] = umbrella(x, k);
      for (let i: number = 0; i < nFree; ++i) out[i] = umbrella(z, i);
    }
    const diagonal: Float64Array = new Float64Array(nFree);
    for (let i: number = 0; i < nFree; ++i) {
      let d: number = (start[i + 1]! - start[i]!) ** 2;
      for (let k: number = start[i]!; k < start[i + 1]!; ++k)
        if (column[k]! < nRows) d += 1;
      diagonal[i] = d;
    }

    // Preconditioned conjugate gradients per coordinate on the displacement, from none, to a residual a ten-billionth of the first.
    const positions: Float64Array[] = [0, 1, 2].map(
      (axis: number): Float64Array =>
        Float64Array.from(order, (v: number): number => at(v)[axis]!),
    );
    const full: Float64Array = new Float64Array(nLocal);
    const gradient: Float64Array = new Float64Array(nLocal);
    const [r, s, p, q, d]: Float64Array[] = Array.from(
      { length: 5 },
      (): Float64Array => new Float64Array(nFree),
    );
    function dot(a: Float64Array, b: Float64Array): number {
      let sum: number = 0;
      for (let i: number = 0; i < nFree; ++i) sum += a[i]! * b[i]!;
      return sum;
    }
    for (const x of positions) {
      apply(x, gradient);
      d.fill(0);
      for (let i: number = 0; i < nFree; ++i) {
        r[i] = -gradient[i]!;
        s[i] = r[i]! / diagonal[i]!;
        p[i] = s[i]!;
      }
      let rs: number = dot(r, s);
      const goal: number = dot(r, r) * 1e-20;
      for (
        let iteration: number = 0;
        iteration < Math.max(50, nFree) && dot(r, r) > goal;
        ++iteration
      ) {
        full.fill(0);
        full.set(p);
        apply(full, q);
        const pq: number = dot(p, q);
        if (pq <= 0) break;
        const alpha: number = rs / pq;
        for (let i: number = 0; i < nFree; ++i) {
          d[i] = d[i]! + alpha * p[i]!;
          r[i] = r[i]! - alpha * q[i]!;
          s[i] = r[i]! / diagonal[i]!;
        }
        const next: number = dot(r, s);
        for (let i: number = 0; i < nFree; ++i)
          p[i] = s[i]! + (next / rs) * p[i]!;
        rs = next;
      }
      for (let i: number = 0; i < nFree; ++i) x[i] = x[i]! + d[i]!;
    }

    // Every coincident member of a moved representative takes its new position.
    for (let i: number = 0; i < nFree; ++i)
      for (const m of members.get(order[i]!)!)
        for (let axis: number = 0; axis < 3; ++axis)
          mesh.positions[3 * m + axis] = positions[axis]![i]!;
    return nFree;
  }

  /**
   * Prepare a trimmed face's sampling grid without changing any mesh buffer.
   *
   * Surface jets are queried in station-major order and copied before the next
   * query can reuse a returned vector. Metric-margin corner selection is
   * retained, but a cell touching any trim segment's conservative chart
   * bounding box is left for residual triangulation. Original domain
   * authorities prevent unshared subdivision, while an exactly consumed full
   * side or isolated cell-corner contact can retain its cell. They are not
   * cutting loops. This prevents a small hole inside one cell from being filled
   * merely because its four corners are kept.
   *
   * Boundary points keep their original IDs and use ILoop.chart on this face,
   * independently of the coordinates their global mesh owner stores. Newly
   * reserved grid IDs remain local until a successful face plan is committed.
   * Source/grid/loop data must stay coherent during this synchronous
   * preparation. An explicit numeric physical2 admission failure is a named
   * refusal; actual source callback and ownership errors retain their original
   * thrown identity.
   */
  export function gridSolidMesh(
    mesh: IAutoMovieSolidMesh.IMesh,
    input: IAutoMovieSolidMesh.IFace,
  ): IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null> {
    const { surface, stations, phases, loops }: IAutoMovieSolidMesh.IFace = input;
    const period: number | undefined = surface.period;
    if (
      mesh.positions.length % 3 !== 0 ||
      mesh.coordinates.length !== mesh.positions.length
    )
      return {
        success: false,
        reason: "face requires aligned indexed position/chart buffers",
      };
    if (
      (period !== undefined && period <= 0) ||
      (surface.orientation !== 1 && surface.orientation !== -1)
    )
      return {
        success: false,
        reason: "face needs a positive period and a declared orientation sign",
      };
    if (
      stations.some(
        (value: number, k: number): boolean => k > 0 && value <= stations[k - 1]!,
      ) ||
      phases.some(
        (value: number, k: number): boolean => k > 0 && value <= phases[k - 1]!,
      )
    )
      return {
        success: false,
        reason: "face grid needs strictly increasing coordinates",
      };
    if (stations.length < 2 || phases.length < 2)
      return { success: true, value: null };
    if (
      period !== undefined &&
      (phases.length < 3 || phases[phases.length - 1]! - phases[0]! >= period)
    )
      return {
        success: false,
        reason:
          "periodic face needs at least three phases inside one unrepeated period",
      };
    const base: number = mesh.positions.length / 3;
    const chart: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map();
    const collected: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[]> =
      AutoMovieEngineSolidMeshAuthorities.collect(mesh, loops, chart, period);
    if (!collected.success) return collected;
    const trim: IAutoMovieSolidMeshConstraints.ISegment[] = collected.value;
    const authorityResult: IAutoMovieResult<
      IAutoMovieSolidMeshConstraints.ISegment[]
    > = AutoMovieEngineSolidMeshAuthorities.domainSegments(
      mesh,
      input,
      chart,
      period,
    );
    if (!authorityResult.success) return authorityResult;
    const domainAuthorities: IAutoMovieSolidMeshConstraints.ISegment[] =
      authorityResult.value;
    const barriers: IAutoMovieSolidMeshConstraints.ISegment[] =
      domainAuthorities.length === 0 ? trim : [...trim, ...domainAuthorities];
    const jets: IAutoMovieSolidSurface.IJet[][] = [];
    for (const u of stations) {
      const row: IAutoMovieSolidSurface.IJet[] = [];
      for (const v of phases) {
        let read: IAutoMovieSolidSurface.IJet;
        try {
          read = surface.jet(u, v);
        } catch (error: unknown) {
          if (error instanceof AutoMovieEngineLoftAdmissionError)
            return {
              success: false,
              reason: `face grid has unavailable source physical2: ${error.message}`,
            };
          throw error;
        }
        const copied: IAutoMovieResult<IAutoMovieSolidSurface.IJet> = copy(
          read,
        );
        if (!copied.success) return copied;
        row.push(copied.value);
      }
      jets.push(row);
    }
    // The uniform metric of residual legalization (George and Borouchaki 1998,
    // Delaunay Triangulation and Meshing): mean |S_u|^2 and |S_v|^2 over the
    // copied grid jets, unrounded so the scale follows the length unit.
    let first: number = 0;
    let second: number = 0;
    for (const row of jets)
      for (const jet of row) {
        first += AutoMovieEngineSolidVector.norm(jet.u) ** 2;
        second += AutoMovieEngineSolidVector.norm(jet.v) ** 2;
      }
    // A grid without second-direction jets has a zero metric, or none at all
    // when it has no first-direction jets either.
    if (second === 0)
      return {
        success: false,
        reason: "face grid has no representable uniform metric",
      };
    const metric: number = Math.sqrt(second / first);
    const samples: Map<number, IAutoMovieGridSolidMeshSample> = new Map();
    const reserved: Map<number, number> = new Map();
    const authorities: Map<string, number> = new Map();
    function coordinateKey(u: number, v: number): string {
      return `${u}/${period === undefined ? v : v - period * Math.floor((v - phases[0]!) / period)}`;
    }
    for (const entry of chart) {
      const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
      const key: string = coordinateKey(point[0], point[1]);
      const known: number | undefined = authorities.get(key);
      if (known !== undefined && known !== id)
        return {
          success: false,
          reason: "face has coincident distinct source authorities",
        };
      authorities.set(key, id);
    }
    function at(i: number, j: number): number {
      const column: number = j % phases.length;
      const key: number = i * phases.length + column;
      const previous: number | undefined = reserved.get(key);
      if (previous !== undefined) return previous;
      const point: Readonly<AutoMovieVector2Tuple> = [
        stations[i]!,
        phases[column]!,
      ];
      const authority: number | undefined = authorities.get(
        coordinateKey(point[0], point[1]),
      );
      const id: number = authority ?? base + samples.size;
      if (authority === undefined) {
        samples.set(id, { point: jets[i]![column]!.p, chart: point });
        chart.set(id, point);
      }
      reserved.set(key, id);
      return id;
    }

    // A quadrilateral's own first fundamental form: the least-squares linear map from its four chart points to their skin points about
    // their centroids, `J = (sum dX dC^T)(sum dC dC^T)^-1`, read as the shear and scale of `J^T J` over its first entry.
    function point(id: number): readonly number[] | undefined {
      return id < base
        ? [
            mesh.positions[3 * id]!,
            mesh.positions[3 * id + 1]!,
            mesh.positions[3 * id + 2]!,
          ]
        : samples.get(id)?.point;
    }
    function local(
      ids: readonly number[],
      charts: readonly Readonly<AutoMovieVector2Tuple>[],
    ): [number, number] {
      const skins: (readonly number[] | undefined)[] = ids.map(point);
      if (
        skins.some((x: readonly number[] | undefined): boolean => x === undefined)
      )
        return [0, metric];
      const n: number = charts.length;
      const cu: number =
        charts.reduce(
          (s: number, c: Readonly<AutoMovieVector2Tuple>): number => s + c[0],
          0,
        ) / n;
      const cv: number =
        charts.reduce(
          (s: number, c: Readonly<AutoMovieVector2Tuple>): number => s + c[1],
          0,
        ) / n;
      const mean: number[] = [0, 1, 2].map(
        (a: number): number =>
          skins.reduce(
            (s: number, x: readonly number[] | undefined): number => s + x![a]!,
            0,
          ) / n,
      );
      let suu: number = 0;
      let suv: number = 0;
      let svv: number = 0;
      const xu: number[] = [0, 0, 0];
      const xv: number[] = [0, 0, 0];
      charts.forEach((c: Readonly<AutoMovieVector2Tuple>, k: number): void => {
        const du: number = c[0] - cu;
        const dv: number = c[1] - cv;
        suu += du * du;
        suv += du * dv;
        svv += dv * dv;
        for (let a: number = 0; a < 3; a++) {
          const dx: number = skins[k]![a]! - mean[a]!;
          xu[a] = xu[a]! + dx * du;
          xv[a] = xv[a]! + dx * dv;
        }
      });
      const det: number = suu * svv - suv * suv;
      if (det <= 0) return [0, metric];
      const su: number[] = [0, 1, 2].map(
        (a: number): number => (xu[a]! * svv - xv[a]! * suv) / det,
      );
      const sv: number[] = [0, 1, 2].map(
        (a: number): number => (xv[a]! * suu - xu[a]! * suv) / det,
      );
      const e: number = su[0]! ** 2 + su[1]! ** 2 + su[2]! ** 2;
      const f: number = su[0]! * sv[0]! + su[1]! * sv[1]! + su[2]! * sv[2]!;
      const g: number = sv[0]! ** 2 + sv[1]! ** 2 + sv[2]! ** 2;
      const shear: number = f / e;
      const scale: number = Math.sqrt(g / e - shear * shear);
      return scale > 0 ? [shear, scale] : [0, metric];
    }
    const classify: IAutoMovieSolidMeshLoop.Classifier =
      AutoMovieEngineSolidMeshLoop.prepare(loops, period);
    const du: number[] = stations.map((u: number, i: number): number =>
      Math.min(
        ...[stations[i - 1], stations[i + 1]]
          .flatMap((value: number | undefined): number[] =>
            value === undefined ? [] : [value],
          )
          .map((value: number): number => Math.abs(value - u)),
      ),
    );
    const dv: number[] = phases.map((v: number, j: number): number =>
      Math.abs(
        (phases[j + 1] ??
          (period === undefined ? phases[j - 1]! : phases[0]! + period)) - v,
      ),
    );
    if (
      period !== undefined &&
      dv.some((gap: number): boolean => gap > period / 2)
    )
      return {
        success: false,
        reason: "periodic face grid exceeds the local half-period family",
      };
    const kept: boolean[][] = stations.map((u: number, i: number): boolean[] =>
      phases.map((v: number, j: number): boolean =>
        classify(
          u,
          v,
          jets[i]![j]!,
          0.5 *
            Math.min(
              AutoMovieEngineSolidVector.norm(jets[i]![j]!.u) * du[i]!,
              AutoMovieEngineSolidVector.norm(jets[i]![j]!.v) * dv[j]!,
            ),
        ),
      ),
    );
    const columns: number =
      period === undefined ? phases.length - 1 : phases.length;
    const cells: boolean[][] = Array.from(
      { length: stations.length - 1 },
      (): boolean[] => new Array<boolean>(columns).fill(false),
    );
    const full: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    const cuts: IGridSolidMeshCut[] = [];
    const boundary: Map<string, IAutoMovieSolidMeshConstraints.ISegment> =
      new Map();

    // The barriers each station interval can meet, in their own order: a
    // barrier whose station range misses an interval touches none of its cells,
    // so each cell reads only its interval's few instead of the face's all.
    const crossing: number[][] = Array.from(
      { length: Math.max(0, stations.length - 1) },
      (): number[] => [],
    );
    for (const [index, edge] of barriers.entries()) {
      const a: Readonly<AutoMovieVector2Tuple> | undefined = chart.get(edge.a);
      const b: Readonly<AutoMovieVector2Tuple> | undefined = chart.get(edge.b);
      // A barrier without both chart points is offered to every interval, so
      // the cell test meets it exactly as before.
      const low: number =
        a === undefined || b === undefined ? -Infinity : Math.min(a[0], b[0]);
      const high: number =
        a === undefined || b === undefined ? Infinity : Math.max(a[0], b[0]);
      for (let i: number = 0; i + 1 < stations.length; i++)
        if (high >= stations[i]! && low <= stations[i + 1]!)
          crossing[i]!.push(index);
    }
    for (let i: number = 0; i + 1 < stations.length; i++)
      for (let j: number = 0; j < columns; j++) {
        const next: number = (j + 1) % phases.length;
        if (
          !(
            kept[i]![j]! &&
            kept[i + 1]![j]! &&
            kept[i + 1]![next]! &&
            kept[i]![next]!
          )
        )
          continue;
        const touched: boolean = touches(
          chart,
          barriers,
          crossing[i]!,
          stations[i]!,
          stations[i + 1]!,
          phases[j]!,
          phases[j + 1] ?? phases[0]! + period!,
          period,
          trim.length,
        );
        if (touched) continue;
        cells[i]![j] = true;
        const a: number = at(i, j);
        const b: number = at(i + 1, j);
        const c: number = at(i + 1, next);
        const d: number = at(i, next);
        const wrap: number = next === 0 ? 1 : 0;

        // A full cell is cut from its first corner unless its other diagonal
        // bends the cell's two triangles against each other by well under half
        // as much (`BEND`). Cut always from its first corner, a cell sheared by
        // a chart whose phase lines wind round the part took the diagonal
        // across the skin's curve, and its two triangles stood at different
        // slopes in a check over the whole face (f1's deltoid). Cut by the sign
        // of the Delaunay test in the cell's own form, nearly square cells took
        // either diagonal by rounding, and where the choice changed a zigzag
        // line ran across the face (f1's upper lip).
        // A cell neither of whose splits is clearly flatter takes the diagonal its face's other such cells take, decided once for the face
        // below (`DIAGONAL`), so the rule reads the geometry alone and a chart and its mirror image cut mirror-image cells.
        const [pa, pb, pc, pd]: AutoMovieVector3Tuple[] = [
          jets[i]![j]!.p,
          jets[i + 1]![j]!.p,
          jets[i + 1]![next]!.p,
          jets[i]![next]!.p,
        ];
        const [first, other]: number[] = [
          bend(pa, pb, pc, pd),
          bend(pb, pc, pd, pa),
        ];
        cuts.push({
          a,
          b,
          c,
          d,
          wrap,
          choice:
            other < BEND * first
              ? "other"
              : first < BEND * other
                ? "first"
                : "tie",
          first: AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.sub(pc, pa)),
          other: AutoMovieEngineSolidVector.norm(AutoMovieEngineSolidVector.sub(pd, pb)),
        });
        for (const edge of [
          { a, b, turn: 0 },
          { a: b, b: c, turn: wrap },
          { a: c, b: d, turn: 0 },
          { a: d, b: a, turn: -wrap },
        ]) {
          const key: string =
            edge.a < edge.b
              ? `${edge.a}/${edge.b}/${edge.turn}`
              : `${edge.b}/${edge.a}/${-edge.turn}`;
          if (boundary.has(key)) boundary.delete(key);
          else boundary.set(key, edge);
        }
      }

    // The face's undecided cells all take the diagonal family that is the shorter in sum over them (`DIAGONAL`). The sums are compared
    // relatively: on a face whose two families are equally long (a prism's or a cylinder's cells) they differ only by rounding, which
    // changes with the face's size, so an exact comparison cut the same face differently at two scales.
    const ties: IGridSolidMeshTy[] = cuts.filter(
      (cut: (typeof cuts)[number]): boolean => cut.choice === "tie",
    );
    const sums: IGridSolidMeshSums = {
      first: ties.reduce(
        (sum: number, cut: { first: number; other: number }): number =>
          sum + cut.first,
        0,
      ),
      other: ties.reduce(
        (sum: number, cut: { first: number; other: number }): number =>
          sum + cut.other,
        0,
      ),
    };
    const tie: "first" | "other" =
      sums.other < sums.first * (1 - DIAGONAL_ROUNDING) ? "other" : "first";
    for (const cut of cuts)
      if ((cut.choice === "tie" ? tie : cut.choice) === "other")
        full.push(
          { vertices: [cut.a, cut.b, cut.d], lifts: [0, 0, cut.wrap] },
          { vertices: [cut.b, cut.c, cut.d], lifts: [0, cut.wrap, cut.wrap] },
        );
      else
        full.push(
          { vertices: [cut.a, cut.b, cut.c], lifts: [0, 0, cut.wrap] },
          { vertices: [cut.a, cut.c, cut.d], lifts: [0, cut.wrap, cut.wrap] },
        );
    const readers: ((u: number, v: number) => boolean)[] = loops.map(
      (loop: IAutoMovieSolidMesh.ILoop): ((u: number, v: number) => boolean) =>
        AutoMovieEngineSolidCycle.prepare(loop, period),
    );
    function source(u: number, v: number): boolean {
      return (
        u >= stations[0]! &&
        u <= stations[stations.length - 1]! &&
        (period !== undefined ||
          (v >= phases[0]! && v <= phases[phases.length - 1]!)) &&
        readers.every((reader: (u: number, v: number) => boolean): boolean =>
          reader(u, v),
        )
      );
    }
    function residual(u: number, v: number): boolean {
      if (
        u < stations[0]! ||
        u > stations[stations.length - 1]! ||
        (period === undefined &&
          (v < phases[0]! || v > phases[phases.length - 1]!))
      )
        return false;
      const phase: number =
        period === undefined
          ? v
          : v - period * Math.floor((v - phases[0]!) / period);
      if (
        cells[gridSolidMeshInterval(stations, u)]![
          gridSolidMeshInterval(phases, phase, period !== undefined)
        ] === true
      )
        return false;
      return source(u, v);
    }
    const domain: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[]> =
      domainSolidMesh(chart, barriers, stations, phases, at, period);
    if (!domain.success) return domain;
    const interior: number[] = [];
    for (let i: number = 0; i < stations.length; i++)
      for (let j: number = 0; j < phases.length; j++) {
        if (
          reserved.has(i * phases.length + j) ||
          !kept[i]![j]! ||
          !residual(stations[i]!, phases[j]!)
        )
          continue;
        const contact: IAutoMovieResult<boolean> =
          AutoMovieEngineSolidMeshConstraints.contains(
            chart,
            barriers,
            [stations[i]!, phases[j]!],
            period,
          );
        if (!contact.success) return contact;
        if (!contact.value) interior.push(at(i, j));
      }
    return {
      success: true,
      value: {
        base,
        chart,
        samples,
        trim,
        domain: domain.value,
        boundary: [...boundary.values()],
        full,
        interior,
        source,
        residual,
        metric,
        local,
      },
    };
  }

  /**
   * Compute the exact in-circle sign for four finite XY chart points.
   *
   * The determinant is Lawson's and Guibas–Stolfi's lifted test, `| a-d,
   *
   * |a-d|^2 ; b-d, |b-d|^2 ; c-d, |c-d|^2 |`, positive when `d` lies strictly
   *
   * Inside the circle through a counter-clockwise `(a, b, c)`. A conservative
   * floating filter (Shewchuk 1997's first-stage bound, here widened to `16
   * eps` times the permanent) accepts a determinant separated from its rounding
   * error; every other case, including inputs near the underflow range, is
   * evaluated as an integer determinant after the eight inputs are placed on
   * one common dyadic grid. This decides the represented points, without a
   * geometric tolerance, rounding or snapping.
   *
   * @param a First point on the circle in the common chart frame.
   * @param b Second point on the circle.
   * @param c Third point on the circle.
   * @param d Query point in the same chart frame and units.
   * @returns For counterclockwise `(a, b, c)`, +1 inside, -1 outside and 0 on
   *   the circle. Clockwise winding reverses the sign. Collinear triples give
   *   the sign of the lifted determinant.
   */
  export function incircleSolidChart(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
    c: Readonly<AutoMovieVector2Tuple>,
    d: Readonly<AutoMovieVector2Tuple>,
  ): number {
    const values: number[] = [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]];
    const adx: number = a[0] - d[0];
    const ady: number = a[1] - d[1];
    const bdx: number = b[0] - d[0];
    const bdy: number = b[1] - d[1];
    const cdx: number = c[0] - d[0];
    const cdy: number = c[1] - d[1];
    const alift: number = adx * adx + ady * ady;
    const blift: number = bdx * bdx + bdy * bdy;
    const clift: number = cdx * cdx + cdy * cdy;
    const bc: number = bdx * cdy - cdx * bdy;
    const ca: number = cdx * ady - adx * cdy;
    const ab: number = adx * bdy - bdx * ady;
    const determinant: number = alift * bc + blift * ca + clift * ab;
    const permanent: number =
      (Math.abs(bdx * cdy) + Math.abs(cdx * bdy)) * alift +
      (Math.abs(cdx * ady) + Math.abs(adx * cdy)) * blift +
      (Math.abs(adx * bdy) + Math.abs(bdx * ady)) * clift;
    const bound: number = 16 * Number.EPSILON * permanent;

    // The filter's relative-error premise needs every product inside the normal
    // range: with each nonzero difference within 2^+-200, no product of four
    // leaves it, and a zero difference is exact. Other inputs take the exact path.
    if (
      [adx, ady, bdx, bdy, cdx, cdy].every(
        (value: number): boolean =>
          value === 0 ||
          (Math.abs(value) >= SMALLEST && Math.abs(value) <= LARGEST),
      ) &&
      Math.abs(determinant) > bound
    )
      return determinant > 0 ? 1 : -1;
    const n: bigint[] = finiteBinary64Grid(values);
    const x: bigint[] = [n[0]! - n[6]!, n[2]! - n[6]!, n[4]! - n[6]!];
    const y: bigint[] = [n[1]! - n[7]!, n[3]! - n[7]!, n[5]! - n[7]!];
    const lift: bigint[] = [0, 1, 2].map(
      (k: number): bigint => x[k]! * x[k]! + y[k]! * y[k]!,
    );
    const exact: bigint =
      lift[0]! * (x[1]! * y[2]! - x[2]! * y[1]!) +
      lift[1]! * (x[2]! * y[0]! - x[0]! * y[2]!) +
      lift[2]! * (x[0]! * y[1]! - x[1]! * y[0]!);
    return exact > 0n ? 1 : exact < 0n ? -1 : 0;
  }

  /**
   * Insert admitted residual grid points by splitting the triangles that
   * contain them.
   *
   * Each kept point is located by the exact orientation signs of its
   * represented chart against every triangle occurrence. A point strictly
   * inside one triangle splits it into three; a point exactly on the relative
   * interior of a shared unconstrained diagonal splits the two triangles beside
   * it into four. This is the insertion step of Lawson's incremental
   * triangulation (Lawson 1977, Software for C1 surface interpolation) and of
   * Guibas and Stolfi's InsertSite (1985, ACM Transactions on Graphics 4(2));
   * de Berg et al. (2008, Computational Geometry, section 9.3) state the same
   * two cases. The Delaunay property in the face's metric is restored
   * afterwards by the planner's flips (`legalizeSolidMesh`).
   *
   * Each new triangle is a containing triangle's side and the point, so its
   * orientation is that side's nonzero location sign. The split is widened to
   * Bowyer and Watson's cavity (Bowyer 1981, Computing Dirichlet tessellations;
   * Watson 1981, Computing the n-dimensional Delaunay tessellation): across
   * each unconstrained side whose neighbour holds the point strictly inside its
   * circumcircle, and across each side whose fan triangle would have no
   * represented strict centroid, and the point is joined to the cavity's rim.
   * A residual grid point can lie on a boundary ear's long diagonal up to the
   * rounding of its chart, strictly inside by the exact sign; split alone, it
   * left a triangle of three collinear grid points, and a second such point
   * across the diagonal made a collinear quadrilateral no flip could open, two
   * slivers that turned over on the skin (the nose under the -Z nostril). If a
   * thin split's cavity reaches an authored constraint, an open boundary or an
   * original point it would remove, the exact split stands and the planner
   * reads membership from its constraint-bounded region (regionSolidMesh); a
   * strict split stands wherever its cavity cannot be represented.
   *
   * An exact predicate is consistent only on one fixed set of represented
   * coordinates (Shewchuk 1997, Adaptive precision floating-point arithmetic
   * and fast robust geometric predicates), and adding an integer number of
   * periods to a phase rounds, so the same three points read in two covers are
   * two sets. Every decision of one insertion is therefore read in one cover,
   * the inserted point's own: the point keeps its stored phase and each corner
   * stands at its lift relative to the point's sheet, a represented phase that
   * depends only on the corner and that relative lift. Two triangles that meet
   * the point in one sheet thus read their shared side at the same two
   * represented points, so the point is on that side in both or in neither.
   * Each new triangle is published in that same cover, the point first at lift
   * zero, the cover every consumer reads it in: its orientation there is the
   * location sign by construction and is not derived again. Locating in each
   * triangle's stored cover and rechecking each split in a cover that began at
   * the side's first corner read three covers: a grid node on a chord across
   * the phase seam stood 2^-52 rad inside the chord in the first and exactly on
   * it in the last, and the valid split was refused. The split triangles must
   * still span less than half a period in that cover (not exactly half when
   * indexed). Constraint vertices are left with the boundary owner. A point on
   * a source constraint or an unshared boundary has no authoritative
   * subdivision; a point on a vertex, outside the supplied triangles, in more
   * than two of them or in incompatible sheets of one diagonal is refused by
   * name, with its inserted chart and located triangles, before any result is
   * published.
   */
  export function insertSolidMeshPoints(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
    keeps: (u: number, v: number) => boolean,
    period?: number,
    indexed: boolean = false,
  ): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> {
    if (period !== undefined && period <= 0)
      return {
        success: false,
        reason: "interior insertion needs a positive period",
      };
    const constrained: Set<number> = new Set(
      constraints.flatMap(
        (edge: IAutoMovieSolidMeshConstraints.ISegment): number[] => [
          edge.a,
          edge.b,
        ],
      ),
    );
    const sourceEdges: Set<string> = new Set(
      constraints.map((edge: IAutoMovieSolidMeshConstraints.ISegment): string =>
        AutoMovieEngineSolidMeshConstraints.turnKey(edge.a, edge.b, edge.turn),
      ),
    );
    let result: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.map(
      (
        triangle: IAutoMovieSolidMeshPlan.ITriangle,
      ): IAutoMovieSolidMeshPlan.ITriangle => ({
        vertices: [...triangle.vertices],
        lifts: [...triangle.lifts],
      }),
    );
    const present: Set<number> = new Set(
      result.flatMap(
        (triangle: IAutoMovieSolidMeshPlan.ITriangle): number[] =>
          triangle.vertices,
      ),
    );
    for (const entry of vertices) {
      const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
      if (present.has(id) || constrained.has(id) || !keeps(point[0], point[1]))
        continue;
      const located: IAutoMovieResult<Hit[]> = locate(
        vertices,
        result,
        point,
        period,
      );
      const hits: Hit[] = !located.success ? [] : located.value;

      /*
       * A named refusal with the inserted point and the triangles that located
       * it.
       */
      function refuse(detail: string): IAutoMovieResultFailure {
        return {
          success: false,
          reason: describe(
            detail,
            vertices,
            result,
            hits,
            id,
            point,
            period,
            indexed,
          ),
        };
      }
      if (!located.success) return refuse(located.reason);
      if (hits.length === 0 || hits.length > 2)
        return refuse(
          "kept interior point has no unique manifold containing population",
        );

      // A zero sign names the side the point lies on; a strict interior point has none.
      const onEdges: number[] = hits.map((hit: Hit): number =>
        hit.signs.findIndex((sign: number): boolean => sign === 0),
      );
      if (hits.length === 1 && onEdges[0] !== -1)
        return refuse(
          "interior point hits an unshared boundary without an authoritative subdivision",
        );
      if (
        hits.length === 2 &&
        (onEdges.some((edge: number): boolean => edge === -1) ||
          edgeKey(result[hits[0]!.index]!, onEdges[0]!) !==
            edgeKey(result[hits[1]!.index]!, onEdges[1]!))
      )
        return refuse("interior point does not share one original diagonal");
      if (
        hits.length === 2 &&
        sourceEdges.has(edgeKey(result[hits[0]!.index]!, onEdges[0]!))
      )
        return refuse(
          "interior point needs an authoritative source-edge subdivision",
        );

      // Both triangles must meet the point in one sheet: the diagonal's first endpoint in one is the second in the other, both relative to the point.
      if (hits.length === 2) {
        const first: IAutoMovieSolidMeshPlan.ITriangle = result[hits[0]!.index]!;
        const second: IAutoMovieSolidMeshPlan.ITriangle = result[hits[1]!.index]!;
        if (
          first.lifts[onEdges[0]!]! - hits[0]!.lift !==
          second.lifts[(onEdges[1]! + 1) % 3]! - hits[1]!.lift
        )
          return refuse(
            "interior point meets one diagonal in incompatible point sheets",
          );
      }

      // Every side but the one the point lies on joins the point: three triangles inside, two on each side of a diagonal.
      const made: IAutoMovieSolidMeshPlan.ITriangle[] = [];
      for (let h: number = 0; h < hits.length; h++)
        for (let k: number = 0; k < 3; k++) {
          if (k === onEdges[h]) continue;
          const triangle: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle> =
            insertSolidMeshPointsSide(
              result[hits[h]!.index]!,
              hits[h]!,
              k,
              id,
              point,
              period,
              indexed,
            );
          if (!triangle.success) return refuse(triangle.reason);
          made.push(triangle.value);
        }
      const split: Set<number> = new Set(
        hits.map((hit: Hit): number => hit.index),
      );
      const thin: boolean = made.some(
        (triangle: IAutoMovieSolidMeshPlan.ITriangle): boolean =>
          !admitted(
            vertices,
            {
              a: triangle.vertices[1]!,
              b: triangle.vertices[2]!,
              first: triangle.lifts[1]!,
              last: triangle.lifts[2]!,
            },
            point,
            period,
            indexed,
          ),
      );
      const expanded: IAutoMovieResult<
        IAutoMovieSolidMeshPlan.ITriangle[] | null
      > = cavity(
        vertices,
        result,
        hits,
        sourceEdges,
        id,
        point,
        period,
        indexed,
      );
      // Only a thin split needs its cavity, so only a thin split's cavity can refuse; a strict split stands where its Delaunay cavity
      // cannot be represented.
      if (!expanded.success && thin) return refuse(expanded.reason);
      // A strict cavity cannot cross a source constraint or erase an original point. Keep
      // the exact split in that case; the planner reads its constraint region for membership.
      result =
        (expanded.success ? expanded.value : null) ??
        result
          .filter(
            (_: IAutoMovieSolidMeshPlan.ITriangle, index: number): boolean =>
              !split.has(index),
          )
          .concat(made);
      present.add(id);
    }
    return { success: true, value: result };
  }

  /**
   * Flip a triangulation's free diagonals until each is locally Delaunay in the
   * face's uniform metric: the constrained Delaunay triangulation (Lawson
   * 1977).
   *
   * A boundary-only ear triangulation fans a dense rail into triangles of its
   * own consecutive vertices before any interior point exists, and an interior
   * insertion never revisits them. Three points of one curve span its
   * osculating plane, which for a rail on a curved skin stands across the skin,
   * so those triangles stand edge-on and can face inward. Legalization flips a
   * diagonal whose quadrilateral's fourth vertex lies strictly inside the
   * circumcircle of a triangle. An ear's tip is convex, so the circle of three
   * nearly collinear rail vertices bulges into the face and holds the opposite
   * vertex; such a diagonal always flips, joining the tip to the interior.
   *
   * The in-circle test reads the chart with phase multiplied by `scale`:
   * Delaunay under a uniform anisotropic metric (George and Borouchaki 1998,
   * Delaunay Triangulation and Meshing, parametric surfaces), here the face's
   * mean first fundamental form without its shear term. The scale carries the
   * length unit (millimetres of skin per radian), so a body in another unit
   * scales station and scaled phase alike and reads the same decisions up to
   * the rounding of nearly cocircular quadruples, the premise the planner's
   * other rounded admissions already state. The in-circle sign is exact on the
   * represented scaled points of one canonical cover, and that one constant
   * linear map keeps Lawson's termination: a flip lowers the lifted paraboloid
   * surface, so a removed edge never returns and at most `n (n - 1) / 2` flips
   * occur for `n` vertices (Edelsbrunner 2001, Geometry and Topology for Mesh
   * Generation); a longer run is a named failure.
   *
   * A face whose metric changes across it is legalized in its local first
   * fundamental form instead (`local`): each quadrilateral is read about its
   * own centroid under the form its four points span, shear included, the
   * anisotropic Delaunay criterion of the same authors with the metric frozen
   * per test. A face's mean scale left the trunk's triangles beside the
   * armscye's loop, where the skin spans twice the mean per radian, 4 to 7
   * degrees thin on the skin; read without the shear, a twisted band took the
   * longer diagonal of its quads. A flip and its reverse read one quadrilateral
   * and so one form, so no pair of flips undoes itself; the lifting argument no
   * longer bounds longer cycles, and the same flip count stays the named
   * failure.
   *
   * Every source constraint (trim, domain and retained-cell boundaries) is
   * fixed, so the rails, their vertices and the seam they share with another
   * face are unchanged. A flip is admitted only when both new triangles keep
   * the planner's ear rules: positive chart orientation, a represented strict
   * interior (so a flip never makes a sliver; one an exact insertion split made
   * may stay, read by its region), a sub-half-period phase span (strict when
   * indexed), a new vertex pair absent from the face's edges, its constraints
   * and the occupied global pairs. Each quadrilateral is read in one canonical
   * cover, its least vertex ID's occurrence at lift zero, so a flip and its
   * reverse read the same four represented points. Free diagonals are visited
   * in triangle and corner order, and every flip queues its four outer sides in
   * that order.
   *
   * @param vertices Indexed native chart positions; no coordinate changes.
   * @param constraints Subdivided source constraints, never flipped.
   * @param triangles Positive triangle occurrences covering the region once.
   * @param period Positive phase period, absent for a planar chart.
   * @param indexed Whether the consumer drops lifts into a global index buffer,
   *   which forbids a half-period span.
   * @param occupied Prior global endpoint pairs `minID/maxID` a new diagonal
   *   cannot reuse.
   * @param scale Phase scale of the uniform metric, positive and finite, in
   *   length units per radian.
   * @param local A quadrilateral's own first fundamental form from its four
   *   vertex IDs and their chart points in its cover, as `[shear, scale]` for
   *   the map `(u, v) -> (u + shear v, scale v)`, read in place of `scale`, so
   *   the face is Delaunay in the metric each quadrilateral spans; absent,
   *   `scale` holds everywhere with no shear. A flip and its reverse read the
   *   same four points and so the same form.
   * @returns New positive triangle occurrences over the same region and
   *   vertices, or the broken premise.
   */
  export function legalizeSolidMesh(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
    period: number | undefined,
    indexed: boolean,
    occupied: ReadonlySet<string> | undefined,
    scale: number,
    local?: (
      ids: readonly number[],
      charts: readonly [number, number][],
    ) => [number, number],
  ): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> {
    if (scale <= 0)
      return {
        success: false,
        reason: "legalization metric scale must be positive",
      };
    if (period !== undefined && period <= 0)
      return { success: false, reason: "legalization needs a positive period" };
    const result: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.map(
      (
        triangle: IAutoMovieSolidMeshPlan.ITriangle,
      ): IAutoMovieSolidMeshPlan.ITriangle => ({
        vertices: [...triangle.vertices],
        lifts: [...triangle.lifts],
      }),
    );
    const fixed: Set<string> = new Set(
      constraints.map((edge: IAutoMovieSolidMeshConstraints.ISegment): string =>
        AutoMovieEngineSolidMeshConstraints.turnKey(edge.a, edge.b, edge.turn),
      ),
    );
    const pairs: Map<string, number> = new Map();
    function count(a: number, b: number, change: number): void {
      const name: string = AutoMovieEngineSolidMeshConstraints.pairKey(a, b);
      pairs.set(name, (pairs.get(name) ?? 0) + change);
    }
    // Every distinct edge identity, constraint or triangle side, counts once against its vertex pair.
    const counted: Set<string> = new Set();
    for (const segment of constraints) {
      const name: string = AutoMovieEngineSolidMeshConstraints.turnKey(
        segment.a,
        segment.b,
        segment.turn,
      );
      if (counted.has(name)) continue;
      counted.add(name);
      count(segment.a, segment.b, 1);
    }
    const sides: Map<string, LegalizeSolidMeshSide[]> = new Map();
    function attach(triangle: number): IAutoMovieResult<undefined> {
      for (let corner: number = 0; corner < 3; corner++) {
        const name: string = legalizeSolidMeshEdge(result[triangle]!, corner);
        const owners: LegalizeSolidMeshSide[] = sides.get(name) ?? [];
        if (owners.length === 0 && !fixed.has(name)) {
          const t: IAutoMovieSolidMeshPlan.ITriangle = result[triangle]!;
          count(t.vertices[corner]!, t.vertices[(corner + 1) % 3]!, 1);
        }
        owners.push({ triangle, corner });
        if (owners.length > 2)
          return {
            success: false,
            reason: "legalization needs manifold diagonal incidence",
          };
        sides.set(name, owners);
      }
      return { success: true, value: undefined };
    }
    function detach(triangle: number): void {
      for (let corner: number = 0; corner < 3; corner++) {
        const name: string = legalizeSolidMeshEdge(result[triangle]!, corner);
        const owners: LegalizeSolidMeshSide[] = (sides.get(name) ?? []).filter(
          (side: LegalizeSolidMeshSide): boolean => side.triangle !== triangle,
        );
        if (owners.length === 0) {
          sides.delete(name);
          if (!fixed.has(name)) {
            const t: IAutoMovieSolidMeshPlan.ITriangle = result[triangle]!;
            count(t.vertices[corner]!, t.vertices[(corner + 1) % 3]!, -1);
          }
        } else sides.set(name, owners);
      }
    }
    for (let triangle: number = 0; triangle < result.length; triangle++) {
      const attached: IAutoMovieResult<undefined> = attach(triangle);
      if (!attached.success) return attached;
    }

    const queue: string[] = [];
    const queued: Set<string> = new Set();
    function enqueue(name: string): void {
      if (fixed.has(name) || queued.has(name)) return;
      queued.add(name);
      queue.push(name);
    }
    for (let triangle: number = 0; triangle < result.length; triangle++)
      for (let corner: number = 0; corner < 3; corner++)
        enqueue(legalizeSolidMeshEdge(result[triangle]!, corner));
    const distinct: number = new Set(
      result.flatMap(
        (t: IAutoMovieSolidMeshPlan.ITriangle): number[] => t.vertices,
      ),
    ).size;
    const limit: number = (distinct * (distinct - 1)) / 2;
    let flips: number = 0;
    for (let cursor: number = 0; cursor < queue.length; cursor++) {
      const name: string = queue[cursor]!;
      queued.delete(name);
      const owners: LegalizeSolidMeshSide[] | undefined = sides.get(name);
      if (owners === undefined || owners.length !== 2) continue;
      const made:
        | [IAutoMovieSolidMeshPlan.ITriangle, IAutoMovieSolidMeshPlan.ITriangle]
        | null = flip(
          vertices,
          result,
          owners[0]!,
          owners[1]!,
          period,
          indexed,
          scale,
          local,
        );
      if (made === null) continue;
      const apart: string = AutoMovieEngineSolidMeshConstraints.pairKey(
        made[0].vertices[1],
        made[0].vertices[2],
      );
      if (occupied?.has(apart) === true || (pairs.get(apart) ?? 0) !== 0)
        continue;
      if (++flips > limit)
        return {
          success: false,
          reason: `legalization exceeded Lawson's ${limit} flips for ${distinct} vertices; the incidence is inconsistent`,
        };
      const first: number = owners[0]!.triangle;
      const second: number = owners[1]!.triangle;
      detach(first);
      detach(second);
      result[first] = made[0];
      result[second] = made[1];
      for (const triangle of [first, second]) {
        const attached: IAutoMovieResult<undefined> = attach(triangle);
        if (!attached.success) return attached;
      }
      for (const triangle of [first, second])
        for (let corner: number = 0; corner < 3; corner++) {
          const side: string = legalizeSolidMeshEdge(result[triangle]!, corner);
          if (side !== legalizeSolidMeshEdge(made[0], 1)) enqueue(side);
        }
    }
    return { success: true, value: result };
  }

  /**
   * Turn the construction curves of one built form into inspection marks that
   * follow the scene object the form was built into.
   *
   * Each curve becomes one polyline mark, closed for a section ring, of kind
   * `curve/section`, `curve/guide` or `curve/axis`. Its path is `anchor`
   * followed by the curve's `id`, such as `hero/torso/section/3`, so a pattern
   * that selects the form's object selects its curves, and one pattern can name
   * one ring. The curve's points are the form at rest in the object's local
   * frame, which is why the object is the anchor. A curve the sampler flagged
   * stays flagged.
   *
   * | Kind            | Label           | Colour         |
   * | --------------- | --------------- | -------------- |
   * | `curve/section` | `section curve` | Blue `59a0f4`  |
   * | `curve/guide`   | `guide curve`   | Green `59cb89` |
   * | `curve/axis`    | `axis curve`    | Cyan `00e5ff`  |
   *
   * ```ts
   * const marks = markConstructionCurves(
   *   sampleConstructionCurves(realization),
   *   "hero",
   * );
   * ```
   *
   * @param curves The curves of one form, as `sampleConstructionCurves` returns
   *   them.
   * @param anchor Path of the scene object the form was built into, or the
   *   empty string for the scene root.
   * @returns One mark per curve, in the curves' order.
   */
  export function markConstructionCurves(
    curves: readonly IAutoMovieConstructionCurve[],
    anchor: string,
  ): IAutoMovieMark[] {
    return curves.map(
      (curve: IAutoMovieConstructionCurve): IAutoMovieMark => ({
        path: anchor === "" ? curve.id : `${anchor}/${curve.id}`,
        kind: `curve/${curve.kind}`,
        label: LEGEND[curve.kind].label,
        color: LEGEND[curve.kind].color,
        shape: { type: "polyline", points: curve.points, closed: curve.closed },
        flagged: curve.flagged,
        anchor,
      }),
    );
  }

  /** Read exposed source-domain cycles from the complete positive index plan. */
  export function openSolidMesh(
    chart: ReadonlyMap<number, readonly [number, number]>,
    triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
    constraints: readonly IAutoMovieSolidMeshConstraints.IEdge[],
    trimCount: number,
    domainCount: number,
    first: number,
    last: number,
    period?: number,
  ): IAutoMovieResult<IAutoMovieOpenSolidMeshResult> {
    const provenance: Map<string, IAutoMovieSolidMeshConstraints.IEdge> = new Map(
      constraints.map(
        (
          edge: IAutoMovieSolidMeshConstraints.IEdge,
        ): [string, IAutoMovieSolidMeshConstraints.IEdge] => [
          AutoMovieEngineSolidMeshConstraints.key(edge),
          edge,
        ],
      ),
    );
    const uses: Map<string, Edge> = new Map();
    const counts: Map<string, number> = new Map();
    for (const triangle of triangles)
      for (let k: number = 0; k < 3; k++) {
        const next: number = (k + 1) % 3;
        const edge: Edge = {
          a: triangle.vertices[k]!,
          b: triangle.vertices[next]!,
          turn: triangle.lifts[next]! - triangle.lifts[k]!,
          domain: false,
        };
        const identity: string = AutoMovieEngineSolidMeshConstraints.key(edge);
        const count: number = (counts.get(identity) ?? 0) + 1;
        counts.set(identity, count);
        const previous: Edge | undefined = uses.get(identity);
        if (
          count > 2 ||
          (previous !== undefined &&
            !(
              previous.a === edge.b &&
              previous.b === edge.a &&
              previous.turn === -edge.turn
            ))
        )
          return {
            success: false,
            reason: "triangle edge has nonmanifold or equally directed incidence",
          };
        if (previous === undefined) uses.set(identity, edge);
        else uses.delete(identity);
      }
    for (const entry of uses) {
      const [identity, edge]: [string, Edge] = entry;
      const source: IAutoMovieSolidMeshConstraints.IEdge | undefined =
        provenance.get(identity);
      if (source === undefined)
        return {
          success: false,
          reason: "unpaired triangle edge has no source constraint",
        };
      const trim: boolean = source.sources.some(
        (index: number): boolean => index < trimCount,
      );
      const domain: boolean = source.sources.some(
        (index: number): boolean =>
          index >= trimCount && index < trimCount + domainCount,
      );
      if (!trim && !domain)
        return {
          success: false,
          reason: "retained-grid boundary was not joined to its residual source",
        };
      edge.domain = domain && !trim;
    }
    const edges: Edge[] = [...uses.values()];
    const walks: IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[]> =
      AutoMovieEngineSolidMeshIncidence.walks(chart, edges, period);
    if (!walks.success) return walks;
    const claimed: Set<string> = new Set();
    const cycles: IAutoMovieSolidMesh.IOpen[] = [];
    let partial: boolean = false;
    for (const walk of walks.value) {
      const boundary: Edge[] = walk.vertices.map(
        (id: number, k: number): Edge => ({
          a: id,
          b: walk.vertices[(k + 1) % walk.vertices.length]!,
          turn: (walk.lifts[k + 1] ?? walk.winding) - walk.lifts[k]!,
          domain: false,
        }),
      );
      const selected: boolean[] = boundary.map((edge: Edge): boolean => {
        const actual: Edge | undefined = uses.get(
          AutoMovieEngineSolidMeshConstraints.key(edge),
        );
        return (
          actual !== undefined &&
          actual.a === edge.a &&
          actual.b === edge.b &&
          actual.turn === edge.turn
        );
      });
      if (!selected.some((value: boolean): boolean => value)) continue;
      if (!selected.every((value: boolean): boolean => value))
        return {
          success: false,
          reason: "exposed boundary has incompatible directed incidences",
        };
      for (const edge of boundary)
        claimed.add(AutoMovieEngineSolidMeshConstraints.key(edge));
      if (
        !boundary.some(
          (edge: Edge): boolean =>
            uses.get(AutoMovieEngineSolidMeshConstraints.key(edge))!.domain,
        )
      )
        continue;
      const points: [number, number][] = [];
      for (let k: number = 0; k < walk.vertices.length; k++) {
        const point: readonly [number, number] | undefined = chart.get(
          walk.vertices[k]!,
        );
        if (point === undefined)
          return {
            success: false,
            reason: "open boundary has no native face occurrence",
          };
        const phase: number = point[1] + walk.lifts[k]! * (period ?? 0);
        points.push([point[0], phase]);
      }
      const end: "bottom" | "top" | null =
        period === undefined
          ? null
          : points.every(
            (point: [number, number]): boolean => point[0] === first,
          )
            ? "bottom"
            : points.every(
              (point: [number, number]): boolean => point[0] === last,
            )
              ? "top"
              : null;
      if (
        period !== undefined &&
        (end === null || Math.abs(walk.winding) !== 1)
      ) {
        partial = true;
        continue;
      }
      cycles.push({
        vertices: [...walk.vertices],
        chart: points,
        winding: walk.winding,
        end,
      });
    }
    if (
      edges.some(
        (edge: Edge): boolean =>
          !claimed.has(AutoMovieEngineSolidMeshConstraints.key(edge)),
      )
    )
      return {
        success: false,
        reason:
          "exposed domain boundary was not claimed by one positive native walk",
      };
    return { success: true, value: { cycles, partial } };
  }

  /**
   * Compute the exact orientation sign of three finite XY chart points.
   *
   * A conservative arithmetic filter accepts a determinant separated from its
   * rounding error. Ambiguous, underflowed or overflowed arithmetic is
   * evaluated as an integer determinant after the six binary64 inputs are
   * placed on one common dyadic grid. This decides the represented points,
   * without a geometric tolerance, coordinate rounding, snapping or new
   * intersection construction.
   *
   * @param a First point in the common chart frame.
   * @param b Second point in the same chart frame and units.
   * @param c Third point in the same chart frame and units.
   * @returns +1 for counterclockwise, -1 for clockwise and 0 for exact
   *   collinearity.
   */
  export function orientSolidChart(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
    c: Readonly<AutoMovieVector2Tuple>,
  ): number {
    const ax: number = a[0];
    const ay: number = a[1];
    const bx: number = b[0];
    const by: number = b[1];
    const cx: number = c[0];
    const cy: number = c[1];

    // Axis-aligned constraints need only order comparisons, even at extreme scales.
    if (ax === bx)
      return (by > ay ? 1 : by < ay ? -1 : 0) * (cx > ax ? -1 : cx < ax ? 1 : 0);
    if (ay === by)
      return (bx > ax ? 1 : bx < ax ? -1 : 0) * (cy > ay ? 1 : cy < ay ? -1 : 0);
    const x0: number = ax - cx;
    const y0: number = ay - cy;
    const x1: number = bx - cx;
    const y1: number = by - cy;

    // A point that shares a coordinate with `c` makes one product of the
    // determinant exactly zero: a difference of two finite doubles is zero only
    // when they are equal, and otherwise carries its true sign even when it
    // rounds, underflows to a subnormal or overflows. The determinant's sign is
    // then the other product's, read from signs alone. Points of one grid share
    // coordinates all the time, and without this they all took the integer path.
    if (x0 === 0 || y1 === 0) return 0 - Math.sign(y0) * Math.sign(x1);
    if (y0 === 0 || x1 === 0) return 0 + Math.sign(x0) * Math.sign(y1);
    const left: number = x0 * y1;
    const right: number = y0 * x1;
    const determinant: number = left - right;
    const bound: number = 8 * Number.EPSILON * (Math.abs(left) + Math.abs(right));

    // The filter's relative-error premise excludes subnormal intermediates.
    // Underflowed products take the exact path too, rather than hiding underflow.
    if (
      normal(x0) &&
      normal(y0) &&
      normal(x1) &&
      normal(y1) &&
      normal(left) &&
      normal(right) &&
      bound > 0 &&
      Math.abs(determinant) > bound
    )
      return determinant > 0 ? 1 : -1;
    const values: bigint[] = finiteBinary64Grid([ax, ay, bx, by, cx, cy]);
    const exact: bigint =
      (values[2]! - values[0]!) * (values[5]! - values[1]!) -
      (values[3]! - values[1]!) * (values[4]! - values[0]!);
    return exact > 0n ? 1 : exact < 0n ? -1 : 0;
  }

  /**
   * Select a represented left-side probe with an independently checked
   * corridor.
   *
   * A boundary walk is one face cycle: the face lies on the left of every one
   * of its edges, so a probe witnessed beside any edge reads that face's
   * membership. The edges are tried in walk order and the first witnessed
   * corridor is returned. Reading the first edge alone failed where a curve met
   * a straight constraint at a grazing angle: the curve's last vertex stood
   * 1e-14 off the line, a few units of the last place at the chart's scale, so
   * its short edge to the line had no represented corridor on either side,
   * though the face beside every other edge of the same walk was wide.
   */
  export function probeSolidMesh(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    walk: IAutoMovieSolidMeshIncidence.IWalk,
    period: number | undefined,
  ): IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> {
    const count: number = walk.vertices.length;
    if (count === 0)
      return { success: false, reason: "visibility has an empty boundary walk" };
    for (let k: number = 0; k < count; k++) {
      // Edge k from the walk's k-th vertex to the next, read in the cover image where the k-th vertex is unlifted.
      const next: number = (k + 1) % count;
      const turn: number =
        (next === 0 ? walk.winding : walk.lifts[next]!) - walk.lifts[k]!;
      const found: IAutoMovieResult<Readonly<AutoMovieVector2Tuple> | null> =
        corridor(
          vertices,
          edges,
          { a: walk.vertices[k]!, b: walk.vertices[next]!, turn },
          period,
        );
      if (!found.success) return found;
      const point: Readonly<AutoMovieVector2Tuple> | null = found.value;
      if (point !== null)
        return {
          success: true,
          value:
            k === 0 || walk.lifts[k] === 0
              ? point
              : [point[0], point[1] + walk.lifts[k]! * (period ?? 0)],
        };
    }
    return {
      success: false,
      reason: "visibility left-side probe has no admitted represented corridor",
    };
  }

  /**
   * Apply one explicitly requested C2 material rotation to an admitted base
   * axis.
   *
   * Input stations are millimetres. At `to`, the target's normal-plane
   * components determine the shortest signed angle from base u towards v, with
   * positive pi for the exact half turn. The shared scalar source's two knots
   * have zero normalized first/second jets, giving the quintic 10t^3-15t^4+6t^5
   * without another interpolator. Before from the base frame is returned
   * unchanged; after to its constant material rotation is transported by that
   * same base axis. Origin and normal plane are preserved throughout.
   *
   * Direction admission reuses the jointed initial-up policy: relative normal
   * projection must exceed 1e-9, limiting projection condition number to below
   * 1e9. This rejects some nonparallel directions. For endpoint components
   * (c,s), their first-order angle perturbation is bounded by
   * hypot(dc,ds)/hypot(c,s); a small projected norm amplifies input, frame and
   * dot-product error. This numerical conditioning policy is not an anatomical
   * tolerance, an exact-zero test or a universal absolute angle-accuracy
   * guarantee. The supplied base must already be an admitted orthonormal C2
   * axis. Its analytic-jet support, when present, is carried through the same
   * rotation in station or a requested pole coordinate; this wrapper does not
   * repair the base centreline. Queries use finite stations.
   *
   * @param base Admitted C2 orthonormal frame function.
   * @param from Finite transition start station, mm.
   * @param to Finite transition end station, mm, strictly greater than from.
   * @param up Signed endpoint target in the construction frame; direction only.
   * @returns Rotated axis or the named station/target/source admission failure.
   */
  export function rollViewAxis(
    base: IAutoMovieViewAxis.IAxis,
    from: number,
    to: number,
    up: AutoMovieVector3Tuple,
  ): IAutoMovieResult<IAutoMovieViewAxis.IAxis> {
    // The separation `to - from` overflows binary64 where the stations straddle
    // zero farther apart than the largest double.
    if (to <= from || (from < 0 && to > Number.MAX_VALUE + from))
      return {
        success: false,
        reason:
          "material roll needs increasing stations with positive separation",
      };
    if (up.length !== 3)
      return {
        success: false,
        reason: "material roll target is not a three-component direction",
      };
    const scale: number = Math.max(...up.map(Math.abs));
    if (scale <= 0)
      return { success: false, reason: "material roll target is zero" };
    const target: AutoMovieVector3Tuple = up.map(
      (value: number): number => value / scale,
    ) as AutoMovieVector3Tuple;
    const end: IAutoMovieLoftSectionFrame = base.at(to);
    if (end.u.length !== 3 || end.v.length !== 3)
      return {
        success: false,
        reason: "material roll endpoint has no base normal plane",
      };
    const cosine: number = end.u.reduce(
      (sum: number, value: number, i: number): number => sum + value * target[i]!,
      0,
    );
    const sine: number = end.v.reduce(
      (sum: number, value: number, i: number): number => sum + value * target[i]!,
      0,
    );
    const projection: number = Math.hypot(cosine, sine);
    const targetNorm: number = Math.hypot(...target);
    if (projection <= MINIMUM_RELATIVE_NORMAL * targetNorm)
      return {
        success: false,
        reason: `material roll target relative normal projection ${projection / targetNorm} must exceed ${MINIMUM_RELATIVE_NORMAL} for direction conditioning`,
      };
    const measured: number = Math.atan2(sine, cosine);
    const angle: number = measured === -Math.PI ? Math.PI : measured;
    if (angle === 0) return { success: true, value: base };
    const prepared: IAutoMovieViewOutline.IResult =
      AutoMovieEngineViewOutline.create({
        knots: [
          {
            site: "material roll start",
            station: from,
            value: 0,
            jet: { first: 0, second: 0 },
          },
          {
            site: "material roll end",
            station: to,
            value: angle,
            jet: { first: 0, second: 0 },
          },
        ],
      });
    if (!prepared.success)
      return {
        success: false,
        reason: `material roll ${prepared.contract}: ${prepared.detail}`,
      };
    const source: IAutoMovieViewOutline.IOutline = prepared.value;

    /*
     * Preserve the base origin/normal plane while reading the prepared rotation
     * at a finite station.
     */
    function at(station: number): IAutoMovieLoftSectionFrame {
      const frame: IAutoMovieLoftSectionFrame = base.at(station);
      if (station <= from) return frame;
      let rotation: number = angle;
      if (station < to) {
        const result: IAutoMovieResult<number> = AutoMovieEngineViewOutlineRead.value(
          source,
          station,
        );
        if (!result.success)
          throw new Error(`material roll source: ${result.reason}`);
        rotation = result.value;
      }
      const c: number = Math.cos(rotation);
      const s: number = Math.sin(rotation);
      return {
        origin: frame.origin,
        u: frame.u.map(
          (value: number, i: number): number => c * value + s * frame.v[i]!,
        ) as AutoMovieVector3Tuple,
        v: frame.v.map(
          (value: number, i: number): number => c * value - s * frame.u[i]!,
        ) as AutoMovieVector3Tuple,
      };
    }
    const value: IAutoMovieViewAxis.IAxis = {
      at,
      ...(base.jet === undefined
        ? {}
        : {
            jet: (
              station: number,
              parameter?: IAutoMovieConstructionOutlineParameter,
            ): IAutoMovieViewAxisJet.IJet | null => {
              const frame: IAutoMovieViewAxisJet.IJet | null = base.jet!(
                station,
                parameter,
              );
              if (frame === null) return null;
              const result: IAutoMovieResult<IAutoMovieViewOutline.IReading> =
                AutoMovieEngineViewOutlineRead.at(
                  source,
                  Math.min(to, Math.max(from, station)),
                );
              if (!result.success)
                throw new Error(`material roll source: ${result.reason}`);
              const reading: IAutoMovieViewOutline.IReading = result.value;
              if (reading.stationJet === null) return null;
              const inverse: [number, number] | null =
                AutoMovieEngineViewParameter.inverseJet(parameter, station);
              if (inverse === null) return null;
              const active: boolean = station > from && station < to;
              const rate: number = active
                ? reading.stationJet[0] * inverse[0]
                : 0;
              const curvature: number = active
                ? reading.stationJet[1] * inverse[0] * inverse[0] +
                  reading.stationJet[0] * inverse[1]
                : 0;
              const rotation: number =
                station <= from ? 0 : station >= to ? angle : reading.value;
              const c: number = Math.cos(rotation);
              const s: number = Math.sin(rotation);
              const value: IAutoMovieLoftSectionFrame =
                station <= from
                  ? frame.value
                  : {
                      origin: frame.value.origin,
                      u: frame.value.u.map(
                        (component: number, k: number): number =>
                          c * component + s * frame.value.v[k]!,
                      ) as AutoMovieVector3Tuple,
                      v: frame.value.v.map(
                        (component: number, k: number): number =>
                          c * component - s * frame.value.u[k]!,
                      ) as AutoMovieVector3Tuple,
                    };
              const first: IAutoMovieLoftSectionFrame = {
                origin: [...frame.first.origin],
                u: [0, 0, 0],
                v: [0, 0, 0],
              };
              const second: IAutoMovieLoftSectionFrame = {
                origin: [...frame.second.origin],
                u: [0, 0, 0],
                v: [0, 0, 0],
              };

              // Differentiate uR=c*u+s*v and vR=c*v-s*u using the same scalar roll.
              for (let k: number = 0; k < 3; k++) {
                const du: number = c * frame.first.u[k]! + s * frame.first.v[k]!;
                const dv: number = c * frame.first.v[k]! - s * frame.first.u[k]!;
                first.u[k] = du + rate * value.v[k]!;
                first.v[k] = dv - rate * value.u[k]!;
                second.u[k] =
                  c * frame.second.u[k]! +
                  s * frame.second.v[k]! +
                  2 * rate * dv +
                  curvature * value.v[k]! -
                  rate * rate * value.u[k]!;
                second.v[k] =
                  c * frame.second.v[k]! -
                  s * frame.second.u[k]! -
                  2 * rate * du -
                  curvature * value.u[k]! -
                  rate * rate * value.v[k]!;
              }
              return { value, first, second };
            },
          }),
    };
    return { success: true, value };
  }

  /**
   * Binary64 root candidates of a source polynomial of degree at most nine
   * inside the unit interval.
   *
   * Derivative-root candidates partition intervals before 60 bisections. A cut
   * whose residual is within 64 epsilon times the normalized coefficient sum is
   * retained as a multiple-root observation. Constant polynomials have no
   * isolated roots. Ill-conditioned or nearby multiple roots need not be
   * separated; near-zero cuts may add observations. This is not an interval
   * certificate or a root-completeness guarantee.
   *
   * @param coefficients Finite coefficients in increasing power order, at most
   *   ten; empty or constant rows return no isolated roots. Invalid rows throw
   *   RangeError.
   */
  export function rootsViewPolynomial(coefficients: readonly number[]): number[] {
    if (coefficients.length > 10)
      throw new RangeError(
        "source polynomial roots need at most ten coefficients (degree at most nine)",
      );
    const magnitude: number = Math.max(...coefficients.map(Math.abs));
    if (magnitude === 0) return [];
    const c: number[] = coefficients.map((v: number): number => v / magnitude);
    while (c.length > 1 && c[c.length - 1] === 0) c.pop();
    if (c.length <= 1) return [];
    if (c.length === 2) {
      const root: number = -c[0]! / c[1]!;
      return root > 0 && root < 1 ? [root] : [];
    }
    function value(t: number): number {
      let y: number = 0;
      for (let i: number = c.length - 1; i >= 0; i--) y = y * t + c[i]!;
      return y;
    }
    const cuts: number[] = [
      0,
      ...rootsViewPolynomial(
        c.slice(1).map((v: number, i: number): number => (i + 1) * v),
      ),
      1,
    ];
    const tolerance: number =
      64 *
      Number.EPSILON *
      c.reduce((sum: number, v: number): number => sum + Math.abs(v), 0);
    const roots: number[] = cuts.filter(
      (t: number): boolean => t > 0 && t < 1 && Math.abs(value(t)) <= tolerance,
    );
    for (let i: number = 0; i + 1 < cuts.length; i++) {
      let lo: number = cuts[i]!;
      let hi: number = cuts[i + 1]!;
      const sign: number = Math.sign(value(lo));
      if (
        sign === 0 ||
        Math.sign(value(hi)) === 0 ||
        sign === Math.sign(value(hi))
      )
        continue;
      for (let k: number = 0; k < 60; k++) {
        const middle: number = (lo + hi) / 2;
        if (Math.sign(value(middle)) === sign) lo = middle;
        else hi = middle;
      }
      const root: number = (lo + hi) / 2;
      if (root > 0 && root < 1) roots.push(root);
    }
    return [...new Set(roots)].sort((a: number, b: number): number => a - b);
  }

  /**
   * Binary64 zero candidates of P(t)+amplitude_sin(offset+span_t) on a closed
   * subinterval of [0,1].
   *
   * P has degree at most four and the angular interval lies in [0,pi]. After
   * degree(P)+1 derivatives only a sine or cosine remains, whose interior zeros
   * are known. Recursing back partitions each derivative into monotone
   * intervals; sign-changing brackets are bisected, while near-zero derivative
   * cuts retain multiple-root observations. The sine is evaluated as sine,
   * never fitted to a polynomial. This is a numerical critical-point
   * observation, not an interval certificate: roots closer than floating-point
   * resolution and near-multiple residuals need not be separately resolved.
   *
   * @param coefficients Finite polynomial coefficients in increasing power
   *   order, one through five.
   * @param offset Angular parameter at t=0, radians.
   * @param span Positive angular parameter interval, radians, wholly inside
   *   [0,pi].
   * @param amplitude Finite sine coefficient in the same units as P.
   * @param interval Requested closed local parameter subinterval.
   * @returns Interior root candidates or the numerical premise that failed.
   */
  export function rootsViewSinPolynomial(
    coefficients: readonly number[],
    offset: number,
    span: number,
    amplitude: number,
    interval: readonly [number, number] = [0, 1],
  ): IAutoMovieResult<number[]> {
    if (
      coefficients.length < 1 ||
      coefficients.length > 5 ||
      span <= 0 ||
      offset < 0 ||
      offset + span > Math.PI ||
      interval[0] < 0 ||
      interval[0] >= interval[1] ||
      interval[1] > 1
    )
      return {
        success: false,
        reason:
          "affine source root needs degree-four terms and an increasing angular subinterval inside [0,pi]",
      };
    if (amplitude === 0)
      return {
        success: true,
        value: rootsViewPolynomial(coefficients).filter(
          (root: number): boolean => root > interval[0] && root < interval[1],
        ),
      };
    const magnitude: number = Math.max(
      Math.abs(amplitude),
      ...coefficients.map(Math.abs),
    );
    const polynomial: number[] = coefficients.map(
      (value: number): number => value / magnitude,
    );
    const sine: number = amplitude / magnitude;
    if (
      sine === 0 ||
      polynomial.some(
        (value: number, i: number): boolean =>
          value === 0 && coefficients[i] !== 0,
      )
    )
      return {
        success: false,
        reason:
          "affine source derivative terms cannot share a representable normalized scale",
      };
    while (polynomial.length > 1 && polynomial.at(-1) === 0) polynomial.pop();
    const rows: number[][] = [polynomial];
    const amplitudes: number[] = [sine];
    for (let order: number = 1; order <= polynomial.length; order++) {
      rows.push(
        rows[order - 1]!.slice(1).map(
          (value: number, i: number): number => (i + 1) * value,
        ),
      );
      amplitudes.push(amplitudes[order - 1]! * span);
      if (amplitudes[order] === 0)
        return {
          success: false,
          reason:
            "affine source trigonometric derivatives are not finitely representable",
        };
    }
    function value(order: number, t: number): number {
      let result: number = 0;
      const row: readonly number[] = rows[order]!;
      for (let i: number = row.length - 1; i >= 0; i--)
        result = result * t + row[i]!;
      const angle: number = offset + span * t;
      const wave: number = order % 2 === 0 ? Math.sin(angle) : Math.cos(angle);
      return result + (order % 4 < 2 ? 1 : -1) * amplitudes[order]! * wave;
    }
    function roots(order: number): number[] {
      if (order === polynomial.length) {
        const angle: number = order % 2 === 0 ? 0 : Math.PI / 2;
        const root: number = (angle - offset) / span;
        return root > interval[0] && root < interval[1] ? [root] : [];
      }
      const cuts: number[] = [interval[0], ...roots(order + 1), interval[1]];
      const tolerance: number =
        64 *
        Number.EPSILON *
        (rows[order]!.reduce(
          (sum: number, coefficient: number): number =>
            sum + Math.abs(coefficient),
          0,
        ) +
          Math.abs(amplitudes[order]!));
      const found: number[] = cuts.filter(
        (t: number): boolean =>
          t > interval[0] &&
          t < interval[1] &&
          Math.abs(value(order, t)) <= tolerance,
      );
      for (let i: number = 0; i + 1 < cuts.length; i++) {
        let lo: number = cuts[i]!;
        let hi: number = cuts[i + 1]!;
        const sign: number = Math.sign(value(order, lo));
        const lastSign: number = Math.sign(value(order, hi));
        if (sign === 0 || lastSign === 0 || sign === lastSign) continue;
        for (let step: number = 0; step < 64; step++) {
          const middle: number = lo + (hi - lo) / 2;
          if (middle === lo || middle === hi) break;
          const at: number = value(order, middle);
          if (at === 0) {
            lo = middle;
            hi = middle;
            break;
          }
          if (Math.sign(at) === sign) lo = middle;
          else hi = middle;
        }
        const root: number = lo + (hi - lo) / 2;
        if (root > interval[0] && root < interval[1]) found.push(root);
      }
      return [...new Set(found)].sort((a: number, b: number): number => a - b);
    }
    return { success: true, value: roots(0) };
  }

  /**
   * Sample the construction lines of every lofted chain of a realization as
   * polylines in metres: its section rings, its four guide rails and its axis,
   * so an inspection can draw what a form was built from.
   *
   * Each chain is read through the surface of its own name, a map from station
   * in millimetres and phase in radians to a point in millimetres, through
   * `point` when the surface has one and `jet(...).p` otherwise. The chain's
   * owned station range is the surface's `domain`, or its first to last layer
   * when the surface names none. Points are divided by
   * `AutoMovieEngineConstructionViews.SCALE`, so they come out in metres in the
   * construction tree's frame.
   *
   * A `section` is the closed ring at one principal layer station inside the
   * owned range, sampled at `options.phases` uniform phases starting at phase
   * 0, and its id carries the layer's ordinal in the chain. A `guide` is the
   * open rail at one quarter phase, `0`, `pi / 2`, `pi` and `3 pi / 2` for
   * quarters 0 to 3. The `axis` is the open line through the mean of each
   * ring's samples. Guides and axis share one station list: both ends of the
   * owned range, every layer station inside it, and `options.steps` equal
   * subdivisions of each interval between consecutive ones, in ascending order.
   * A guide point is its ring's sample at that quarter, so guide 0 passes
   * through the first point of every section.
   *
   * The axis is the centroid line of the sampled rings, the plain mean of
   * uniform-phase samples. It is not the authored frame origin of the chain,
   * which a section need not surround evenly, and it is neither the arc-length
   * nor the area centroid of the ring.
   *
   * A sample with a non-finite component is left out and flags its curve. An
   * axis point is left out, and the axis flagged, whenever its ring has such a
   * sample. A curve left with fewer than two points is not returned. Every
   * curve of a chain whose name equals a diagnostic's `node` is flagged. Curves
   * come chain by chain in the realization's order: sections in layer order,
   * guides 0 to 3, then the axis.
   *
   * It throws an `Error` unless `phases` is a safe integer of at least 8 that
   * four divides and `steps` is a positive safe integer. It also throws for a
   * missing named surface or an unordered station range. Errors from the
   * original surface propagate.
   *
   * @param realization The chains, their surfaces and the diagnostics of one
   *   realization. It is read and not changed.
   * @param options `phases` is the samples per ring, default 48. `steps` is the
   *   subdivisions of each station interval along a guide and the axis, default
   *   8.
   * @returns The curves of every chain, in the documented order.
   */
  export function sampleConstructionCurves(
    realization: Pick<
      IAutoMovieConstructionRealization.IRealization,
      "chains" | "surfaces" | "diagnostics"
    >,
    options?: IAutoMovieSampleConstructionCurves.IOptions,
  ): IAutoMovieConstructionCurve[] {
    /*
     * Samples per ring.
     */
    const phases: number = options?.phases ?? 48;

    /*
     * Subdivisions of each station interval along a guide and the axis.
     */
    const steps: number = options?.steps ?? 8;

    // Four must divide the phase count so that every quarter phase is one of the ring's own samples.
    if (phases < 8 || phases % 4 !== 0)
      throw new Error(
        `sampleAutoMovieConstructionCurves: phases ${phases} is not at least 8 and divisible by four`,
      );
    if (steps < 1)
      throw new Error(
        `sampleAutoMovieConstructionCurves: steps ${steps} is not positive`,
      );

    /*
     * Names of the nodes a diagnostic was reported on.
     */
    const blamed: Set<string> = new Set();
    for (const diagnostic of realization.diagnostics) blamed.add(diagnostic.node);

    /*
     * Surface by name; the first of a name wins, which is the chain's own, listed
     * before any blend's.
     */
    const surfaces: Map<string, IAutoMovieSolidSurface> = new Map();
    for (const surface of realization.surfaces)
      if (!surfaces.has(surface.name)) surfaces.set(surface.name, surface);

    /*
     * Every chain's curves, in the realization's chain order.
     */
    const curves: IAutoMovieConstructionCurve[] = [];
    for (const chain of realization.chains) {
      /*
       * The chain's lofted surface.
       */
      const surface: IAutoMovieSolidSurface | undefined = surfaces.get(
        chain.name,
      );
      if (surface === undefined)
        throw new Error(
          `sampleAutoMovieConstructionCurves: chain "${chain.name}" has no surface of its name`,
        );
      for (const curve of sampleChain(
        chain,
        surface,
        phases,
        steps,
        blamed.has(chain.name),
      ))
        curves.push(curve);
    }
    return curves;
  }

  /**
   * Ear-remove one admitted positive, zero-winding native boundary walk.
   *
   * The incidence owner supplies a weakly simple face boundary after its hole
   * bridges. Repeated bridge endpoints are the same corner only when both their
   * original ID and cover lift agree. All other vertices, including collinear
   * subdivisions on a proposed diagonal, block the ear. Cover-aware output may
   * span half a phase period; indexed output requires strictly less because it
   * discards the lifts. Exhausted searches return a named failure with the
   * remaining prepared occurrences and edge turns, without another source
   * query.
   *
   * This is the same convex-ear principle used by the repository's trianglesOf,
   * with a different admission boundary: native mixed-unit charts use exact
   * represented-point signs, rather than the free-form region's absolute area
   * tolerance. No free-form geometry predicate or caller is changed.
   *
   * Every ear uses the shorter original occurrence arc, tip ID and lift as its
   * integer key. A periodic cut additionally stays within the maximum phase
   * travel of two adjacent primitives in the supplied original walk, including
   * its bridges. This sampling-locality limit prevents unconstrained long fans;
   * it neither changes a coordinate nor ranks near-equal coordinate groups.
   * Equal keys retain the first occurrence in the supplied linear walk, so
   * arbitrary weak-walk rotation is not promised. Identical occurrence order,
   * IDs/lifts and all admission decisions imply identical integer selections at
   * every length unit. Rounded geometric admission can still differ.
   *
   * Locality remains a bounded heuristic: long primitives/bridges can make it
   * loose, and a valid walk needing a longer diagonal can be refused. It is
   * neither a complete triangulator nor a continuous world chord/normal bound.
   * Optional occupied global endpoint pairs exclude new interior diagonals
   * while original boundary links retain their declared source identity. This
   * does not certify vertex manifoldness or repair inconsistent source
   * correspondence.
   */
  export function triangulateSolidBoundary(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    walk: IAutoMovieSolidMeshIncidence.IWalk,
    period?: number,
    indexed: boolean = false,
    occupied?: ReadonlySet<string>,
  ): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> {
    if (
      walk.winding !== 0 ||
      walk.vertices.length < 3 ||
      walk.vertices.length !== walk.lifts.length
    )
      return {
        success: false,
        reason:
          "kept boundary needs a zero-winding polygon with at least three occurrences",
      };
    if (period !== undefined && period <= 0)
      return {
        success: false,
        reason: "kept boundary needs a positive period",
      };
    const corners: Corner[] = [];
    for (let k: number = 0; k < walk.vertices.length; k++) {
      const id: number = walk.vertices[k]!;
      const lift: number = walk.lifts[k]!;
      const stored: Readonly<AutoMovieVector2Tuple> | undefined =
        vertices.get(id);
      if (stored === undefined || (period === undefined && lift !== 0))
        return {
          success: false,
          reason:
            "kept boundary has an unavailable endpoint or invalid cover occurrence",
        };
      const point: Readonly<AutoMovieVector2Tuple> = [
        stored[0],
        stored[1] + lift * (period ?? 0),
      ];
      corners.push({ id, lift, point, original: stored });
    }
    const working: number[] = corners.map(
      (_: Corner, index: number): number => index,
    );
    const phaseLimit: number =
      period === undefined ? Infinity : locality(corners);

    const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    const links: Map<string, number> = new Map();
    for (let k: number = 0; k < corners.length; k++) {
      const corner: Corner = corners[k]!;
      const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
        corner,
        corners[(k + 1) % corners.length]!,
      );
      const known: number | undefined = links.get(key);
      if (known !== undefined && known !== turn)
        return {
          success: false,
          reason:
            "kept boundary projects distinct cover edges onto the same global pair",
        };
      links.set(key, turn);
    }
    while (working.length >= 3) {
      let at: number = -1;
      let bestArc: number = Infinity;
      let bestId: number = Infinity;
      let bestLift: number = Infinity;
      for (let index: number = 0; index < working.length; index++) {
        const b: Corner = corners[working[index]!]!;
        const gap: number = Math.abs(
          working[(index + working.length - 1) % working.length]! -
            working[(index + 1) % working.length]!,
        );
        const arc: number = Math.min(gap, corners.length - gap);
        if (
          (at >= 0 && !precedes(arc, b, bestArc, bestId, bestLift)) ||
          !ear(
            corners,
            working,
            index,
            period,
            links,
            indexed,
            phaseLimit,
            occupied,
          )
        )
          continue;
        at = index;
        bestArc = arc;
        bestId = b.id;
        bestLift = b.lift;
      }
      if (at < 0)
        return {
          success: false,
          reason: `kept boundary has no admitted native-chart ear; state ${JSON.stringify(
          {
            remaining: working.map(
              (
                index: number,
              ): {
                occurrence: number;
                id: number;
                lift: number;
                point: Readonly<AutoMovieVector2Tuple>;
              } => ({
                occurrence: index,
                id: corners[index]!.id,
                lift: corners[index]!.lift,
                point: corners[index]!.point,
              }),
            ),
            links: [...links],
            period,
          },
        )}`,
        };
      const a: Corner =
        corners[working[(at + working.length - 1) % working.length]!]!;
      const b: Corner = corners[working[at]!]!;
      const c: Corner = corners[working[(at + 1) % working.length]!]!;
      const lifts: [number, number, number] = [
        0,
        b.lift - a.lift,
        c.lift - a.lift,
      ];
      triangles.push({ vertices: [a.id, b.id, c.id], lifts });
      for (const edge of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
          edge[0]!,
          edge[1]!,
        );
        links.set(key, turn);
      }
      working.splice(at, 1);
      if (working.length < 3) break;
    }
    return { success: true, value: triangles };
  }

  /**
   * Check the empty native triangle between a represented edge and a probe.
   *
   * A floating distance is useful for proposing a small probe, but its error is
   * not a topology proof. This reading checks represented boundary vertices and
   * segment intersections on the proposed triangle with exact orientation
   * signs. A successful probe is connected to the edge's open side through that
   * empty triangle. Source endpoints are ignored only by original ID and cover
   * image.
   *
   * Periodic checks use local images for one-period primitives and a probe
   * whose phase range is no larger than one period. Safe integer/image
   * arithmetic is required. This validates the represented local partition, not
   * an interval enclosure of a curved boundary, world distance or arbitrary
   * winding domain.
   */
  export function witnessSolidChartTriangle(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    edge: IAutoMovieSolidMeshConstraints.ISegment,
    probe: Readonly<AutoMovieVector2Tuple>,
    period?: number,
  ): IAutoMovieResult<boolean> {
    const a: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(edge.a);
    const stored: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      edge.b,
    );
    if (a === undefined || stored === undefined)
      return {
        success: false,
        reason: "probe edge has an unavailable original endpoint",
      };
    const b: Readonly<AutoMovieVector2Tuple> = [
      stored[0],
      stored[1] + edge.turn * (period ?? 0),
    ];
    const side: number = orientSolidChart(a, b, probe);
    if (side === 0) return { success: true, value: false };
    const first: Readonly<AutoMovieVector2Tuple> = side > 0 ? a : b;
    const second: Readonly<AutoMovieVector2Tuple> = side > 0 ? b : a;
    const minimum: number = Math.min(a[1], b[1], probe[1]);
    const maximum: number = Math.max(a[1], b[1], probe[1]);
    if (
      period !== undefined &&
      (period <= 0 || maximum - minimum > period * (1 + 16 * Number.EPSILON))
    )
      return { success: true, value: false };
    const middle: number =
      minimum === maximum ? minimum : minimum / 2 + maximum / 2;
    const incident: Set<number> = new Set(
      edges.flatMap(
        (boundary: IAutoMovieSolidMeshConstraints.ISegment): number[] => [
          boundary.a,
          boundary.b,
        ],
      ),
    );
    for (const entry of vertices) {
      const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
      if (!incident.has(id)) continue;
      const shifts: number[] = images(point[1], middle, period);
      for (const lift of shifts) {
        if (
          (id === edge.a && lift === 0) ||
          (id === edge.b && lift === edge.turn)
        )
          continue;
        const lifted: Readonly<AutoMovieVector2Tuple> = [
          point[0],
          point[1] + lift * (period ?? 0),
        ];
        if (
          orientSolidChart(first, second, lifted) >= 0 &&
          orientSolidChart(second, probe, lifted) >= 0 &&
          orientSolidChart(probe, first, lifted) >= 0
        )
          return { success: true, value: false };
      }
    }
    for (const boundary of edges) {
      const c0: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
        boundary.a,
      );
      const storedD: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
        boundary.b,
      );
      if (c0 === undefined || storedD === undefined)
        return {
          success: false,
          reason: "probe constraint has an unavailable original endpoint",
        };
      const d0: Readonly<AutoMovieVector2Tuple> = [
        storedD[0],
        storedD[1] + boundary.turn * (period ?? 0),
      ];
      const centre: number = c0[1] === d0[1] ? c0[1] : c0[1] / 2 + d0[1] / 2;
      const shifts: number[] = images(centre, middle, period);
      for (const lift of shifts) {
        const c: Readonly<AutoMovieVector2Tuple> = [
          c0[0],
          c0[1] + lift * (period ?? 0),
        ];
        const d: Readonly<AutoMovieVector2Tuple> = [
          storedD[0],
          storedD[1] + (lift + boundary.turn) * (period ?? 0),
        ];
        if (
          crosses(a, probe, c, d) ||
          crosses(b, probe, c, d) ||
          isOnSolidChartSegment(c, d, probe)
        )
          return { success: true, value: false };
      }
    }
    return { success: true, value: true };
  }
}

/*
 * Physical value, first and second derivatives of one actual section frame.
 */
type Frames = readonly [
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
];

/*
 * Three world coordinates, in the order retained by the original frame.
 */
type Vector = readonly [number, number, number];

/*
 * A captured whole native generating family, independent of compatibility
 * density.
 */
type Native = Extract<IAutoMovieFamily, { kind: "native" }>;

/*
 * Validate each chain's own density and binding without copying or changing it.
 */
function rows(chain: IAutoMovieLoftChain): string | null {
  if (chain.order <= 0 || chain.layers.length < 2)
    return `The native end of ${chain.name} has no valid section density/domain.`;
  for (let index: number = 0; index < chain.layers.length; index++) {
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    if (index > 0 && layer.y <= chain.layers[index - 1]!.y)
      return `The native chain ${chain.name} has no increasing regular domain.`;
    for (const key of ["coefficients", "slopes", "curvatures"] as const) {
      const row: number[] | undefined = layer[key];
      if (key === "curvatures" && row === undefined) continue;
      if (row === undefined || row.length !== 2 * chain.order)
        return `The native chain ${chain.name} has incompatible density rows.`;
    }
    AutoMovieEngineLoftSectionSource.validate(chain, index, index);
  }
  if (!AutoMovieEngineLoftSection.regular(chain))
    return `The native chain ${chain.name} has unavailable physical2 or an incomplete adjoining law.`;
  return null;
}

/*
 * The declared end is a real principal endpoint, never an interior cut or pole.
 */
function end(
  chain: IAutoMovieLoftChain,
  side: "bottom" | "top",
): IAutoMovieLoftChain.ILayer {
  return chain.layers[side === "bottom" ? 0 : chain.layers.length - 1]!;
}

/*
 * Read complete numeric frame2 and verify any retained callable against its
 * snapshot.
 */
function frames(layer: IAutoMovieLoftChain.ILayer): IAutoMovieResult<Frames> {
  AutoMovieEngineLoftFrameSource.validate(layer);
  if (
    layer.frame === undefined ||
    layer.frameSlopes === undefined ||
    layer.frameCurvatures === undefined
  )
    return {
      success: false,
      reason: "A shared native end needs actual complete frame2.",
    };
  const result: Frames = [
    layer.frame,
    layer.frameSlopes,
    layer.frameCurvatures,
  ];
  for (const frame of result)
    for (const key of ["origin", "u", "v"] as const)
      for (let k: number = 0; k < 3; k++)
        if (frame[key].length !== 3)
          return {
            success: false,
            reason: "A shared native end has incomplete/overflowed frame2.",
          };
  if (layer.frameSource !== undefined) {
    const actual: ReturnType<NonNullable<typeof layer.frameSource.axis.jet>> =
      layer.frameSource.axis.jet!(layer.y);
    if (actual === null)
      return {
        success: false,
        reason: "A shared native end has unavailable actual axis2.",
      };
    const original: Frames = [actual.value, actual.first, actual.second];
    for (let derivative: number = 0; derivative < 3; derivative++)
      for (const key of ["origin", "u", "v"] as const)
        for (let k: number = 0; k < 3; k++)
          if (
            !close(original[derivative]![key][k]!, result[derivative]![key][k]!)
          )
            return {
              success: false,
              reason:
                "The actual native-end axis2 differs from its retained frame2.",
            };
  }
  return { success: true, value: result };
}

/*
 * Absence means the declared zero displacement; present lift needs all actual
 * orders.
 */
function lift(
  layer: IAutoMovieLoftChain.ILayer,
  order: number,
): IAutoMovieResult<readonly number[]> {
  const rows: (number[] | undefined)[] = [
    layer.lift,
    layer.liftSlopes,
    layer.liftCurvatures,
  ];
  if (rows.every((row: number[] | undefined): boolean => row === undefined))
    return { success: true, value: [0, 0, 0] };
  const result: number[] = [];
  for (const row of rows) {
    if (row === undefined || row.length !== order)
      return {
        success: false,
        reason: "A shared native end needs actual complete lift2.",
      };
    for (let q: number = 0; q < row.length; q++)
      if (row[q] !== row[0])
        return {
          success: false,
          reason:
            "Different section orders do not support phase-dependent lift2.",
        };
    result.push(row[0]!);
  }
  return { success: true, value: result };
}

/*
 * Native admission plus nonzero transverse speed certifies every phase of this
 * planar ring.
 */
function regular(
  field: Native,
  frame: Frames,
  displacement: readonly number[],
): string | null {
  const normal: Vector = cross(frame[0].v, frame[0].u);
  const normalFirst: Vector = AutoMovieEngineSolidVector.add(
    cross(frame[1].v, frame[0].u),
    cross(frame[0].v, frame[1].u),
  );
  const size: number = dot(normal, normal);
  const speed: number =
    dot(normal, frame[1].origin) +
    displacement[1]! * size +
    displacement[0]! * dot(normal, normalFirst);
  if (size <= 0 || speed === 0)
    return "The shared native end has a degenerate or nontransverse frame/lift jet.";
  if (dot(normal, frame[1].u) !== 0 || dot(normal, frame[1].v) !== 0)
    return "Different section orders require a boundary plane without normal turning.";

  // The existing native owner admits the full positive curve; this is not a phase-sample equality proof.
  AutoMovieEngineLoftSectionNative.jet(field.inputs)(0);
  return null;
}

/*
 * Permit only binary64 evaluation noise, independently of tessellation or a fit
 * budget.
 */
function close(a: number, b: number): boolean {
  return (
    Math.abs(a - b) <=
    32 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b))
  );
}

/*
 * Oriented plane normal and its derivative use the original unnormalized frame.
 */
function cross(a: Vector, b: Vector): Vector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/*
 * Normal components distinguish transverse motion from an in-plane tangent.
 */
function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/*
 * Kernel world vector, in millimetres per the indicated band derivatives.
 */
type ConstructionKnownPortVector = [number, number, number];

/*
 * Existing kernel consumers make the second coordinate periodic; all mixed
 * orders stay exact.
 */
function transpose(
  value: IAutoMovieSolidSurface.IJet,
): IAutoMovieSolidSurface.IJet {
  return {
    p: value.p,
    u: value.v,
    v: value.u,
    uu: value.vv,
    uv: value.uv,
    vv: value.uu,
  };
}

/*
 * Resolve explicit original owners and material/binding references without
 * inferred aliases.
 */
function side(
  source: IAutoMovieConstructionKnownPortSource,
  input: IAutoMovieConstructionKnownPort.ISide,
): IAutoMovieConstructionKnownPortSide {
  const field: IAutoMovieSolidSurface | undefined = source.fields.get(
    input.field,
  );
  const map: IAutoMovieConstructionKnownPortSource.IMap | undefined =
    source.maps.get(input.map);
  if (
    field === undefined ||
    map === undefined ||
    !input.boundary ||
    !input.material ||
    !input.binding
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port has a missing original field/map/boundary/material/binding owner.",
    );
  return { field: field!, map: map! };
}

/*
 * Read one actual chart and preserve original field Point0 separately from its
 * total2.
 */
function point(
  side: IAutoMovieConstructionKnownPortSide,
  u: number,
  v: number,
): ConstructionKnownPortVector {
  const chart: AutoMovieVector2Tuple = side.map.point(u, v);
  chartPoint(side.field, chart);
  const value: ConstructionKnownPortVector =
    side.field.point?.(chart[0], chart[1]) ??
    side.field.jet(chart[0], chart[1]).p;
  vector(value);
  return [...value];
}

/*
 * Full second-order chain rule of the actual neighboring function with its own
 * C2 map.
 */
function pullback(
  side: IAutoMovieConstructionKnownPortSide,
  u: number,
  v: number,
): IAutoMovieSolidSurface.IJet {
  const map: IAutoMovieConstructionKnownPortSource.IJet | null = side.map.jet(
    u,
    v,
  );
  if (map === null)
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port has unavailable actual chart total2.",
    );
  for (const key of ["p", "u", "v", "uu", "uv", "vv"] as const)
    if (map![key].length !== 2)
      AutoMovieEngineLoftAdmissionError.refuse(
        "A known port has incomplete or overflowed actual chart total2.",
      );
  chartPoint(side.field, map!.p);
  const field: IAutoMovieSolidSurface.IJet = side.field.jet(
    map!.p[0],
    map!.p[1],
  );
  for (const key of ["p", "u", "v", "uu", "uv", "vv"] as const)
    vector(field[key]);

  /*
   * First-order pullback preserves actual map direction and scale.
   */
  function first(a: readonly number[]): ConstructionKnownPortVector {
    return [0, 1, 2].map(
      (k: number): number => field.u[k]! * a[0]! + field.v[k]! * a[1]!,
    ) as ConstructionKnownPortVector;
  }
  /*
   * Hessian pullback includes both original mixed terms and the map Hessian.
   */
  function second(
    a: readonly number[],
    b: readonly number[],
    ab: readonly number[],
  ): ConstructionKnownPortVector {
    return [0, 1, 2].map(
      (k: number): number =>
        field.uu[k]! * a[0]! * b[0]! +
        field.uv[k]! * (a[0]! * b[1]! + a[1]! * b[0]!) +
        field.vv[k]! * a[1]! * b[1]! +
        field.u[k]! * ab[0]! +
        field.v[k]! * ab[1]!,
    ) as ConstructionKnownPortVector;
  }
  return {
    p: [...field.p],
    u: first(map!.u),
    v: first(map!.v),
    uu: second(map!.u, map!.u, map!.uu),
    uv: second(map!.u, map!.v, map!.uv),
    vv: second(map!.v, map!.v, map!.vv),
  };
}

/*
 * Actual source domains reject trials before calling original functions.
 */
function chartPoint(
  field: IAutoMovieSolidSurface,
  point: readonly number[],
): void {
  if (
    point.length !== 2 ||
    (field.domain !== undefined &&
      (point[0]! < field.domain[0] || point[0]! > field.domain[1]))
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port map leaves its actual neighboring field domain.",
    );
}

/*
 * No query with nonfinite total2 or a collapsed tangent plane is a regular band
 * point.
 */
function constructionKnownPortRegular(
  jet: IAutoMovieSolidSurface.IJet,
): IAutoMovieSolidSurface.IJet {
  for (const key of ["p", "u", "v", "uu", "uv", "vv"] as const)
    vector(jet[key]);
  const normal: ConstructionKnownPortVector = [
    jet.u[1] * jet.v[2] - jet.u[2] * jet.v[1],
    jet.u[2] * jet.v[0] - jet.u[0] * jet.v[2],
    jet.u[0] * jet.v[1] - jet.u[1] * jet.v[0],
  ];
  const size: number = Math.hypot(...normal);
  if (size <= 0)
    AutoMovieEngineLoftAdmissionError.refuse(
      "The actual known-port query has no regular tangent plane.",
    );
  return jet;
}

/*
 * Require every actual world component; no missing field is interpreted as
 * zero.
 */
function vector(value: readonly number[]): void {
  if (value.length !== 3)
    AutoMovieEngineLoftAdmissionError.refuse(
      "A known port requires complete actual world vectors.",
    );
}

/*
 * Exact polynomial endpoint-flat weight and its two normalized transverse
 * derivatives.
 */
function weights(v: number): readonly [number, number, number] {
  return [
    v * v * v * (10 - 15 * v + 6 * v * v),
    30 * v * v * (1 - v) * (1 - v),
    60 * v * (1 - v) * (1 - 2 * v),
  ];
}

/*
 * Convex point blend uses the actual fields, without extrapolated boundary
 * jets.
 */
function combine(a: ConstructionKnownPortVector, b: ConstructionKnownPortVector, h: number): ConstructionKnownPortVector {
  return [0, 1, 2].map(
    (k: number): number => (1 - h) * a[k]! + h * b[k]!,
  ) as ConstructionKnownPortVector;
}

/*
 * Product-rule differences carry the weight derivatives in physical world
 * units.
 */
function difference(a: ConstructionKnownPortVector, b: ConstructionKnownPortVector, factor: number): ConstructionKnownPortVector {
  return [0, 1, 2].map(
    (k: number): number => factor * (b[k]! - a[k]!),
  ) as ConstructionKnownPortVector;
}

/*
 * A finite positive interval must also have a representable span.
 */
function constructionKnownPortInterval(domain: readonly [number, number]): boolean {
  return domain[1] > domain[0];
}

/*
 * One caller-owned actual station preparation, independent of output density.
 */
interface Station {
  /*
   * Physical station, kernel millimetres.
   */
  at: number;
  /*
   * Existing numeric Point0 closure; a collapsed original has no regular curve.
   */
  point: ((phase: number) => [number, number]) | null;
  /*
   * Same immutable original values for the independently requested phase
   * capability.
   */
  values: IAutoMovieLoftViewRead.IValues;
  /*
   * Lazy original phase2 does not require physical station2.
   */
  phase: ((phi: number) => IAutoMovieLoftSectionPhase) | undefined;
  /*
   * Lazily prepared actual physical2; failures are never cached as success.
   */
  jet: ((phi: number) => IAutoMovieLoftSectionJet) | undefined;
}

/*
 * Pure AST equality ignores omitted optional undefined properties, preserving
 * array order and every actual scalar value.
 */
function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value: unknown, index: number): boolean =>
        equal(value, b[index]),
      )
    );
  const left: Record<string, unknown> = a as Record<string, unknown>;
  const right: Record<string, unknown> = b as Record<string, unknown>;
  const keys: string[] = Object.keys(left)
    .filter((key: string): boolean => left[key] !== undefined)
    .sort(AutoMovieEngineText.compareCodeUnits);
  const other: string[] = Object.keys(right)
    .filter((key: string): boolean => right[key] !== undefined)
    .sort(AutoMovieEngineText.compareCodeUnits);
  return (
    keys.length === other.length &&
    keys.every(
      (key: string, index: number): boolean =>
        key === other[index] && equal(left[key], right[key]),
    )
  );
}

/*
 * Copy actual frame value/first/second operands without manufacturing absent
 * data.
 */
function frameRow(frame: IAutoMovieLoftSectionFrame): number[] {
  return [...frame.origin, ...frame.u, ...frame.v];
}

/*
 * Actual affine clock scaling applies only to the corresponding derivative
 * order.
 */
function constructionProfileSurfaceScale(
  value: AutoMovieVector2Tuple,
  factor: number,
): AutoMovieVector2Tuple {
  return [factor * value[0], factor * value[1]];
}

function profileKnotFromValley([alongMm, depthMm]: readonly [
  number,
  number,
]): IAutoMovieConstructionSplitSeam.IProfileKnotMm {
  return { alongMm, depthMm };
}

/*
 * Realize a split into more than two (`IAutoMovieConstructionSplit.outer`): the
 * host's open end divided by its nested seams into the children's loops, each
 * spanned to its child's rail by a band (`AutoMovieEngineConstructionSplitBand.fan`),
 * every arc's ring points, every seam's inner points and every rail shared
 * vertex for vertex between the faces that bound them.
 *
 * Each band gives a quarter of its columns to each seam it takes and the rest
 * to its arcs, so the two bands beside a seam read it at the same shares. A
 * broken premise restores the checkpoint and records one diagnostic under the
 * split's name, as a two-way split does.
 *
 * Every fork is one ring vertex, every seam point one vertex read by both its
 * bands, and every cycle names the face across each edge, so no vertex is
 * welded by distance and no child is kept without its siblings. Admission,
 * seams, children and bands come first, then one mutation block of vertices and
 * cycles, linear in children times columns. The body retains the ring, seam and
 * rail vertices, one face per band and its cycles; the checkpoint is released
 * when the node settles.
 */
function fan(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  walk: (node: IAutoMovieConstructionNode) => void,
  report: (node: string, contract: string, detail: string) => void,
): void {
  walk(node.host);
  const hostIndex: number | undefined = state.faces.get(node.hostFace);
  const hostChain: IAutoMovieLoftChain | undefined = state.chains.get(
    node.hostFace,
  );
  if (hostIndex === undefined || hostChain === undefined)
    return report(
      node.name,
      "host face",
      `the host face ${node.hostFace} was not realized`,
    );
  const hostKind: "start" | "end" = node.hostEnd === "bottom" ? "start" : "end";
  if (
    node.hostCut === undefined &&
    AutoMovieEngineLoftChain.closed(hostChain, node.hostEnd)
  )
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end closes in a pole`,
    );
  if (AutoMovieEngineSolidBody.ended(body, hostIndex, hostKind))
    return report(
      node.name,
      "split end",
      `the host face's ${node.hostEnd} end is already cut away or shared`,
    );
  const snapshot: IAutoMovieConstructionState.ISnapshot =
    AutoMovieEngineConstructionState.snap(body, state);
  function fail(detail: string): void {
    report(node.name, "split", detail);
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
  }
  try {
    const n: number = node.count;
    const q: number = n / 4;
    const turn: number = 2 * Math.PI;
    const step: number = turn / n;
    function clock(k: number): number {
      return k * step;
    }
    const hostFace: IAutoMovieSolidBody.IFace = body.faces[hostIndex]!;
    const nativeHost: IAutoMovieSolidSurface = hostFace.surface;
    const hostInto: 1 | -1 = node.hostEnd === "bottom" ? -1 : 1;
    const layer: IAutoMovieLoftChain.ILayer =
      hostChain.layers[
        node.hostEnd === "bottom" ? 0 : hostChain.layers.length - 1
      ]!;
    const frame: IAutoMovieLoftSectionFrame =
      layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y);
    const endNormal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(frame.v, frame.u),
        hostInto,
      ),
    );
    const hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null =
      AutoMovieEngineConstructionSplitCompose.basis(frame, hostInto);
    const cutResult: IAutoMovieResult<AutoMovieConstructionSplitHost.IBoundary> | undefined =
      node.hostCut === undefined
        ? undefined
        : AutoMovieConstructionSplitHost.create(
            node.hostCut,
            hostFace,
            hostChain,
            hostBasis,
            hostInto,
            n,
          );
    if (cutResult !== undefined && !cutResult.success)
      return fail(`host cut: ${cutResult.reason}`);
    const cut: AutoMovieConstructionSplitHost.IBoundary | undefined = cutResult?.value;
    const normal: AutoMovieVector3Tuple | null = cut?.normal ?? endNormal;
    if (normal === null) return fail("the host's end section has no plane");
    const host: IAutoMovieSolidSurface = cut?.surface ?? nativeHost;
    const hostStation: number =
      cut === undefined
        ? AutoMovieEngineLoftChain.station(hostChain, node.hostEnd)
        : 0;
    const hostAt: (phi: number) => number =
      cut?.at ?? ((): number => hostStation);

    // A composed end: the children are lofted first, and every seam's forks and plane and every rail follow from their skins.
    let admitted: IFace[] | undefined;
    let derived: IAutoMovieConstructionSplitCompose.IDerived | undefined;
    if (node.compose !== undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
      const composed = compose(
        node,
        node.compose,
        host,
        hostStation,
        hostBasis,
        made.value,
      );
      if (!composed.success) return fail(`compose: ${composed.reason}`);
      derived = composed.value;
    }

    // The seams, innermost first, each built once so both its bands read one curve.
    const seams: IAutoMovieConstructionSplit.ISeam[] = [
      {
        seam: node.seam,
        ...(node.profile === undefined ? {} : { profile: node.profile }),
      },
      ...(node.outer ?? []),
    ].map(
      (
        s: IAutoMovieConstructionSplit.ISeam,
        j: number,
      ): IAutoMovieConstructionSplit.ISeam =>
        derived === undefined
          ? s
          : {
              ...s,
              seam: {
                startPhaseRad: derived.seams[j]![0],
                endPhaseRad: derived.seams[j]![1],
              },
            },
    );
    const S: number = seams.length;
    const curves: IAutoMovieConstructionSplitSeam.ISeam[] = [];
    for (const [j, s] of seams.entries()) {
      const heading: AutoMovieVector3Tuple | undefined =
        s.profile?.heading ?? derived?.headings[j];
      // A composed end's seam is its children's valley (`IAutoMovieConstructionSplitCompose.IDerived.valleys`), already in mm.
      const made: ReturnType<
        typeof AutoMovieEngineConstructionSplitSeam.create
      > =
        derived !== undefined
          ? AutoMovieEngineConstructionSplitSeam.create({
              host,
              station: hostStation,
              into: hostInto,
              seam: s.seam,
              normal,
              knots: derived.valleys[j]!.map(profileKnotFromValley),
              ...(heading === undefined ? {} : { heading }),
            })
          : s.profile === undefined
            ? AutoMovieEngineConstructionSplitSeam.straight({
                host,
                station: hostStation,
                seam: s.seam,
                normal,
                ...(heading === undefined ? {} : { heading }),
              })
            : AutoMovieEngineConstructionSplitSeam.create({
                host,
                station: hostStation,
                into: hostInto,
                seam: s.seam,
                normal,
                knots: s.profile.knots.map(
                  ({
                    alongM,
                    depthM,
                  }: IAutoMovieConstructionSplit.IProfileKnot): IAutoMovieConstructionSplitSeam.IProfileKnotMm => ({
                    alongMm: alongM * AutoMovieEngineConstructionViews.SCALE,
                    depthMm: depthM * AutoMovieEngineConstructionViews.SCALE,
                  }),
                ),
                ...(heading === undefined ? {} : { heading }),
              });
      if (!made.success) return fail(`seam ${j}: ${made.reason}`);
      curves.push(made.value);
    }
    const corner: number =
      seams.find(
        (s: IAutoMovieConstructionSplit.ISeam): boolean =>
          s.profile !== undefined,
      )?.profile?.corner ?? 0;
    const reach: number | undefined = seams.find(
      (s: IAutoMovieConstructionSplit.ISeam): boolean =>
        s.profile !== undefined,
    )?.profile?.reach;
    const square: boolean =
      seams.find(
        (s: IAutoMovieConstructionSplit.ISeam): boolean =>
          s.profile !== undefined,
      )?.profile?.square === true;
    function a(j: number): number {
      return seams[j]!.seam.startPhaseRad;
    }
    function b(j: number): number {
      return seams[j]!.seam.endPhaseRad;
    }

    // Each child's loop: arcs in increasing host phase, seams between them (`IAutoMovieConstructionSplit.outer`). An arc names the fork it
    // starts at, `a` or `b` and its seam.
    type Arc = {
      kind: "arc";
      from: number;
      to: number;
      columns: number;
      fork: string;
    };
    type Seam = {
      kind: "seam";
      index: number;
      forward: boolean;
      columns: number;
    };
    const plan: (Arc | Seam)[][] = Array.from(
      { length: S + 1 },
      (_: unknown, c: number): (Arc | Seam)[] =>
        c === 0
          ? [
              { kind: "arc", from: a(0), to: b(0), columns: 3 * q, fork: "a0" },
              { kind: "seam", index: 0, forward: false, columns: q },
            ]
          : c === S
            ? [
                {
                  kind: "arc",
                  from: b(S - 1),
                  to: a(S - 1) + turn,
                  columns: 3 * q,
                  fork: "b" + (S - 1),
                },
                { kind: "seam", index: S - 1, forward: true, columns: q },
              ]
            : [
                {
                  kind: "arc",
                  from: a(c),
                  to: a(c - 1),
                  columns: q,
                  fork: "a" + c,
                },
                { kind: "seam", index: c - 1, forward: true, columns: q },
                {
                  kind: "arc",
                  from: b(c - 1),
                  to: b(c),
                  columns: q,
                  fork: "b" + (c - 1),
                },
                { kind: "seam", index: c, forward: false, columns: q },
              ],
    );

    // The children, once the host's end and seams are admitted.
    if (admitted === undefined) {
      const made = admit(node, body, state, snapshot, walk);
      if (!made.success) return fail(made.reason);
      admitted = made.value;
    }
    const children: IFanChildrenItem[] = [];
    for (const [c, child] of node.children.entries()) {
      const { index, surface, into, kind }: IFace = admitted[c]!;
      const read = railOf(child, admitted[c]!, derived?.cuts[c], hostBasis, n);
      if (!read.success) return fail(read.reason);
      const rail: IRail = read.value;
      const bandResult = AutoMovieEngineConstructionSplitBand.fan(
        {
          name: child.band,
          host: { surface: host, station: hostStation, into: hostInto },
          child: {
            surface,
            station: rail.station,
            into,
            ...(rail.cut === undefined ? {} : { along: rail.at }),
          },
          stretches: plan[c]!.map(
            (s: Arc | Seam): IAutoMovieConstructionSplitBand.IStretch =>
              s.kind === "arc"
                ? { kind: "arc", from: s.from, to: s.to, columns: s.columns }
                : {
                    kind: "seam",
                    curve: curves[s.index]!,
                    forward: s.forward,
                    columns: s.columns,
                  },
          ),
          corner,
          ...(reach === undefined ? {} : { reach }),
          ...(square ? { square } : {}),
          ...(child.crease === undefined ? {} : { crease: child.crease }),
          ...(child.correspondence === undefined
            ? {}
            : { correspondence: child.correspondence }),
        },
        n,
      );
      if (!bandResult.success)
        return fail(`band ${child.band}: ${bandResult.reason}`);
      const band = bandResult.value;
      // A composed end's band reads its loop from its owners between columns too: the host's ring on an arc, the shared seam on a seam.
      const edgeResult: ReturnType<typeof AutoMovieEngineConstructionSplitEdge.carried> | undefined =
        rail.cut === undefined && cut === undefined
          ? undefined
          : AutoMovieEngineConstructionSplitEdge.carried(
              band.surface,
              band.length,
              surface,
              railJet(rail),
              band.childPhases,
              derived === undefined && cut === undefined
                ? undefined
                : fanLoop(
                    host,
                    hostStation,
                    plan[c]!.map(
                      (
                        s: Arc | Seam,
                      ): IAutoMovieConstructionSplitBand.IStretch =>
                        s.kind === "arc"
                          ? {
                              kind: "arc",
                              from: s.from,
                              to: s.to,
                              columns: s.columns,
                            }
                          : {
                              kind: "seam",
                              curve: curves[s.index]!,
                              forward: s.forward,
                              columns: s.columns,
                            },
                    ),
                    n,
                  ),
            );
      // Without a rail or host cut there is no exact edge to refuse.
      if (edgeResult !== undefined && !edgeResult.success)
        return fail(`band ${child.band}: ${edgeResult.reason}`);
      const edge: IAutoMovieConstructionBandEdge | undefined =
        edgeResult === undefined ? undefined : edgeResult.value;
      children.push({
        index,
        surface,
        rail,
        kind,
        band,
        face: edge?.surface ?? band.surface,
        edge,
      });
    }

    interface IColumnItem {
      stretch: Arc | Seam;
      j: number;
      previous: Arc | Seam;
    }

    // Each band's column: its stretch and the index in it.
    const columns: IColumnItem[][] = plan.map(
      (
        stretches: (Arc | Seam)[],
      ): { stretch: Arc | Seam; j: number; previous: Arc | Seam }[] =>
        stretches.flatMap(
          (
            stretch: Arc | Seam,
            i: number,
          ): { stretch: Arc | Seam; j: number; previous: Arc | Seam }[] =>
            Array.from(
              { length: stretch.columns },
              (
                _: unknown,
                j: number,
              ): { stretch: Arc | Seam; j: number; previous: Arc | Seam } => ({
                stretch,
                j,
                previous:
                  stretches[(i - 1 + stretches.length) % stretches.length]!,
              }),
            ),
        ),
    );
    // Where a seam's share index `i` (from its fork `a`, 0..q) stands in a band: its column, or past its last column the next stretch's first.
    function shareColumn(c: number, seam: number, i: number): number | null {
      let k: number = 0;
      for (const stretch of plan[c]!) {
        if (stretch.kind === "seam" && stretch.index === seam) {
          const j: number = stretch.forward ? i : q - i;
          return k + j;
        }
        k += stretch.columns;
      }
      return null;
    }
    function beside(seam: number): [number, number] {
      return [seam, seam + 1];
    }

    // Shared vertices: ring points by arc and column (a fork is its arc's first), seam points by seam and share, rails per child.
    const mesh: IAutoMovieSolidMesh.IMesh = body.mesh;
    const hostOwner: number = AutoMovieEngineSolidMeshWrite.owner(
      mesh,
      nativeHost,
    );
    const ring: Map<string, number> = new Map();
    function ringVertex(fork: string, j: number, phi: number): number {
      const key: string = fork + ":" + j;
      let v: number | undefined = ring.get(key);
      if (v === undefined) {
        const station: number = hostAt(phi);
        ring.set(
          key,
          (v = AutoMovieEngineSolidMeshWrite.vertex(
            mesh,
            nativeHost.jet(station, phi).p,
            hostOwner,
            station,
            phi,
          )),
        );
      }
      return v;
    }
    // The fork an arc ends at is the first column of the arc that starts there.
    const arcs: Arc[] = plan.flatMap((stretches: (Arc | Seam)[]): Arc[] =>
      stretches.flatMap((s: Arc | Seam): Arc[] => s.kind === "arc" ? [s] : []),
    );
    function forkOf(phi: number): string {
      const at: Arc | undefined = arcs.find(
        (x: Arc): boolean =>
          Math.abs(
            ((((x.from - phi) % turn) + turn + Math.PI) % turn) - Math.PI,
          ) < 1e-12,
      );
      if (at === undefined) throw new Error("a fork that starts no arc");
      return at.fork;
    }
    const seamPoints: Map<string, number> = new Map();
    const loops: number[][] = children.map(
      (child: (typeof children)[number], c: number): number[] =>
        columns[c]!.map(
          (
            {
              stretch,
              j,
              previous,
            }: { stretch: Arc | Seam; j: number; previous: Arc | Seam },
            k: number,
          ): number => {
            if (stretch.kind === "arc")
              return ringVertex(stretch.fork, j, child.band.phases[k]!);
            if (j === 0 && previous.kind === "arc")
              return ringVertex(forkOf(previous.to), 0, previous.to);
            const i: number = stretch.forward ? j : q - j;
            const key: string = stretch.index + ":" + i;
            let v: number | undefined = seamPoints.get(key);
            if (v === undefined) {
              const face: IAutoMovieSolidSurface =
                cut === undefined ? child.band.surface : child.face;
              seamPoints.set(
                key,
                (v = AutoMovieEngineSolidMeshWrite.vertex(
                  mesh,
                  face.jet(0, clock(k)).p,
                  AutoMovieEngineSolidMeshWrite.owner(mesh, face),
                  0,
                  clock(k),
                )),
              );
            }
            return v;
          },
        ),
    );
    const rails: number[][] = children.map(
      (child: (typeof children)[number]): number[] => {
        const owner: number = AutoMovieEngineSolidMeshWrite.owner(
          mesh,
          child.surface,
        );
        return child.band.childPhases.map((psi: number): number =>
          AutoMovieEngineSolidMeshWrite.vertex(
            mesh,
            child.surface.jet(child.rail.at(psi), psi).p,
            owner,
            child.rail.at(psi),
            psi,
          ),
        );
      },
    );

    // The band faces.
    const faces: number[] = children.map(
      (child: (typeof children)[number]): number =>
        body.faces.push({
          surface: child.face,
          stations: graded(child.band.length, node.rows, child.band.loop),
          phases: Array.from({ length: n }, (_: unknown, k: number): number =>
            clock(k),
          ),
          cycles: [],
        }) - 1,
    );

    // The host's end cycle: every arc's columns in increasing host phase.
    const ordered: IFanOrderedItem[] = children
      .flatMap(
        (_: (typeof children)[number], c: number): { c: number; k: number }[] =>
          columns[c]!.flatMap(
            (
              col: { stretch: Arc | Seam },
              k: number,
            ): { c: number; k: number }[] =>
              col.stretch.kind === "arc" ? [{ c, k }] : [],
          ),
      )
      .sort(
        (x: { c: number; k: number }, y: { c: number; k: number }): number =>
          children[x.c]!.band.phases[x.k]! - children[y.c]!.band.phases[y.k]!,
      );
    const parentCycle: IAutoMovieSolidCycle.ICycle = {
      kind: hostKind,
      vertices: ordered.map(
        ({ c, k }: { c: number; k: number }): number => loops[c]![k]!,
      ),
      chart: ordered.map(
        ({ c, k }: { c: number; k: number }): [number, number] => [
          hostAt(children[c]!.band.phases[k]!),
          children[c]!.band.phases[k]!,
        ],
      ),
      neighbours: ordered.map(
        ({
          c,
          k,
        }: {
          c: number;
          k: number;
        }): IAutoMovieSolidCycle.INeighbour => ({
          face: faces[c]!,
          from: [0, clock(k)],
          to: [0, clock(k + 1)],
        }),
      ),
    };
    hostFace.cycles.push(
      cut === undefined
        ? parentCycle
        : AutoMovieConstructionSplitHost.parentCycle(parentCycle, cut),
    );

    children.forEach((child: (typeof children)[number], c: number): void => {
      const loop: number[] = loops[c]!;
      const start: IAutoMovieSolidCycle.ICycle = {
        kind: "start",
        vertices: loop,
        chart: loop.map((_: number, k: number): [number, number] => [
          0,
          clock(k),
        ]),
        neighbours: loop.map(
          (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
            const { stretch } = columns[c]![k]!;
            if (stretch.kind === "arc")
              return {
                face: hostIndex,
                from: [hostAt(child.band.phases[k]!), child.band.phases[k]!],
                to: [
                  hostAt(child.band.phases[k + 1]!),
                  child.band.phases[k + 1]!,
                ],
              };
            // On a seam: the same two points in the other band beside it.
            const j: number = columns[c]![k]!.j;
            const i1: number = stretch.forward ? j : q - j;
            const i2: number = stretch.forward ? j + 1 : q - j - 1;
            const [left, right]: [number, number] = beside(stretch.index);
            const other: number = c === left ? right : left;
            const otherStretch: Seam = plan[other]!.flatMap(
              (s: Arc | Seam): Seam[] =>
                s.kind === "seam" && s.index === stretch.index ? [s] : [],
            )[0]!;
            const from: number = clock(shareColumn(other, stretch.index, i1)!);
            return {
              face: faces[other]!,
              from: [0, from],
              to: [0, from + (otherStretch.forward ? i2 - i1 : i1 - i2) * step],
            };
          },
        ),
      };
      body.faces[faces[c]!]!.cycles.push(
        cut === undefined ? start : AutoMovieConstructionSplitHost.bandCycle(start, hostIndex, cut),
        bandRailCycle(child, rails[c]!, n, clock, turn),
      );

      publishChildRail(
        body,
        state,
        node.children[c]!.band,
        faces[c]!,
        child,
        rails[c]!,
        n,
        clock,
        turn,
      );
    });

    // Each seam's forks, the ring vertices its two arcs start at, are faired once the skin is drawn over a disc the declared share of the
    // seam's chord across (`IAutoMovieConstructionSplit.IProfile.fair`).
    seams.forEach((s: IAutoMovieConstructionSplit.ISeam, j: number): void => {
      const fair: number | [number, number] | undefined = s.profile?.fair;
      if (fair === undefined) return;
      const chord: number = AutoMovieEngineSolidVector.norm(
        AutoMovieEngineSolidVector.sub(curves[j]!.ends[1], curves[j]!.ends[0]),
      );
      const shares: [number, number] =
        typeof fair === "number" ? [fair, fair] : fair;
      (state.fairs ??= []).push(
        { vertices: [ring.get("a" + j + ":0")!], radius: shares[0] * chord },
        { vertices: [ring.get("b" + j + ":0")!], radius: shares[1] * chord },
      );
    });
  } catch (error: unknown) {
    AutoMovieEngineConstructionState.restore(body, state, snapshot);
    if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
    report(node.name, "split", error.message);
  }
}

/*
 * The grid stations of a band of a split into more than two: from the loop,
 * rows as tall as the loop's columns are apart on average, each half again as
 * tall as the one before until it reaches the declared `length / rows`, then
 * that, scaled to end at the child's rail. At a fork the loop turns a quarter
 * turn between the host's ring and the seam, and the band's columns fan through
 * that turn within a distance of the loop the size of their own spacing; rows
 * `length / rows` apart, up to 2 mm against columns 0.2 to 1 mm apart, drew the
 * band's first triangles across the fan, folded back between the host and the
 * seam (a quarter of a hand's finger forks stood as spikes).
 */
function graded(length: number, rows: number, loop: readonly AutoMovieVector3Tuple[]): number[] {
  let perimeter: number = 0;
  loop.forEach((p: AutoMovieVector3Tuple, k: number): void => {
    perimeter += AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(loop[(k + 1) % loop.length]!, p),
    );
  });
  const coarse: number = length / rows;
  const stations: number[] = [0];
  for (
    let h: number = Math.min(coarse, perimeter / loop.length);
    stations.at(-1)! < length - 1e-9;
    h = Math.min(coarse, 1.5 * h)
  )
    stations.push(stations.at(-1)! + h);
  // The last station is the band's length itself, never its scaled image: `s * (length / s)` may round past the length, outside the
  // band's own domain, and its face's grid was then refused ("unavailable source physical2"), as f1's -Z little finger's band was.
  const scale: number = length / stations.at(-1)!;
  return stations.map((s: number, k: number): number =>
    k === stations.length - 1 ? length : s * scale,
  );
}

/*
 * One child's face as the split admits it: realized after the checkpoint, its
 * facing side uncut.
 */
interface IFace {
  /*
   * The face's index in the body.
   */
  index: number;

  /*
   * The face's chain.
   */
  chain: IAutoMovieLoftChain;

  /*
   * The face's surface.
   */
  surface: IAutoMovieSolidSurface;

  /*
   * The station's sign into the child's kept side.
   */
  into: 1 | -1;

  /*
   * The cycle kind its rail takes.
   */
  kind: "start" | "end";

  /*
   * The surface's station domain, mm.
   */
  domain: [number, number];

  /*
   * The child as a cut reads it, or null when its facing end section has no
   * frame.
   */
  read: IAutoMovieConstructionSplitCompose.IChild | null;
}

/*
 * A child's rail: its one station, or the curve of its declared or derived cut
 * (`IAutoMovieConstructionSplit.ICut`, `ICompose`).
 */
interface IRail {
  /*
   * The one station, or with a cut the middle of the stations it spans, mm.
   */
  station: number;

  /*
   * The rail's station at a child phase, mm.
   */
  at: (psi: number) => number;

  /*
   * The cut, when the rail is a curve.
   */
  cut?: IAutoMovieConstructionSkinCut.ICut;
}

/*
 * A child's native station and its first two phase derivatives: the cut's, or
 * the one station's with zero derivatives.
 */
function railJet(rail: IRail): IAutoMovieConstructionSkinCut.ICut["at"] {
  return rail.cut?.at ?? ((): [number, number, number] => [rail.station, 0, 0]);
}

/*
 * Walk every child and admit its face: realized after the checkpoint and not
 * already cut on the side that faces the host. Returns the faces in the
 * children's order, or the refusal.
 */
function admit(
  node: IAutoMovieConstructionSplit,
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  snapshot: IAutoMovieConstructionState.ISnapshot,
  walk: (node: IAutoMovieConstructionNode) => void,
): IAutoMovieResult<IFace[]> {
  for (const child of node.children) walk(child.part);
  const out: IFace[] = [];
  for (const child of node.children) {
    const index: number | undefined = state.faces.get(child.partFace);
    const chain: IAutoMovieLoftChain | undefined = state.chains.get(
      child.partFace,
    );
    if (index === undefined || index < snapshot.faces || chain === undefined)
      return {
        success: false,
        reason: `the child face ${child.partFace} was not realized`,
      };
    const kind: "start" | "end" = child.partEnd === "bottom" ? "start" : "end";
    if (AutoMovieEngineSolidBody.ended(body, index, kind))
      return {
        success: false,
        reason: `the child face ${child.partFace}'s ${child.partEnd} side is already cut away`,
      };
    const surface: IAutoMovieSolidSurface = body.faces[index]!.surface;
    const into: 1 | -1 = child.partEnd === "bottom" ? 1 : -1;
    const domain: [number, number] = surface.domain ?? [
      chain.layers[0]!.y,
      chain.layers[chain.layers.length - 1]!.y,
    ];
    const layer: IAutoMovieLoftChain.ILayer =
      chain.layers[child.partEnd === "bottom" ? 0 : chain.layers.length - 1]!;
    const basis: IAutoMovieConstructionSplitCompose.IBasis | null =
      AutoMovieEngineConstructionSplitCompose.basis(
        layer.frame ?? AutoMovieEngineLoftFrame.horizontal(layer.y),
        into,
      );
    out.push({
      index,
      chain,
      surface,
      into,
      kind,
      domain,
      read:
        basis === null
          ? null
          : {
              name: child.partFace,
              surface,
              into,
              stations: chain.layers
                .map((l: IAutoMovieLoftChain.ILayer): number => l.y)
                .filter(
                  (y: number): boolean => y >= domain[0] && y <= domain[1],
                ),
              rail: child.rail * AutoMovieEngineConstructionViews.SCALE,
              basis,
            },
    });
  }
  return { success: true, value: out };
}

/*
 * A child's rail from its declaration: its own cut, else the composed end's,
 * else its one station; or the refusal.
 */
function railOf(
  child: IAutoMovieConstructionSplit.IChild,
  face: IFace,
  derived: IAutoMovieConstructionSkinCut.ICut | undefined,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  count: number,
): IAutoMovieResult<IRail> {
  const [first, last]: [number, number] = face.domain;
  if (child.cut === undefined && derived === undefined) {
    const station: number =
      AutoMovieEngineLoftChain.station(face.chain, child.partEnd) +
      face.into * child.rail * AutoMovieEngineConstructionViews.SCALE;
    if (station <= first || station >= last)
      return {
        success: false,
        reason: `the child face ${child.partFace}'s rail at station ${station} mm lies outside its domain [${first}, ${last}] mm`,
      };
    return { success: true, value: { station, at: (): number => station } };
  }
  let made: IAutoMovieConstructionSkinCut.ICut | undefined = derived;
  if (child.cut !== undefined) {
    if (hostBasis === null || face.read === null)
      return {
        success: false,
        reason: `the child face ${child.partFace}'s cut has no frame to stand in`,
      };
    const own = AutoMovieEngineConstructionSplitCompose.cut(
      child.cut,
      hostBasis,
      face.read,
      count,
    );
    if (!own.success) return own;
    made = own.value;
  }
  const rail: IAutoMovieConstructionSkinCut.ICut = made!;
  if (rail.reach[0] <= first || rail.reach[1] >= last)
    return {
      success: false,
      reason: `the child face ${child.partFace}'s rail at stations ${rail.reach[0]} to ${rail.reach[1]} mm leaves its domain [${first}, ${last}] mm`,
    };
  return {
    success: true,
    value: {
      station: (rail.reach[0] + rail.reach[1]) / 2,
      at: (psi: number): number => rail.at(psi)[0],
      cut: rail,
    },
  };
}

/*
 * A composed end's derived members (`AutoMovieEngineConstructionSplitCompose.derive`)
 * from the admitted faces, or the refusal.
 */
function compose(
  node: IAutoMovieConstructionSplit,
  declared: IAutoMovieConstructionSplit.ICompose,
  host: IAutoMovieSolidSurface,
  hostStation: number,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  faces: readonly IFace[],
): IAutoMovieResult<IAutoMovieConstructionSplitCompose.IDerived> {
  if (hostBasis === null)
    return {
      success: false,
      reason: "the host's end section has no frame",
    };
  const children: IAutoMovieConstructionSplitCompose.IChild[] = [];
  for (const [i, face] of faces.entries()) {
    if (face.read === null)
      return {
        success: false,
        reason: `the child face ${node.children[i]!.partFace}'s facing end section has no frame`,
      };
    children.push(face.read);
  }
  return AutoMovieEngineConstructionSplitCompose.derive({
    compose: declared,
    host: { surface: host, station: hostStation, basis: hostBasis },
    children,
    count: node.count,
  });
}

/*
 * The band's end cycle over its own copy of the child-rail vertices: charted
 * at the band's length and the shared clock, each edge neighbouring the child
 * face from one child phase to the next, the last wrapping one turn in the
 * phases' own direction.
 */
function bandRailCycle(
  child: IChildRailPublication,
  vertices: number[],
  n: number,
  clock: (column: number) => number,
  turn: number,
): IAutoMovieSolidCycle.ICycle {
  const { band, rail } = child;
  return {
    kind: "end",
    vertices: vertices.slice(),
    chart: vertices.map((_: number, k: number): [number, number] => [
      band.length,
      clock(k),
    ]),
    neighbours: vertices.map(
      (_: number, k: number): IAutoMovieSolidCycle.INeighbour => {
        const next: number =
          k + 1 < n
            ? band.childPhases[k + 1]!
            : band.childPhases[0]! +
              Math.sign(band.childPhases[n - 1]! - band.childPhases[0]!) * turn;
        const phase: number = band.childPhases[k]!;
        return {
          face: child.index,
          from: [rail.at(phase), phase],
          to: [rail.at(next), next],
        };
      },
    ),
    ...constructionSplitRealizeEnds(child.edge, n, band.length).band,
  };
}

/*
 * Publish the child's rail cycle in increasing child phase, each edge
 * neighbouring the band's end cycle and the last wrapping one turn, then
 * register the band's face, chain and surface. Both split forms call it inside
 * their transaction, so a failed publication is restored with the rest.
 */
function publishChildRail(
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  bandId: string,
  bandFace: number,
  child: IChildRailPublication,
  vertices: number[],
  n: number,
  clock: (column: number) => number,
  turn: number,
): void {
  const { band, rail } = child;
  const rising: boolean = band.childPhases[n - 1]! > band.childPhases[0]!;
  const order: number[] = Array.from(
    { length: n },
    (_: unknown, j: number): number => (rising ? j : n - 1 - j),
  );
  body.faces[child.index]!.cycles.push({
    kind: child.kind,
    vertices: order.map((k: number): number => vertices[k]!),
    chart: order.map((k: number): [number, number] => [
      rail.at(band.childPhases[k]!),
      band.childPhases[k]!,
    ]),
    ...(rail.cut === undefined ? {} : { along: rail.at }),
    ...constructionSplitRealizeEnds(child.edge, n, band.length).child,
    neighbours: order.map(
      (k: number, j: number): IAutoMovieSolidCycle.INeighbour => {
        const next: number = order[(j + 1) % n]!;
        const wraps: boolean = j + 1 === n;
        return {
          face: bandFace,
          from: [band.length, clock(k)],
          to: [
            band.length,
            clock(next) + (wraps ? (rising ? turn : -turn) : 0),
          ],
        };
      },
    ),
  });
  state.faces.set(bandId, bandFace);
  state.chains.set(bandId, band.chain);
  state.chainList.push(band.chain);
  state.chainSurfaces.push(child.face);
}

/*
 * The child side of one split band, as both split forms hold it. The band
 * fields are the ones shared by the binary and fan bands, whose host phase
 * fields differ.
 */
interface IChildRailPublication {
  index: number;
  kind: "start" | "end";
  rail: IRail;
  band: Pick<
    IAutoMovieConstructionSplitBand.IStrip,
    "childPhases" | "length" | "chain"
  >;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

/*
 * The exact readers of a carried band's child seam
 * (`IAutoMovieSolidCycle.IExact`): the band's end cycle maps a point past its
 * end to the child's rail at its clock's correspondence, and the child's rail
 * cycle maps a point past the rail to the band's end at the clock whose rail
 * point stands at its phase. Without a carried edge both cycles read their
 * chords, as before.
 */
function constructionSplitRealizeEnds(
  edge: IAutoMovieConstructionBandEdge | undefined,
  count: number,
  length: number,
): IEndsResult {
  if (edge === undefined) return { band: {}, child: {} };
  return {
    band: {
      exact: {
        count,
        across: (_: number, v: number): [number, number] => edge.rail(v),
      },
    },
    child: {
      exact: {
        count,
        across: (_: number, v: number): [number, number] => [
          length,
          edge.clock(v),
        ],
      },
    },
  };
}

/*
 * The host's end ring at a phase that runs at `rate` radians per radian of
 * clock, as a loop point.
 */
function onRing(
  host: IAutoMovieSolidSurface,
  station: number,
  phase: number,
  rate: number,
): IOnRingResult {
  const j: IAutoMovieSolidSurface.IJet = host.jet(station, phase);
  return {
    p: [j.p[0], j.p[1], j.p[2]],
    d1: AutoMovieEngineSolidVector.scale(j.v, rate),
    d2: AutoMovieEngineSolidVector.scale(j.vv, rate * rate),
  };
}

/*
 * A seam at an arclength share that runs at `rate` shares per radian of clock,
 * as a loop point.
 */
function onSeam(
  curve: IAutoMovieConstructionSplitSeam.ISeam,
  share: number,
  rate: number,
): IOnSeamResult {
  const r: IAutoMovieConstructionSplitSeam.IPoint = curve.at(share);
  const speed: number = rate * curve.length;
  return {
    p: r.point,
    d1: AutoMovieEngineSolidVector.scale(r.tangent, speed),
    d2: AutoMovieEngineSolidVector.scale(r.bend, speed * speed),
  };
}

/*
 * The loop of a band of a split into more than two as one curve of its clock,
 * by the law its columns are placed with
 * (`AutoMovieEngineConstructionSplitBand.fan`): on an arc the host's ring at a phase
 * linear in the clock, on a seam the seam at an arclength share linear in the
 * clock from the fork it is read from. Two bands that read one seam from its
 * two ends read the same points.
 */
function fanLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  stretches: readonly IAutoMovieConstructionSplitBand.IStretch[],
  count: number,
): Loop {
  const turn: number = 2 * Math.PI;
  const step: number = turn / count;
  return (clock: number): { p: AutoMovieVector3Tuple; d1: AutoMovieVector3Tuple; d2: AutoMovieVector3Tuple } => {
    const x: number = (((clock % turn) + turn) % turn) / step;
    let k: number = 0;
    for (const [i, s] of stretches.entries()) {
      if (x < k + s.columns || i === stretches.length - 1) {
        const f: number = (x - k) / s.columns;
        const rate: number = 1 / (s.columns * step);
        return s.kind === "arc"
          ? onRing(
              host,
              station,
              s.from + (s.to - s.from) * f,
              (s.to - s.from) * rate,
            )
          : onSeam(s.curve, s.forward ? f : 1 - f, s.forward ? rate : -rate);
      }
      k += s.columns;
    }
    throw new Error("a band's loop has no stretch");
  };
}

/*
 * The loop of a band of a split in two as one curve of its clock, by the law
 * its columns are placed with (`AutoMovieEngineConstructionSplitBand.create`): over
 * the first half turn the host's arc at a phase linear in the clock, over the
 * second the seam at an arclength share linear in the clock from the arc's end
 * back to its start.
 */
function chordLoop(
  host: IAutoMovieSolidSurface,
  station: number,
  arc: [number, number],
  curve: IAutoMovieConstructionSplitSeam.ISeam,
): { at: Loop; forks: readonly roundSplitBandForks.IFork[] } {
  const turn: number = 2 * Math.PI;
  const [alpha, beta]: [number, number] = arc;
  const far = (phase: number): number =>
    AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(curve.ends[0], host.jet(station, phase).p),
    );
  const reversed: boolean = far(beta) > far(alpha);
  const hostRate: number = (beta - alpha) / Math.PI;
  const seamRate: number = (reversed ? -1 : 1) / Math.PI;
  const at: Loop = (clock) => {
    const x: number = (((clock % turn) + turn) % turn) / Math.PI;
    if (x <= 1)
      return onRing(host, station, alpha + (beta - alpha) * x, hostRate);
    return onSeam(curve, reversed ? 2 - x : x - 1, seamRate);
  };
  const forks: readonly roundSplitBandForks.IFork[] = [
    {
      clock: 0,
      before: onSeam(curve, reversed ? 0 : 1, seamRate),
      after: onRing(host, station, alpha, hostRate),
      rightAtKnot: true,
    },
    {
      clock: Math.PI,
      before: onRing(host, station, beta, hostRate),
      after: onSeam(curve, reversed ? 1 : 0, seamRate),
      rightAtKnot: false,
    },
  ];
  return { at, forks };
}

interface IConstructionSplitRealizeSeam {
  curve: IAutoMovieConstructionSplitSeam.ISeam;
  corner: number;
}

interface IConstructionSplitRealizeChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IBand;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

interface IFanChildrenItem {
  index: number;
  surface: IAutoMovieSolidSurface;
  rail: IRail;
  kind: "start" | "end";
  band: IAutoMovieConstructionSplitBand.IFan;
  face: IAutoMovieSolidSurface;
  edge: IAutoMovieConstructionBandEdge | undefined;
}

interface IFanOrderedItem {
  c: number;
  k: number;
}

interface IEndsResultBand {
  exact?: IAutoMovieSolidCycle.IExact;
}

interface IEndsResultChild {
  exact?: IAutoMovieSolidCycle.IExact;
}

interface IOnRingResult {
  p: AutoMovieVector3Tuple;
  d1: AutoMovieVector3Tuple;
  d2: AutoMovieVector3Tuple;
}

interface IOnSeamResult {
  p: AutoMovieVector3Tuple;
  d1: AutoMovieVector3Tuple;
  d2: AutoMovieVector3Tuple;
}

interface IEndsResult {
  band: IEndsResultBand;
  child: IEndsResultChild;
}

/*
 * One product, refused where it overflows binary64.
 */
function times(left: number, right: number): number {
  const product: number = left * right;
  if (AutoMovieEngineMath.overflowsBinary64(product))
    throw new Error("The world total2 overflows binary64.");
  return product;
}

/*
 * Left-associated sum of terms, each partial sum refused where it overflows.
 */
function total(first: number, ...rest: number[]): number {
  let sum: number = first;
  for (const term of rest) {
    sum += term;
    if (AutoMovieEngineMath.overflowsBinary64(sum))
      throw new Error("The world total2 overflows binary64.");
  }
  return sum;
}

/*
 * A closed outward binary64 enclosure; every endpoint must remain finite.
 */
type Interval = readonly [number, number];

/*
 * Admit a stored scalar without rounding or changing its signed value.
 */
function viewHermiteDerivativeRangePoint(value: number): Interval {
  return enclose(value, value);
}

/*
 * A proof that reaches a nonfinite endpoint is unavailable, not unbounded.
 */
function enclose(lower: number, upper: number): Interval {
  if (lower > upper)
    throw new Error("outward enclosure is not finitely representable");
  return [lower, upper];
}

/*
 * Round each exact interval sum outward by the existing adjacent-number owner.
 */
function add(a: Interval, b: Interval): Interval {
  return enclose(
    AutoMovieEngineMath.adjacentFloat64(a[0] + b[0], false),
    AutoMovieEngineMath.adjacentFloat64(a[1] + b[1], true),
  );
}

/*
 * All four products cover arbitrary coefficient signs before outward rounding.
 */
function multiply(a: Interval, b: Interval): Interval {
  const products: number[] = [
    a[0] * b[0],
    a[0] * b[1],
    a[1] * b[0],
    a[1] * b[1],
  ];
  return enclose(
    AutoMovieEngineMath.adjacentFloat64(Math.min(...products), false),
    AutoMovieEngineMath.adjacentFloat64(Math.max(...products), true),
  );
}

/*
 * Every divisor is an actual positive span or a positive exact basis constant.
 */
function divide(a: Interval, positive: number): Interval {
  if (positive <= 0)
    throw new Error("outward division needs a positive divisor");
  return enclose(
    AutoMovieEngineMath.adjacentFloat64(a[0] / positive, false),
    AutoMovieEngineMath.adjacentFloat64(a[1] / positive, true),
  );
}

/*
 * Original identity and its temporary ordered domain-cover occurrence.
 */
interface Node {
  /*
   * Existing source or newly reserved grid ID.
   */
  id: number;
  /*
   * Lifted coordinate used only to order one domain side.
   */
  point: Readonly<AutoMovieVector2Tuple>;
}

/*
 * One fixed coordinate of a finite rectangular domain side.
 */
interface Side {
  /*
   * Coordinate held fixed on this side.
   */
  axis: 0 | 1;
  /*
   * Index of that coordinate in its source grid.
   */
  index: number;
}

/*
 * Order one finite side; its stored point values are never normalized or
 * overwritten.
 */
function row(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  trim: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  stations: readonly number[],
  phases: readonly number[],
  at: (i: number, j: number) => number,
  axis: 0 | 1,
  index: number,
  period: number | undefined,
): IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment[]> {
  const variable: 0 | 1 = axis === 0 ? 1 : 0;
  const fixed: number = axis === 0 ? stations[index]! : phases[index]!;
  const first: number = axis === 0 ? phases[0]! : stations[0]!;
  const last: number =
    axis === 0
      ? period === undefined
        ? phases[phases.length - 1]!
        : first + period
      : stations[stations.length - 1]!;
  const nodes: Node[] = [];
  for (const entry of vertices) {
    const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
    if (point[axis] !== fixed) continue;
    let value: number = point[variable];
    if (period !== undefined) {
      const lift: number = -Math.floor((value - first) / period);
      value += lift * period;
      if (value === last) value = first;
    }
    if (value < first || value > last) continue;
    nodes.push({ id, point: axis === 0 ? [fixed, value] : [value, fixed] });
  }
  const count: number = axis === 0 ? phases.length : stations.length;
  for (let k: number = 0; k < count; k++) {
    const point: Readonly<AutoMovieVector2Tuple> =
      axis === 0 ? [fixed, phases[k]!] : [stations[k]!, fixed];
    if (
      nodes.some(
        (node: Node): boolean =>
          node.point[0] === point[0] && node.point[1] === point[1],
      )
    )
      continue;
    const covered: IAutoMovieResult<boolean> =
      AutoMovieEngineSolidMeshConstraints.contains(
        vertices,
        trim,
        point,
        period,
      );
    if (!covered.success) return covered;
    if (covered.value) continue;
    const id: number = axis === 0 ? at(index, k) : at(k, index);
    if (!vertices.has(id))
      return {
        success: false,
        reason: "domain grid callback did not publish its local point",
      };
    nodes.push({ id, point });
  }
  nodes.sort(
    (a: Node, b: Node): number => a.point[variable] - b.point[variable],
  );
  for (let k: number = 1; k < nodes.length; k++)
    if (nodes[k - 1]!.point[variable] === nodes[k]!.point[variable]) {
      if (nodes[k - 1]!.id !== nodes[k]!.id)
        return {
          success: false,
          reason: "domain has coincident authoritative identities",
        };
      nodes.splice(k--, 1);
    }
  const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [];
  const end: number = period === undefined ? nodes.length - 1 : nodes.length;
  for (let k: number = 0; k < end; k++) {
    const a: Node = nodes[k]!;
    const b: Node = nodes[(k + 1) % nodes.length]!;
    const storedA: Readonly<AutoMovieVector2Tuple> = vertices.get(a.id)!;
    const storedB: Readonly<AutoMovieVector2Tuple> = vertices.get(b.id)!;
    const liftA: number =
      period === undefined ? 0 : Math.round((a.point[1] - storedA[1]) / period);
    const liftB: number =
      period === undefined
        ? 0
        : Math.round(
            (b.point[1] + (k + 1 === nodes.length ? period : 0) - storedB[1]) /
              period,
          );
    const turn: number = liftB - liftA;
    edges.push({ a: a.id, b: b.id, turn });
  }
  return { success: true, value: edges };
}

interface IFairSolidMeshCellsEntryItem {
  p: [number, number, number];
  reach: number;
}

/*
 * The angle between the unit normals of the two triangles a quadrilateral is
 * cut into along its diagonal `p`..`r`, radians, from `(p, q, r)` and `(p, r,
 * s)`; 0 for a planar or degenerate quadrilateral.
 */
function bend(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
  s: AutoMovieVector3Tuple,
): number {
  function minus(
    x: AutoMovieVector3Tuple,
    y: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  }
  const n1: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    minus(q, p),
    minus(r, p),
  );
  const n2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    minus(r, p),
    minus(s, p),
  );
  const l1: number = AutoMovieEngineSolidVector.norm(n1);
  const l2: number = AutoMovieEngineSolidVector.norm(n2);
  if (l1 <= 0 || l2 <= 0) return 0;
  const cosine: number =
    (n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]) / (l1 * l2);
  return Math.acos(Math.max(-1, Math.min(1, cosine)));
}

/*
 * Copy one coherent reading before a subsequent source call can reuse its
 * storage.
 */
function copy(
  jet: IAutoMovieSolidSurface.IJet,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
  const vectors: AutoMovieVector3Tuple[] = [
    jet.p,
    jet.u,
    jet.v,
    jet.uu,
    jet.uv,
    jet.vv,
  ];

  const values: AutoMovieVector3Tuple[] = vectors.map(
    (value: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
      value[0],
      value[1],
      value[2],
    ],
  );
  const length: number = AutoMovieEngineSolidVector.norm(
    AutoMovieEngineSolidVector.cross(values[1]!, values[2]!),
  );
  if (length <= 0)
    return {
      success: false,
      reason:
        "face grid needs regular representable chart jets; a contracted pole needs its closure owner",
    };
  return {
    success: true,
    value: {
      p: values[0]!,
      u: values[1]!,
      v: values[2]!,
      uu: values[3]!,
      uv: values[4]!,
      vv: values[5]!,
    },
  };
}

/*
 * True cuts retain their conservative bound; exactly consumed domain sides do
 * not discard a source grid cell. `candidates` are the indices of the barriers
 * whose station range meets the cell's, in increasing order.
 */
function touches(
  chart: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  trim: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  candidates: readonly number[],
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  period: number | undefined,
  domainFrom: number,
): boolean {
  for (const index of candidates) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = trim[index]!;
    const a: Readonly<AutoMovieVector2Tuple> = chart.get(edge.a)!;
    const b: Readonly<AutoMovieVector2Tuple> = chart.get(edge.b)!;
    if (Math.max(a[0], b[0]) < u0 || Math.min(a[0], b[0]) > u1) continue;
    const nearest: number =
      period === undefined ? 0 : Math.round((v0 / 2 + v1 / 2 - a[1]) / period);
    for (const lift of period === undefined
      ? [0]
      : [nearest - 1, nearest, nearest + 1]) {
      const first: number = a[1] + lift * (period ?? 0);
      const last: number = b[1] + (lift + edge.turn) * (period ?? 0);
      if (Math.max(first, last) >= v0 && Math.min(first, last) <= v1)
        if (
          index < domainFrom ||
          !AutoMovieEngineSolidMeshAuthorities.consumedByCell(
            [a[0], first],
            [b[0], last],
            [u0, u1],
            [v0, v1],
          )
        )
          return true;
    }
  }
  return false;
}

/*
 * Locate the closed grid interval used for residual sampling-cell exclusion.
 */
function gridSolidMeshInterval(
  values: readonly number[],
  value: number,
  periodic: boolean = false,
): number {
  if (periodic && value >= values[values.length - 1]!) return values.length - 1;
  let first: number = 0;
  let last: number = values.length - 1;
  while (last - first > 1) {
    const middle: number = Math.floor((first + last) / 2);
    if (value < values[middle]!) last = middle;
    else first = middle;
  }
  return first;
}

interface IGridSolidMeshCut {
  a: number;
  b: number;
  c: number;
  d: number;
  wrap: number;
  choice: "first" | "other" | "tie";
  first: number;
  other: number;
}

interface IGridSolidMeshTy {
  first: number;
  other: number;
}

interface IGridSolidMeshSums {
  first: number;
  other: number;
}

/*
 * One directed cavity edge in the inserted point's period cover.
 */
interface Boundary {
  /*
   * First original vertex ID.
   */
  a: number;

  /*
   * Last original vertex ID.
   */
  b: number;

  /*
   * Period lift of the first endpoint relative to the new point.
   */
  first: number;

  /*
   * Period lift of the last endpoint relative to the new point.
   */
  last: number;
}

/*
 * A containing triangle and its occurrence in the inserted point's own cover.
 */
interface Hit {
  /*
   * Triangle index before this insertion.
   */
  index: number;

  /*
   * The point's sheet in the triangle's stored cover: integer periods the
   * stored cover adds to the point.
   */
  lift: number;

  /*
   * Three exact edge signs of the point's stored coordinates against `chart`.
   */
  signs: [number, number, number];

  /*
   * The triangle's corners in the point's cover: each stored phase plus its
   * lift less `lift`, in periods.
   */
  chart: Readonly<AutoMovieVector2Tuple>[];
}

/*
 * Locate every incident triangle by exact edge signs in the point's own cover:
 * the point keeps its stored phase and each corner is read at its lift relative
 * to the point's sheet in that triangle. A corner's represented phase there
 * depends only on its identity and that relative lift, so two triangles that
 * meet the point in one sheet read a shared side at the same two represented
 * points.
 */
function locate(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
): IAutoMovieResult<Hit[]> {
  const hits: Hit[] = [];
  for (let index: number = 0; index < triangles.length; index++) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[index]!;
    const first: number =
      vertices.get(triangle.vertices[0]!)![1] +
      triangle.lifts[0]! * (period ?? 0);
    const nearest: number =
      period === undefined ? 0 : Math.round((first - point[1]) / period);
    const images: number[] =
      period === undefined ? [0] : [nearest - 1, nearest, nearest + 1];
    let contained: boolean = false;
    for (const lift of images) {
      const chart: Readonly<AutoMovieVector2Tuple>[] = triangle.vertices.map(
        (id: number, k: number): Readonly<AutoMovieVector2Tuple> => [
          vertices.get(id)![0],
          vertices.get(id)![1] + (triangle.lifts[k]! - lift) * (period ?? 0),
        ],
      );
      const signs: [number, number, number] = [
        AutoMovieEngineConstruction.orientSolidChart(
          chart[0]!,
          chart[1]!,
          point,
        ),
        AutoMovieEngineConstruction.orientSolidChart(
          chart[1]!,
          chart[2]!,
          point,
        ),
        AutoMovieEngineConstruction.orientSolidChart(
          chart[2]!,
          chart[0]!,
          point,
        ),
      ];
      if (signs.some((sign: number): boolean => sign < 0)) continue;
      if (contained)
        return {
          success: false,
          reason: "interior point has ambiguous periodic triangle occurrences",
        };
      if (signs.filter((sign: number): boolean => sign === 0).length > 1)
        return {
          success: false,
          reason: "interior point coincides with another authoritative vertex",
        };
      hits.push({ index, lift, signs, chart });
      contained = true;
    }
  }
  return { success: true, value: hits };
}

/*
 * The triangle from the point to a containing triangle's side `k`, published in
 * the cover it was located in: the point first at lift zero, the side's two
 * corners at their lifts relative to the point's sheet. Its orientation there
 * is the side's location sign, already exactly positive, and its three
 * represented corners are the located ones, so only the half-period span is
 * read.
 */
function insertSolidMeshPointsSide(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  hit: Hit,
  k: number,
  id: number,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle> {
  const next: number = (k + 1) % 3;
  const phases: number[] = [point[1], hit.chart[k]![1], hit.chart[next]![1]];
  const span: number = Math.max(...phases) - Math.min(...phases);
  if (
    period !== undefined &&
    (span > period / 2 || (indexed && span === period / 2))
  )
    return {
      success: false,
      reason: "interior split triangle spans half a period in its output cover",
    };
  return {
    success: true,
    value: {
      vertices: [id, triangle.vertices[k]!, triangle.vertices[next]!],
      lifts: [
        0,
        triangle.lifts[k]! - hit.lift,
        triangle.lifts[next]! - hit.lift,
      ],
    },
  };
}

/*
 * A refusal with the inserted point's identity and chart and each located
 * triangle with its signs; nonfinite numbers are spelled out.
 */
function describe(
  detail: string,
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  hits: readonly Hit[],
  id: number,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): string {
  return (
    detail +
    "; diagnostic=" +
    JSON.stringify(
      {
        inserted: { id, chart: [...point] },
        period: period ?? null,
        indexed,
        hits: hits.map(
          (
            hit: Hit,
          ): {
            index: number;
            vertices: number[];
            lifts: number[];
            charts: number[][];
            lift: number;
            signs: number[];
            cover: number[][];
          } => {
            const triangle: IAutoMovieSolidMeshPlan.ITriangle =
              triangles[hit.index]!;
            return {
              index: hit.index,
              vertices: [...triangle.vertices],
              lifts: [...triangle.lifts],
              charts: triangle.vertices.map((corner: number): number[] => [
                ...vertices.get(corner)!,
              ]),
              lift: hit.lift,
              signs: [...hit.signs],
              cover: hit.chart.map(
                (corner: Readonly<AutoMovieVector2Tuple>): number[] => [
                  ...corner,
                ],
              ),
            };
          },
        ),
      },
      (_key: string, value: unknown): unknown => value,
    )
  );
}

/*
 * Unoriented identity of the existing diagonal, including its relative cover.
 */
function edgeKey(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  at: number,
): string {
  const next: number = (at + 1) % 3;
  const a: number = triangle.vertices[at]!;
  const b: number = triangle.vertices[next]!;
  const turn: number = triangle.lifts[next]! - triangle.lifts[at]!;
  return AutoMovieEngineSolidMeshConstraints.turnKey(a, b, turn);
}

/*
 * Bowyer and Watson's cavity of the point within the split: the unconstrained
 * neighbours whose circumcircles hold it, and those a visible, representable
 * insertion fan needs. Null where the fan cannot be represented.
 */
function cavity(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  hits: readonly Hit[],
  constraints: ReadonlySet<string>,
  id: number,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[] | null> {
  const adjacency: Map<string, number[]> = new Map();
  for (let index: number = 0; index < triangles.length; index++)
    for (let k: number = 0; k < 3; k++) {
      const identity: string = edgeKey(triangles[index]!, k);
      const owners: number[] = adjacency.get(identity) ?? [];
      owners.push(index);
      if (owners.length > 2)
        return {
          success: false,
          reason: "interior cavity needs manifold original diagonal incidence",
        };
      adjacency.set(identity, owners);
    }
  const selected: Map<number, Pick<Hit, "index" | "lift">> = new Map();
  const boundary: Map<string, Boundary> = new Map();
  const pending: Boundary[] = [];
  function add(hit: Pick<Hit, "index" | "lift">): IAutoMovieResult<undefined> {
    const previousHit: Pick<Hit, "index" | "lift"> | undefined = selected.get(
      hit.index,
    );
    if (previousHit !== undefined)
      return previousHit.lift === hit.lift
        ? { success: true, value: undefined }
        : {
            success: false,
            reason: "interior cavity wraps into incompatible point sheets",
          };
    selected.set(hit.index, hit);
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[hit.index]!;
    for (let k: number = 0; k < 3; k++) {
      const next: number = (k + 1) % 3;
      const edge: Boundary = {
        a: triangle.vertices[k]!,
        b: triangle.vertices[next]!,
        first: triangle.lifts[k]! - hit.lift,
        last: triangle.lifts[next]! - hit.lift,
      };
      const identity: string = AutoMovieEngineSolidMeshConstraints.turnKey(
        edge.a,
        edge.b,
        edge.last - edge.first,
      );
      const previous: Boundary | undefined = boundary.get(identity);
      if (previous !== undefined) {
        if (constraints.has(identity))
          return {
            success: false,
            reason: "interior cavity would erase an original source constraint",
          };
        if (
          previous.a !== edge.b ||
          previous.b !== edge.a ||
          previous.first !== edge.last ||
          previous.last !== edge.first
        )
          return {
            success: false,
            reason: "interior cavity has incompatible directed cover incidence",
          };
        boundary.delete(identity);
      } else {
        boundary.set(identity, edge);
        pending.push(edge);
      }
    }
    return { success: true, value: undefined };
  }
  for (const hit of hits) {
    const added: IAutoMovieResult<undefined> = add(hit);
    if (!added.success) return added;
  }
  for (let cursor: number = 0; cursor < pending.length; cursor++) {
    const edge: Boundary = pending[cursor]!;
    const identity: string = AutoMovieEngineSolidMeshConstraints.turnKey(
      edge.a,
      edge.b,
      edge.last - edge.first,
    );
    if (boundary.get(identity) !== edge) continue;
    // A side the point sees bounds the cavity unless the triangle beyond it holds the point in its circumcircle; a side it does not
    // see must be crossed.
    const visible: boolean = admitted(vertices, edge, point, period, indexed);
    if (constraints.has(identity)) {
      if (visible) continue;
      return { success: true, value: null };
    }
    const next: number | undefined = adjacency
      .get(identity)
      ?.find((index: number): boolean => !selected.has(index));
    if (next === undefined) {
      if (visible) continue;
      return { success: true, value: null };
    }
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[next]!;
    const at: number = triangle.vertices.indexOf(edge.a);
    if (at < 0)
      return {
        success: false,
        reason: "interior cavity neighbour lost its shared original endpoint",
      };
    const lift: number = triangle.lifts[at]! - edge.first;
    if (visible) {
      const corners: Readonly<AutoMovieVector2Tuple>[] = triangle.vertices.map(
        (corner: number, k: number): Readonly<AutoMovieVector2Tuple> => [
          vertices.get(corner)![0],
          vertices.get(corner)![1] +
            (triangle.lifts[k]! - lift) * (period ?? 0),
        ],
      );
      if (
        AutoMovieEngineConstruction.incircleSolidChart(
          corners[0]!,
          corners[1]!,
          corners[2]!,
          point,
        ) <= 0
      )
        continue;
    }
    const added: IAutoMovieResult<undefined> = add({
      index: next,
      lift,
    });
    if (!added.success) return added;
  }
  const retained: Set<string> = new Set();
  for (const edge of boundary.values()) {
    retained.add(`${edge.a}/${edge.first}`);
    retained.add(`${edge.b}/${edge.last}`);
  }
  for (const hit of selected.values())
    for (let k: number = 0; k < 3; k++) {
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[hit.index]!;
      if (
        !retained.has(
          `${triangle.vertices[k]}/${triangle.lifts[k]! - hit.lift}`,
        )
      )
        return { success: true, value: null };
    }
  const result: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.filter(
    (_: IAutoMovieSolidMeshPlan.ITriangle, index: number): boolean =>
      !selected.has(index),
  );
  for (const edge of boundary.values()) {
    const lifts: [number, number, number] = [0, edge.first, edge.last];
    result.push({ vertices: [id, edge.a, edge.b], lifts });
  }
  return { success: true, value: result };
}

/*
 * Every cavity edge must see the point, and its actual output triangle must
 * have a represented strict interior.
 */
function admitted(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edge: Boundary,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): boolean {
  const a: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
  const b: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
  const visibleA: Readonly<AutoMovieVector2Tuple> = [
    a[0],
    a[1] + edge.first * (period ?? 0),
  ];
  const visibleB: Readonly<AutoMovieVector2Tuple> = [
    b[0],
    b[1] + edge.last * (period ?? 0),
  ];
  if (AutoMovieEngineConstruction.orientSolidChart(visibleA, visibleB, point) <= 0) return false;
  const points: Readonly<AutoMovieVector2Tuple>[] = [point, visibleA, visibleB];
  const span: number =
    Math.max(points[0]![1], points[1]![1], points[2]![1]) -
    Math.min(points[0]![1], points[1]![1], points[2]![1]);
  if (
    period !== undefined &&
    (span > period / 2 || (indexed && span === period / 2))
  )
    return false;
  const center: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (value: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      AutoMovieEngineConstruction.orientSolidChart(value, points[(index + 1) % 3]!, center) > 0,
  );
}

/*
 * One directed side of a triangle: the edge from `corner` to the next corner.
 */
interface LegalizeSolidMeshSide {
  /*
   * Triangle index.
   */
  triangle: number;
  /*
   * Corner the side leaves.
   */
  corner: number;
}

/*
 * The flipped pair across a shared side, or null when the side is locally
 * Delaunay or a new triangle breaks the planner's representability rules. The
 * first returned triangle is `(P, S, R)` and the second `(S, Q, R)`, so the new
 * diagonal is the first triangle's side from corner 1 to corner 2.
 */
function flip(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  one: LegalizeSolidMeshSide,
  two: LegalizeSolidMeshSide,
  period: number | undefined,
  indexed: boolean,
  uniform: number,
  local:
    | ((
        ids: readonly number[],
        charts: readonly [number, number][],
      ) => [number, number])
    | undefined,
):
  | [IAutoMovieSolidMeshPlan.ITriangle, IAutoMovieSolidMeshPlan.ITriangle]
  | null {
  const t1: IAutoMovieSolidMeshPlan.ITriangle = triangles[one.triangle]!;
  const t2: IAutoMovieSolidMeshPlan.ITriangle = triangles[two.triangle]!;
  function at(
    t: IAutoMovieSolidMeshPlan.ITriangle,
    corner: number,
  ): [number, number] {
    return [t.vertices[corner % 3]!, t.lifts[corner % 3]!];
  }
  const [p, lp] = at(t1, one.corner);
  const [q, lq] = at(t1, one.corner + 1);
  const [r, lr] = at(t1, one.corner + 2);
  const [q2, lq2] = at(t2, two.corner);
  const [p2, lp2] = at(t2, two.corner + 1);
  const [s, ls2] = at(t2, two.corner + 2);
  // The second triangle must run the shared side backwards in the same cover.
  if (q2 !== q || p2 !== p) return null;
  const offset: number = lp - lp2;
  if (lq2 + offset !== lq) return null;
  const ls: number = ls2 + offset;
  const ids: number[] = [p, q, r, s];
  if (new Set(ids).size !== 4) return null;
  // One canonical cover: the least ID's occurrence at lift zero.
  const lifts: number[] = [lp, lq, lr, ls];
  const base: number = lifts[ids.indexOf(Math.min(...ids))]!;
  const points: Readonly<AutoMovieVector2Tuple>[] = ids.map(
    (id: number, k: number): Readonly<AutoMovieVector2Tuple> => {
      const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(id)!;
      return [stored[0], stored[1] + (lifts[k]! - base) * (period ?? 0)];
    },
  );
  // The quadrilateral read about its own centroid under the metric there: the uniform phase scale, or the local form's shear and scale.
  const cu: number =
    (points[0]![0] + points[1]![0] + points[2]![0] + points[3]![0]) / 4;
  const cv: number =
    (points[0]![1] + points[1]![1] + points[2]![1] + points[3]![1]) / 4;
  const [shear, scale]: [number, number] =
    local === undefined
      ? [0, uniform]
      : local(ids, points as [number, number][]);
  if (scale <= 0) return null;
  const scaled: Readonly<AutoMovieVector2Tuple>[] = points.map(
    (
      point: Readonly<AutoMovieVector2Tuple>,
    ): Readonly<AutoMovieVector2Tuple> => [
      point[0] - cu + shear * (point[1] - cv),
      (point[1] - cv) * scale,
    ],
  );
  const [P, Q, R, S] = scaled as [
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
  ];
  if (AutoMovieEngineConstruction.incircleSolidChart(P, Q, R, S) <= 0) return null;
  const [cp, cq, cr, cs] = points as [
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
    Readonly<AutoMovieVector2Tuple>,
  ];
  if (
    !represented([cp, cs, cr], period, indexed) ||
    !represented([cs, cq, cr], period, indexed)
  )
    return null;
  return [
    { vertices: [p, s, r], lifts: [0, ls - lp, lr - lp] },
    { vertices: [s, q, r], lifts: [0, lq - ls, lr - ls] },
  ];
}

/*
 * The planner's ear rule: positive, a represented strict centroid and a
 * sub-half-period span.
 */
function represented(
  points: Readonly<AutoMovieVector2Tuple>[],
  period: number | undefined,
  indexed: boolean,
): boolean {
  const phases: number[] = points.map(
    (point: Readonly<AutoMovieVector2Tuple>): number => point[1],
  );
  const span: number = Math.max(...phases) - Math.min(...phases);
  if (
    period !== undefined &&
    (span > period / 2 || (indexed && span === period / 2))
  )
    return false;
  const center: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (point: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      AutoMovieEngineConstruction.orientSolidChart(point, points[(index + 1) % 3]!, center) > 0,
  );
}

/*
 * A triangle side's identity with its relative cover turn.
 */
function legalizeSolidMeshEdge(
  triangle: IAutoMovieSolidMeshPlan.ITriangle,
  corner: number,
): string {
  const next: number = (corner + 1) % 3;
  return AutoMovieEngineSolidMeshConstraints.turnKey(
    triangle.vertices[corner]!,
    triangle.vertices[next]!,
    triangle.lifts[next]! - triangle.lifts[corner]!,
  );
}

interface ILegendEntry {
  label: string;
  color: number;
}

/*
 * A directed boundary occurrence in an explicit native cover.
 */
interface Edge extends IAutoMovieSolidMeshConstraints.ISegment {
  /*
   * Whether this exposed edge belongs only to the sampling domain.
   */
  domain: boolean;
}

/*
 * Whether a value is finite and of at least the smallest normal magnitude.
 */
function normal(value: number): boolean {
  return Math.abs(value) >= NORMAL;
}

/*
 * A witnessed probe on the left of one boundary edge, null when that edge
 * admits no represented corridor, or a named arithmetic failure.
 */
function corridor(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  edge: IAutoMovieSolidMeshConstraints.ISegment,
  period: number | undefined,
): IAutoMovieResult<Readonly<AutoMovieVector2Tuple> | null> {
  const first: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
  const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
  const end: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + edge.turn * (period ?? 0),
  ];
  const middle: Readonly<AutoMovieVector2Tuple> =
    AutoMovieEngineSolidMeshConstraints.midpoint(first, end);
  const dx: number = end[0] - first[0];
  const dy: number = end[1] - first[1];
  const length: number = Math.hypot(dx, dy);
  let clearance: number = length / 2;
  const own: string = AutoMovieEngineSolidMeshConstraints.key(edge);
  for (const other of edges) {
    const a: Readonly<AutoMovieVector2Tuple> = vertices.get(other.a)!;
    const b: Readonly<AutoMovieVector2Tuple> = vertices.get(other.b)!;
    const shifts: number[] = AutoMovieEngineSolidMeshConstraints.images(
      a[1],
      first[1],
      end[1],
      period,
    );
    for (const image of shifts) {
      const c: Readonly<AutoMovieVector2Tuple> = [
        a[0],
        a[1] + image * (period ?? 0),
      ];
      const d: Readonly<AutoMovieVector2Tuple> = [
        b[0],
        b[1] + (image + other.turn) * (period ?? 0),
      ];
      if (
        AutoMovieEngineSolidMeshConstraints.key(other) === own &&
        ((c[0] === first[0] &&
          c[1] === first[1] &&
          d[0] === end[0] &&
          d[1] === end[1]) ||
          (d[0] === first[0] &&
            d[1] === first[1] &&
            c[0] === end[0] &&
            c[1] === end[1]))
      )
        continue;
      clearance = Math.min(clearance, distance(middle, c, d));
    }
  }
  // Another constraint through this edge's midpoint, or an edge too short to measure, leaves this edge no corridor.
  if (!(clearance > 0) || !(length > 0)) return { success: true, value: null };
  for (let attempt: number = 0; attempt < 64; attempt++) {
    const step: number = clearance / 4;
    const probe: Readonly<AutoMovieVector2Tuple> = [
      middle[0] - (dy / length) * step,
      middle[1] + (dx / length) * step,
    ];
    if (AutoMovieEngineConstruction.orientSolidChart(first, end, probe) > 0) {
      const witness: IAutoMovieResult<boolean> = AutoMovieEngineConstruction.witnessSolidChartTriangle(
        vertices,
        edges,
        edge,
        probe,
        period,
      );
      if (!witness.success) return witness;
      if (witness.value) return { success: true, value: probe };
    }
    clearance /= 2;
  }
  return { success: true, value: null };
}

/*
 * Floating distance proposes a probe only; witness checks decide the
 * represented corridor.
 */
function distance(
  point: Readonly<AutoMovieVector2Tuple>,
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): number {
  const dx: number = b[0] - a[0];
  const dy: number = b[1] - a[1];
  const length: number = Math.hypot(dx, dy);
  const x: number = point[0] - a[0];
  const y: number = point[1] - a[1];
  if (length === 0) return Math.hypot(x, y);
  const at: number = Math.max(
    0,
    Math.min(length, x * (dx / length) + y * (dy / length)),
  );
  return Math.hypot(x - at * (dx / length), y - at * (dy / length));
}

/*
 * The curves of one chain: its sections in layer order, its guides by quarter,
 * then its axis, without any curve left with fewer than two points.
 * Parameter chain: The chain, whose layers give the principal stations in
 * millimetres.
 * Parameter surface: Its lofted surface.
 * Parameter phases: Samples per ring, a multiple of four.
 * Parameter steps: Subdivisions of each station interval.
 * Parameter blamed: Whether a diagnostic names this chain, which flags every curve
 * from the start.
 * Returns: The chain's curves in metres.
 */
function sampleChain(
  chain: IAutoMovieLoftChain,
  surface: IAutoMovieSolidSurface,
  phases: number,
  steps: number,
  blamed: boolean,
): IAutoMovieConstructionCurve[] {
  /*
   * Lowest owned station, mm: the surface's own bound, else the first layer.
   */
  const low: number | undefined = surface.domain?.[0] ?? chain.layers[0]?.y;

  /*
   * Highest owned station, mm: the surface's own bound, else the last layer.
   */
  const high: number | undefined =
    surface.domain?.[1] ?? chain.layers[chain.layers.length - 1]?.y;
  if (low === undefined || high === undefined || low > high)
    throw new Error(
      `sampleAutoMovieConstructionCurves: chain "${chain.name}" owns no station range, from ${low} to ${high}`,
    );

  /*
   * Ascending stations of the guides and the axis, and per station its layer
   * ordinal or -1.
   */
  const [stations, ordinals]: [number[], number[]] = stationsOf(
    chain.layers,
    low,
    high,
    steps,
  );

  /*
   * Section rings met so far, which is layer order because stations ascend.
   */
  const sections: IAutoMovieConstructionCurve[] = [];

  /*
   * The four rails, by quarter.
   */
  const guides: IAutoMovieConstructionCurve[] = [0, 1, 2, 3].map(
    (quarter: number): IAutoMovieConstructionCurve => ({
      id: `${chain.name}/guide/${quarter}`,
      kind: "guide",
      part: chain.name,
      closed: false,
      points: [],
      flagged: blamed,
    }),
  );

  /*
   * The centroid line of the sampled rings.
   */
  const axis: IAutoMovieConstructionCurve = {
    id: `${chain.name}/axis`,
    kind: "axis",
    part: chain.name,
    closed: false,
    points: [],
    flagged: blamed,
  };

  /*
   * The current station's ring in metres, flat xyz; reused across stations.
   */
  const ring: Float64Array = new Float64Array(3 * phases);
  for (let s: number = 0; s < stations.length; ++s) {
    sampleRing(surface, stations[s]!, ring);

    // A principal layer station publishes its whole ring as a section.
    if (ordinals[s]! >= 0) {
      /*
       * The ring's samples in phase order.
       */
      const points: number[] = Array.from(ring);
      sections.push({
        id: `${chain.name}/section/${ordinals[s]}`,
        kind: "section",
        part: chain.name,
        closed: true,
        points,
        flagged: blamed,
      });
    }

    // Every station extends each rail by the ring's sample at that rail's quarter.
    for (let quarter: number = 0; quarter < 4; ++quarter) {
      /*
       * Offset of the quarter's sample in the ring.
       */
      const at: number = 3 * quarter * (phases / 4);

      /*
       * The rail this quarter extends.
       */
      const guide: IAutoMovieConstructionCurve = guides[quarter]!;
      guide.points.push(ring[at]!, ring[at + 1]!, ring[at + 2]!);
    }

    /*
     * Sum of the ring's samples per axis.
     */
    const sum: [number, number, number] = [0, 0, 0];
    for (let k: number = 0; k < phases; ++k) {
      sum[0] += ring[3 * k]!;
      sum[1] += ring[3 * k + 1]!;
      sum[2] += ring[3 * k + 2]!;
    }
    axis.points.push(sum[0] / phases, sum[1] / phases, sum[2] / phases);
  }
  return [...sections, ...guides, axis].filter(
    (curve: IAutoMovieConstructionCurve): boolean => curve.points.length >= 6,
  );
}

/*
 * The ascending stations a chain's guides and axis are sampled at, with the
 * layer ordinal of each station that is a principal layer.
 *
 * The knots are the low end, every layer station inside the range and the high
 * end, without repeats; between consecutive knots the interval is cut into
 * `steps` equal parts. A layer on an end of the range gives that end its
 * ordinal.
 * Parameter layers: The chain's layers, stations strictly increasing.
 * Parameter low: Lowest owned station, mm.
 * Parameter high: Highest owned station, mm, at least `low`.
 * Parameter steps: Subdivisions of each interval between knots, a positive whole
 * number.
 * Returns: The stations in millimetres and, index for index, the layer ordinal
 * or -1 for a station that is not a layer.
 */
function stationsOf(
  layers: IAutoMovieLoftChain.ILayer[],
  low: number,
  high: number,
  steps: number,
): [number[], number[]] {
  /*
   * Knot stations, starting at the low end.
   */
  const knots: number[] = [low];

  /*
   * Layer ordinal of each knot, or -1.
   */
  const owners: number[] = [-1];
  for (let ordinal: number = 0; ordinal < layers.length; ++ordinal) {
    /*
     * This layer's station, mm.
     */
    const station: number = layers[ordinal]!.y;
    if (station < low || station > high) continue;
    if (station === knots[knots.length - 1])
      owners[owners.length - 1] = ordinal;
    else {
      knots.push(station);
      owners.push(ordinal);
    }
  }
  if (high > knots[knots.length - 1]!) {
    knots.push(high);
    owners.push(-1);
  }

  /*
   * Every sampled station, ascending.
   */
  const stations: number[] = [knots[0]!];

  /*
   * Layer ordinal of each sampled station, or -1.
   */
  const ordinals: number[] = [owners[0]!];
  for (let k: number = 1; k < knots.length; ++k) {
    /*
     * Lower knot of this interval.
     */
    const from: number = knots[k - 1]!;

    /*
     * Upper knot of this interval, written as itself so a layer station is not
     * rounded.
     */
    const to: number = knots[k]!;
    for (let j: number = 1; j < steps; ++j) {
      stations.push(from + ((to - from) * j) / steps);
      ordinals.push(-1);
    }
    stations.push(to);
    ordinals.push(owners[k]!);
  }
  return [stations, ordinals];
}

/*
 * Evaluate one ring of a surface at uniform phases into a buffer in metres.
 * Parameter surface: The surface, read through `point` when it has one and
 * `jet(...).p` otherwise.
 * Parameter station: The ring's station, mm.
 * Parameter ring: Flat xyz buffer of three components per phase; its length sets
 * the phase count.
 */
function sampleRing(
  surface: IAutoMovieSolidSurface,
  station: number,
  ring: Float64Array,
): void {
  /*
   * Samples around the ring.
   */
  const phases: number = ring.length / 3;

  for (let k: number = 0; k < phases; ++k) {
    /*
     * Phase of this sample, radians; `4 k / phases` is a whole number at each
     * quarter, so a quarter is exactly `q pi / 2`.
     */
    const phase: number = (Math.PI / 2) * ((4 * k) / phases);

    /*
     * The surface's point there, mm; possibly a vector the surface reuses, so
     * it is read at once.
     */
    const point: Readonly<[number, number, number]> =
      surface.point !== undefined
        ? surface.point(station, phase)
        : surface.jet(station, phase).p;
    for (let axis: number = 0; axis < 3; ++axis)
      ring[3 * k + axis] =
        point[axis]! / AutoMovieEngineConstructionViews.SCALE;
  }
}

/*
 * One boundary occurrence; the same original ID can occur on another sheet.
 */
interface Corner {
  /*
   * Original shared vertex ID.
   */
  id: number;
  /*
   * Explicit phase-cover image.
   */
  lift: number;
  /*
   * Coordinate of that occurrence.
   */
  point: Readonly<AutoMovieVector2Tuple>;
  /*
   * Original declared chart before its cover lift.
   */
  original: Readonly<AutoMovieVector2Tuple>;
}

/*
 * A positive ear retains every other original boundary occurrence on or inside
 * its triangle.
 */
function ear(
  corners: readonly Corner[],
  working: readonly number[],
  at: number,
  period: number | undefined,
  links: ReadonlyMap<string, number>,
  indexed: boolean,
  phaseLimit: number,
  occupied: ReadonlySet<string> | undefined,
): boolean {
  const a: Corner =
    corners[working[(at + working.length - 1) % working.length]!]!;
  const b: Corner = corners[working[at]!]!;
  const c: Corner = corners[working[(at + 1) % working.length]!]!;
  if (
    a.id === b.id ||
    b.id === c.id ||
    c.id === a.id ||
    AutoMovieEngineConstruction.orientSolidChart(a.point, b.point, c.point) <= 0
  )
    return false;
  const span: number =
    Math.max(a.point[1], b.point[1], c.point[1]) -
    Math.min(a.point[1], b.point[1], c.point[1]);
  if (
    span > phaseLimit ||
    (period !== undefined &&
      (span > period / 2 || (indexed && span === period / 2)))
  )
    return false;
  const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(a, c);
  if (
    (occupied?.has(key) === true && !links.has(key)) ||
    (links.has(key) && links.get(key) !== turn) ||
    !triangulateSolidBoundaryRepresented(a, b, c, period, indexed, phaseLimit)
  )
    return false;
  // Godot 7c97c2977's Triangulate::snip reads the ear's coordinates once.
  // Keep the bounds closed as in Jolt 7f019b736a52's AABox::Contains (MIT).
  // A point outside this rectangle is outside the ear and the diagonal's box.
  const minX: number = Math.min(a.point[0], b.point[0], c.point[0]);
  const maxX: number = Math.max(a.point[0], b.point[0], c.point[0]);
  const minY: number = Math.min(a.point[1], b.point[1], c.point[1]);
  const maxY: number = Math.max(a.point[1], b.point[1], c.point[1]);
  for (const index of working) {
    const candidate: Corner = corners[index]!;
    const x: number = candidate.point[0];
    const y: number = candidate.point[1];
    if (x < minX || maxX < x || y < minY || maxY < y) continue;
    if (
      (candidate.id === a.id && candidate.lift === a.lift) ||
      (candidate.id === b.id && candidate.lift === b.lift) ||
      (candidate.id === c.id && candidate.lift === c.lift)
    )
      continue;
    const outside: boolean =
      AutoMovieEngineConstruction.orientSolidChart(a.point, b.point, candidate.point) < 0 ||
      AutoMovieEngineConstruction.orientSolidChart(b.point, c.point, candidate.point) < 0 ||
      AutoMovieEngineConstruction.orientSolidChart(c.point, a.point, candidate.point) < 0;
    if (!outside || !separable(a, c, candidate, period, indexed, phaseLimit))
      return false;
  }
  return true;
}

/*
 * Two adjacent supplied primitives define sampling locality without moving
 * points or inventing a length tolerance.
 */
function locality(corners: readonly Corner[]): number {
  let limit: number = 0;
  for (let k: number = 0; k < corners.length; k++) {
    const a: number = corners[k]!.point[1];
    const b: number = corners[(k + 1) % corners.length]!.point[1];
    const c: number = corners[(k + 2) % corners.length]!.point[1];
    limit = Math.max(limit, Math.abs(b - a) + Math.abs(c - b));
  }
  return limit;
}

/*
 * Equal keys keep the first supplied occurrence, preserving the weak-walk tie
 * premise.
 */
function precedes(
  arc: number,
  tip: Corner,
  bestArc: number,
  bestId: number,
  bestLift: number,
): boolean {
  if (arc < bestArc) return true;
  if (arc > bestArc) return false;
  if (tip.id < bestId) return true;
  if (tip.id > bestId) return false;
  return tip.lift < bestLift;
}

/*
 * Do not cut a boxed original point off behind a diagonal with no represented
 * strict triangle.
 */
function separable(
  a: Corner,
  b: Corner,
  point: Corner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  if (
    point.point[0] < Math.min(a.point[0], b.point[0]) ||
    point.point[0] > Math.max(a.point[0], b.point[0]) ||
    point.point[1] < Math.min(a.point[1], b.point[1]) ||
    point.point[1] > Math.max(a.point[1], b.point[1])
  )
    return true;
  const side: number = AutoMovieEngineConstruction.orientSolidChart(
    a.point,
    b.point,
    point.point,
  );
  if (side === 0) return false;
  return side > 0
    ? triangulateSolidBoundaryRepresented(
        a,
        b,
        point,
        period,
        indexed,
        phaseLimit,
      )
    : triangulateSolidBoundaryRepresented(
        b,
        a,
        point,
        period,
        indexed,
        phaseLimit,
      );
}

/*
 * A straight global mesh edge cannot represent two different periodic
 * homotopies.
 */
function triangulateSolidBoundaryIdentity(a: Corner, b: Corner): [string, number] {
  return a.id === b.id
    ? [`${a.id}/${b.id}`, Math.abs(b.lift - a.lift)]
    : a.id < b.id
      ? [`${a.id}/${b.id}`, b.lift - a.lift]
      : [`${b.id}/${a.id}`, a.lift - b.lift];
}

/*
 * Test the actual output cover, preserving every vertex rather than clipping an
 * unrepresentable sliver.
 */
function triangulateSolidBoundaryRepresented(
  a: Corner,
  b: Corner,
  c: Corner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  const lifts: [number, number] = [b.lift - a.lift, c.lift - a.lift];
  const points: Readonly<AutoMovieVector2Tuple>[] = [
    a.original,
    [b.original[0], b.original[1] + lifts[0] * (period ?? 0)],
    [c.original[0], c.original[1] + lifts[1] * (period ?? 0)],
  ];
  const span: number =
    Math.max(points[0]![1], points[1]![1], points[2]![1]) -
    Math.min(points[0]![1], points[1]![1], points[2]![1]);
  if (
    span > phaseLimit ||
    (period !== undefined &&
      (span > period / 2 || (indexed && span === period / 2)))
  )
    return false;
  const center: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (point: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      AutoMovieEngineConstruction.orientSolidChart(point, points[(index + 1) % 3]!, center) > 0,
  );
}

/*
 * A nearest local sheet plus two neighbours each way; extra images reserve
 * image-count arithmetic only.
 */
function images(
  value: number,
  target: number,
  period: number | undefined,
): number[] {
  if (period === undefined) return [0];
  const nearest: number = Math.round((target - value) / period);
  return [nearest - 2, nearest - 1, nearest, nearest + 1, nearest + 2];
}

/*
 * A proper crossing is determined by four exact represented-point signs.
 */
function crosses(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  c: Readonly<AutoMovieVector2Tuple>,
  d: Readonly<AutoMovieVector2Tuple>,
): boolean {
  return (
    AutoMovieEngineConstruction.orientSolidChart(a, b, c) * AutoMovieEngineConstruction.orientSolidChart(a, b, d) < 0 &&
    AutoMovieEngineConstruction.orientSolidChart(c, d, a) * AutoMovieEngineConstruction.orientSolidChart(c, d, b) < 0
  );
}
