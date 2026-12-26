import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstruction,
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionContinuation,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionSource,
  IAutoMovieConstructionTrim,
  IAutoMovieConstructionView,
  IAutoMovieGeometryError,
  IAutoMovieLoftContract,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieConstructionSharedLoop,
} from "../../geometry/construction/IAutoMovieConstructionSharedLoop";
import type { IAutoMovieConstructionState } from "../../geometry/construction/IAutoMovieConstructionState";
import type { IAutoMovieConstructionWidths } from "../../geometry/construction/IAutoMovieConstructionWidths";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometrySolidBody } from "../../geometry/solid/AutoMovieGeometrySolidBody";
import { AutoMovieGeometrySolidIntersection } from "../../geometry/solid/AutoMovieGeometrySolidIntersection";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import { AutoMovieGeometrySolidTrim } from "../../geometry/solid/AutoMovieGeometrySolidTrim";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTrim } from "../../geometry/solid/IAutoMovieSolidTrim";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { realizeConstructionPatch } from "../construction-patch/realizeConstructionPatch";
import { constructionPortRealize } from "../construction-port/constructionPortRealize";
import { constructionProfileRealize } from "../construction-profile/constructionProfileRealize";
import { constructionProfileSkin } from "../construction-profile/constructionProfileSkin";
import { createConstructionLoft } from "../construction-profile/createConstructionLoft";
import { extendProfilePole } from "../construction-profile/extendProfilePole";
import { realizeProfileSource } from "../construction-profile/realizeProfileSource";
import { closeConstructionSkin } from "../construction-skin/closeConstructionSkin";
import { meshConstructionSkin } from "../construction-skin/meshConstructionSkin";
import { constructionSplitRealize } from "../construction-split/constructionSplitRealize";
import type { Ring as LoftStationRing } from "../loft/engineLoftStations/Ring";
import { bisect as bisectLoftStations } from "../loft/engineLoftStations/bisect";
import type { ISolidBodyMerged } from "../solid-body/ISolidBodyMerged";
import { solidBodyDraw } from "../solid-body/solidBodyDraw";
import { solidBodyMergeMerge } from "../solid-body/solidBodyMergeMerge";
import { solidBodyPublish } from "../solid-body/solidBodyPublish";
import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";
import { fairSolidMesh } from "../solid-chart-mesh/fairSolidMesh";
import { solidChainSurface } from "../solid-join/solidChainSurface";
import type { IConstructionSeedGrid } from "./IConstructionSeedGrid";
import type { IConstructionSelection } from "./IConstructionSelection";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";
import type { IRealizationFamilyProfile } from "./IRealizationFamilyProfile";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import type { IRealizeConstructionProps } from "./IRealizeConstructionProps";
import type { IRealizeConstructionRegion } from "./IRealizeConstructionRegion";
import type { IRealizeConstructionWithSkinProps } from "./IRealizeConstructionWithSkinProps";
import type { IRealizeConstructionWithoutSkinProps } from "./IRealizeConstructionWithoutSkinProps";
import { admitConstructionGrid } from "./admitConstructionGrid";
import { constructionContactPort } from "./constructionContactPort";
import { constructionContinuationRealize } from "./constructionContinuationRealize";
import { createConstructionSeeds } from "./createConstructionSeeds";
import { createConstructionSharedLoop } from "./createConstructionSharedLoop";
import { createConstructionWidths } from "./createConstructionWidths";
import { createRealizationProfiler } from "./createRealizationProfiler";
import { detachConstructionFinding } from "./detachConstructionFinding";
import { extendConstructionPoleGrid } from "./extendConstructionPoleGrid";
import { prepareConstructionTriangleReader } from "./prepareConstructionTriangleReader";
import { prepareConstructionVertexReader } from "./prepareConstructionVertexReader";
import { refineConstructionFacePhases } from "./refineConstructionFacePhases";
import { resampleConstructionFacePhases } from "./resampleConstructionFacePhases";
import { resolveConstructionLoft } from "./resolveConstructionLoft";
import { thinConstructionFaceStations } from "./thinConstructionFaceStations";
import { tracedConstructionWidths } from "./tracedConstructionWidths";
import { hypotBinary64 } from "../binary64/binary64Operations";

const readGeometryFailureReason = AutoMovieGeometryResultOperations.readGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;
type IConstructionSourceSlot = AutoMovieGeometrySolidConstructionOperations.IConstructionSourceSlot;
const admitConstruction = AutoMovieGeometrySolidConstructionOperations.admitConstruction;
const parameterConstructionViews = AutoMovieGeometrySolidConstructionOperations.parameterConstructionViews;
const partConstructionViews = AutoMovieGeometrySolidConstructionOperations.partConstructionViews;
const pointConstructionViews = AutoMovieGeometrySolidConstructionOperations.pointConstructionViews;
const restoreConstructionState = AutoMovieGeometrySolidConstructionOperations.restoreConstructionState;
const snapConstructionState = AutoMovieGeometrySolidConstructionOperations.snapConstructionState;

/**
 * Realize operator and boundary records with no final skin when explicitly
 * requested.
 */
export function realizeConstruction(
  construction: IAutoMovieConstruction,
  props: IRealizeConstructionWithoutSkinProps,
): IAutoMovieGeometryRealization.IWithoutSkin;

/**
 * Realize the normal required mesh when the skin request is omitted or true.
 */
export function realizeConstruction(
  construction: IAutoMovieConstruction,
  props: IRealizeConstructionWithSkinProps,
): IAutoMovieGeometryRealization.IRealization;

/**
 * A runtime boolean request returns either result; callers must distinguish
 * mesh from null.
 */
export function realizeConstruction(
  construction: IAutoMovieConstruction,
  props: IRealizeConstructionProps,
  selection?: IConstructionSelection,
):
  | IAutoMovieGeometryRealization.IRealization
  | IAutoMovieGeometryRealization.IWithoutSkin;

/**
 * Realize a construction tree: loft declared views or explicit complete
 * sources, apply joins, continuation, splits
 * (`constructionSplitRealize`: an open end split into two children's
 * bands, published with the chains) and trims in containment order, and draw
 * the body of trimmed faces as one skin sharing every boundary.
 *
 * An original profile node resolves its complete declaration and actual
 * functions from the call-owned profiles map; its qualified family/piece faces
 * retain their source atlas and shared boundaries without a sampled chain. Only
 * actual collapsed loop ends receive source Point0 fans. A node whose premise
 * breaks is left out with its diagnostic: a view part's broken station leaves
 * that station out, a join or a continuation that cannot keep its premises
 * leaves its part's whole subtree out and its host standing as it was, and a
 * trim that cannot keep its premises leaves its face uncut, so every admitted
 * tree realizes. Admission runs before any work and refuses the whole call by
 * throwing: a chord tolerance that is not positive, a node outside the closed
 * union, a name used twice, or a seed, continuation or trim naming a face that
 * is not a view part (or, where a blend may serve, a join) of the right
 * subtree. A trim's feet are solved to a thousandth of the chord tolerance. A
 * face's open end closes on its pole by a fan; an end with neither a pole nor a
 * shared ring stays open.
 * Parameter construction: The tree, metres and radians.
 * Parameter props: Positive metre chord tolerance, default-on skin and optional
 * immutable evaluated millimetre sources for explicit leaves.
 * Returns: The realization.
 */
export function realizeConstruction(
  construction: IAutoMovieConstruction,
  props: IRealizeConstructionProps,
  selection?: IConstructionSelection,
):
  | IAutoMovieGeometryRealization.IRealization
  | IAutoMovieGeometryRealization.IWithoutSkin {
  let profilingActive: boolean = props.profile !== undefined;
  const profiler: IRealizationProfiler | undefined =
    props.profile === undefined
      ? undefined
      : createRealizationProfiler(
          props.profile,
          undefined,
          (): boolean => profilingActive,
        );

  function execute():
    | IAutoMovieGeometryRealization.IRealization
    | IAutoMovieGeometryRealization.IWithoutSkin {
    let probes: ReadonlySet<string> | undefined;
    function runAdmit(): void {
      const admitted: ReturnType<typeof admitConstructionGrid> = admitConstructionGrid(
        props,
      );
      if (!admitted.success)
        throw new Error(readGeometryFailureReason(admitted));
      probes = admitted.value;
      const admittedTree: ReturnType<typeof admitConstruction> = admitConstruction(
        construction.root,
        selection?.slots,
      );
      if (!admittedTree.success)
        throw new Error(readGeometryFailureReason(admittedTree));
    }
    if (profiler === undefined) runAdmit();
    else profiler.measure("admit", construction.name, "construction", runAdmit);

  /**
   * The call's request, read once without changing construction admission.
   */
    const withSkin: boolean = selection?.skin ?? (props.skin !== false);
    // The grids the merges read on their blend faces; a face rolled back is never drawn.
    const gridReadings: Map<IAutoMovieSolidSurface, ISolidGridReadings> = new Map();
    const bisectRings:
    | Map<IAutoMovieSolidSurface, Map<number, LoftStationRing>>
    | undefined =
    withSkin && probes !== undefined
      ? new Map<IAutoMovieSolidSurface, Map<number, LoftStationRing>>()
      : undefined;
    function chordOf(face: string): number {
      return (props.chords?.get(face) ??
        props.chord) *
        CONSTRUCTION_VIEWS_SCALE;
    }
    const body: IAutoMovieSolidBody.IBody = AutoMovieGeometrySolidBody.create(
      construction.name,
      [],
    );
    const observe: IRealizeConstructionProps["onMesh"] = withSkin
      ? props.onMesh
      : undefined;
    const trace: IConstructionVertexTrace | undefined = selection?.trace ??
    (observe === undefined ? undefined : { sources: new Map(), boundary: new Map() });
    const seedGrids: Map<IAutoMovieSolidSurface, IConstructionSeedGrid> =
    new Map();
    const state: IAutoMovieConstructionState.IState = {
      faces: new Map(),
      chains: new Map(),
      chainList: [],
      chainSurfaces: [],
      blendSurfaces: [],
      joins: [],
      trims: [],
      diagnostics: [],
      overrides: new Map(),
    };
  /**
   * Append a named premise and its original findings.
   */
    function report(
    node: string, contract: string, detail: string,
    findings?: IAutoMovieConstructionState.IState["diagnostics"][number]["findings"],
  ): void {
      state.diagnostics.push({
        node,
        contract,
        detail,
        ...(findings === undefined ? {} : { findings }),
      });
    }

  /**
   * Preserve each operator diagnostic's order under its construction node.
   */
    function absorb(
    node: string,
    list: readonly IAutoMovieLoftContract.IDiagnostic[],
    findings?: IAutoMovieConstructionState.IState["diagnostics"][number]["findings"],
  ): void {
      for (let i: number = 0; i < list.length; ++i) {
        const d: IAutoMovieLoftContract.IDiagnostic = list[i]!;
        const own: readonly IAutoMovieGeometryError[] | undefined = d.findings;
        const original: readonly IAutoMovieGeometryError[] | undefined =
        i === 0 && findings !== undefined
          ? own === undefined
            ? findings
            : [
                ...own,
                ...findings.filter((item: IAutoMovieGeometryError): boolean => !own.includes(item)),
              ]
          : own;
        report(node, d.contract, d.detail, original);
      }
      if (list.length === 0 && findings !== undefined)
      report(node, "construction", findings.map((
        finding: IAutoMovieGeometryError,
      ): string => finding.reason).join("\n"), findings);
    }

    interface IPreparedLeaf {
      readonly chain: IAutoMovieLoftChain;
      readonly surface: IAutoMovieSolidSurface;
      readonly stations: number[];
      readonly phases: number[];
      readonly rings?: Map<number, LoftStationRing>;
    }

  /** Resolve a leaf and its station grid without changing the body or face indices. */
    function prepareView(
    node: IAutoMovieConstructionView | IAutoMovieConstructionSource,
    override: IAutoMovieConstructionState.IOverride | undefined,
    diagnostics: IAutoMovieConstructionState.IState["diagnostics"],
  ): IPreparedLeaf | null {
      function note(
      name: string,
      contract: string,
      detail: string,
      findings?: readonly IAutoMovieGeometryError[],
    ): null {
        diagnostics.push({
          node: name,
          contract,
          detail,
          ...(findings === undefined ? {} : { findings }),
        });
        return null;
      }
      const slot: IConstructionSourceSlot | undefined = selection !== undefined && node.type === "source"
        ? selection.slots.get(node)
        : undefined;
      try {
        const part: IAutoMovieResult<IAutoMovieViewPart, IAutoMovieGeometryError, null> =
        profiler === undefined
          ? partConstructionViews(node, props.sources)
          : profiler.measure(
              "leaf.part",
              node.name,
              "leaf",
              (): IAutoMovieResult<IAutoMovieViewPart, IAutoMovieGeometryError, null> =>
                partConstructionViews(node, props.sources),
            );
        if (part.warnings !== undefined)
        for (const warning of part.warnings)
          note(node.name, "surface", warning.reason, [warning]);
        if (!part.success) {
          if (slot !== undefined) slot.result = part;
          return note(
            node.name,
            node.type === "source" ? "source" : "axis",
            readGeometryFailureReason(part),
            part.errors,
          );
        }
        const loft: IAutoMovieViewLoft.IResult = resolveConstructionLoft(
          node.name,
          part.value,
          props,
          profiler,
        );
        if (slot !== undefined) slot.result = { success: true, value: loft };
        for (const d of loft.diagnostics)
        note(node.name, d.contract, d.detail, d.findings);
        if (loft.chain === null) return null;
        let chain: IAutoMovieLoftChain = loft.chain;
        if (override !== undefined) {
          const replaced: IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> =
          profiler === undefined
            ? override.apply(chain)
            : profiler.measure(
                "leaf.override",
                node.name,
                "leaf",
                (): IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> =>
                  override.apply(chain),
              );
          if (replaced.warnings !== undefined)
          for (const warning of replaced.warnings)
            note(node.name, "surface", warning.reason, [warning]);
          if (!replaced.success) {
            override.error = readGeometryFailureReason(replaced);
            override.findings = replaced.errors;
          } else {
            chain = replaced.value;
            override.applied = true;
          }
        }
        const resealed: ReturnType<typeof solidChainSurface> | null = override?.applied === true
          ? profiler === undefined
            ? solidChainSurface(chain)
            : profiler.measure(
                "leaf.override",
                node.name,
                "leaf",
                (): ReturnType<typeof solidChainSurface> =>
                  solidChainSurface(chain),
              )
          : null;
        if (resealed?.warnings !== undefined)
        for (const warning of resealed.warnings)
          note(node.name, "surface", warning.reason, [warning]);
        if (resealed?.success === false)
        return note(node.name, "surface", readGeometryFailureReason(resealed), resealed.errors);
        const surface: IAutoMovieSolidSurface | null = resealed?.value ??
        loft.surface;
        if (surface === null)
        return note(
          node.name,
          "surface",
          "the lofted chain carries no jets or its middle section is degenerate",
        );
        const [first, last]: [number, number] = surface.domain ?? [
        chain.layers[0]!.y,
        chain.layers[chain.layers.length - 1]!.y,
      ];
        const tips: number[] = [chain.pole, chain.opposite].flatMap(
          (pole: IAutoMovieLoftChain["pole"]): number[] =>
            pole?.source === undefined ? [] : [pole.source.station],
        );
      // The rings of the chain stand for the surface's points only when this
      // call sealed the surface from the chain. A supplied loft or a chain
      // with its own solid surface may report other points and findings.
        const sealed: boolean = chain.solid === undefined &&
          (resealed !== null || props.lofts?.has(part.value) !== true);
        const captureRings: Map<number, LoftStationRing> | undefined =
        sealed && bisectRings !== undefined && probes?.has(node.name) === true
          ? new Map<number, LoftStationRing>()
          : undefined;
        const stations: ReturnType<typeof bisectLoftStations> =
        profiler === undefined
          ? bisectLoftStations(
              chain,
              first,
              last,
              chordOf(node.name),
              8,
              captureRings,
            )
          : profiler.measure(
              "leaf.stations",
              node.name,
              "leaf",
              (): ReturnType<typeof bisectLoftStations> =>
                bisectLoftStations(
                  chain,
                  first,
                  last,
                  chordOf(node.name),
                  8,
                  captureRings,
                ),
            );
        if (stations.warnings !== undefined)
        for (const warning of stations.warnings)
          note(node.name, "surface", warning.reason, [warning]);
        if (!stations.success)
        return note(node.name, "surface", readGeometryFailureReason(stations), stations.errors);
        const keptStations: number[] = stations.value.filter(
          (station: number): boolean => !tips.includes(station),
        );
        const facePhases: number[] =
        chain.phases !== undefined
          ? [...chain.phases]
          : Array.from(
              { length: chain.samples },
              (_: unknown, k: number): number =>
                (2 * Math.PI * k) / chain.samples,
            );
        if (profiler !== undefined) {
          const entry: IRealizationFamilyProfile = profiler.family(
            node.name,
            "leaf",
          );
          entry.stationsIn = keptStations.length;
          entry.stationsOut = keptStations.length;
          entry.phasesIn = facePhases.length;
          entry.phasesOut = facePhases.length;
        }
        return {
        chain,
        surface,
        stations: keptStations,
        phases: facePhases,
        ...(captureRings !== undefined && stations.warnings === undefined
          ? { rings: captureRings }
          : {}),
      };
      } catch (error: unknown) {
        if (node.type !== "source") throw error;
        const reason: string = error instanceof Error
          ? error.message
          : String(error);
        const failure: ReturnType<typeof refuseGeometry> = refuseGeometry(
          "surface",
          reason,
          {
            path: "$input.root",
            value: node.name,
          },
        );
        if (slot !== undefined && slot.result === undefined)
        slot.result = failure;
        return note(
        node.name,
        "source",
        `evaluated source ${node.source} failed while preparing its face: ${reason}`,
        failure.errors,
      );
      }
    }

  /**
   * Prepare unconditional siblings before solving any join in this subtree.
   * A continuation needs its host boundary for the override. A port or split
   * may reject its part entirely. Let each such operator request its own batch.
   */
    function prepareBranch(node: IAutoMovieConstructionNode): () => void {
      if (node.type === "join") {
        const host: () => void = prepareBranch(node.host);
        const part: () => void = prepareBranch(node.part);
        return (): void => join(node, host, part);
      }
      if (node.type !== "view" && node.type !== "source")
      return (): void => walk(node);
      const diagnostics: IAutoMovieConstructionState.IState["diagnostics"] = [];
      const leaf: IPreparedLeaf | null = prepareView(
        node,
        state.overrides.get(node.name),
        diagnostics,
      );
      return (): void => {
        for (const diagnostic of diagnostics)
          state.diagnostics.push(diagnostic);
        if (leaf === null) return;
        const { chain, surface, stations, phases, rings } = leaf;
        if (rings !== undefined) bisectRings?.set(surface, rings);
        state.faces.set(node.name, body.faces.length);
        body.faces.push({ surface, stations, phases, cycles: [] });
        state.chains.set(node.name, chain);
        state.chainList.push(chain);
        state.chainSurfaces.push(surface);
        trace?.sources.set(surface, node);
      };
    }

  /**
   * Realize the part transactionally against the host already retained by this
   * node.
   */
    function join(
    node: IAutoMovieConstructionJoin,
    publishHost: () => void,
    publishPart: () => void,
  ): void {
      const op: "merge" | "diff" = node.kind === "merge" ? "merge" : "diff";
      if (profiler !== undefined) {
        if (op === "merge") profiler.record.counters.merges += 1;
        else profiler.record.counters.diffs += 1;
        profiler.family(node.name, op);
      }
      publishHost();
      const snapshot: IAutoMovieConstructionState.ISnapshot =
      snapConstructionState(body, state);
      publishPart();
    /**
     * Restore the same host checkpoint when this join cannot be retained.
     */
      function fail(
      contract: string,
      detail: string,
      findings?: readonly IAutoMovieGeometryError[],
    ): void {
        report(node.name, contract, detail, findings);
        restoreConstructionState(body, state, snapshot);
      }
      const partIndex: number | undefined = state.faces.get(node.seed.partFace);
      const hostIndex: number | undefined = state.faces.get(node.seed.hostFace);
      if (partIndex === undefined || partIndex < snapshot.faces)
      return fail(
        "seed face",
        `the part face ${node.seed.partFace} was not realized`,
      );
      if (hostIndex === undefined || hostIndex >= snapshot.faces)
      return fail(
        "seed face",
        `the host face ${node.seed.hostFace} was not realized`,
      );
      const partSurface: IAutoMovieSolidSurface = body.faces[partIndex]!.surface;
      const { atlas, index }: ReturnType<typeof AutoMovieGeometrySolidBody.atlas> =
      profiler === undefined
        ? AutoMovieGeometrySolidBody.atlas(body, partIndex)
        : profiler.measure(
            `${op}.atlas`,
            node.name,
            op,
            (): ReturnType<typeof AutoMovieGeometrySolidBody.atlas> =>
              AutoMovieGeometrySolidBody.atlas(body, partIndex),
          );
      const face: number = index.indexOf(hostIndex);
      const tolerance: number = node.tolerance * CONSTRUCTION_VIEWS_SCALE;
    // A mixed join declares its contact as a loop both surfaces share, so nothing is seeded or traced.
      let input: IAutoMovieSolidBody.IMerge["join"];
      if (node.loop !== undefined) {
        const prepared: IAutoMovieConstructionSharedLoop.IResult =
        profiler === undefined
          ? createConstructionSharedLoop(node, partSurface, atlas, face)
          : profiler.measure(
              `${op}.sharedLoop`,
              node.name,
              op,
              (): IAutoMovieConstructionSharedLoop.IResult =>
                createConstructionSharedLoop(node, partSurface, atlas, face),
            );
        if (prepared.warnings !== undefined)
        for (const warning of prepared.warnings)
          report(node.name, warning.contract, warning.reason, [warning]);
        if (!prepared.success) {
          for (const error of prepared.errors)
          report(node.name, error.contract, error.reason, [error]);
          return restoreConstructionState(body, state, snapshot);
        }
        input = prepared.value.join;
      } else {
        const layers: number[] = state.chains
        .get(node.seed.partFace)!
        .layers.map((l: IAutoMovieLoftChain.ILayer): number => l.y);
        const seedResult: IAutoMovieResult<IAutoMovieSolidIntersection.IInput["seed"], IAutoMovieGeometryError, null> =
        profiler === undefined
          ? createConstructionSeeds(
              node.seed,
              partSurface,
              layers,
              atlas.faces[face]!,
              face,
              tolerance,
              undefined,
              seedGrids,
            )
          : ((): IAutoMovieResult<IAutoMovieSolidIntersection.IInput["seed"], IAutoMovieGeometryError, null> => {
              profiler.record.counters.seedCalls += 1;
              profiler.family(node.name, op).seedCalls += 1;
              return profiler.measure(
                `${op}.seeds`,
                node.name,
                op,
                (): IAutoMovieResult<IAutoMovieSolidIntersection.IInput["seed"], IAutoMovieGeometryError, null> =>
                  createConstructionSeeds(
                    node.seed,
                    partSurface,
                    layers,
                    atlas.faces[face]!,
                    face,
                    tolerance,
                    undefined,
                    seedGrids,
                  ),
              );
            })();
        if (seedResult.warnings !== undefined)
        for (const warning of seedResult.warnings)
          report(node.name, "seed", warning.reason, [warning]);
        if (!seedResult.success)
        return fail("seed", readGeometryFailureReason(seedResult), seedResult.errors);
        const seed: IAutoMovieSolidIntersection.IInput["seed"] = seedResult.value;
        const parameter: IAutoMovieSolidIntersection.IParameter =
        parameterConstructionViews(node.parameter!);
        let traced: IAutoMovieConstructionWidths.ITraced | null = null;
        if (
        node.contactPort !== undefined ||
        tracedConstructionWidths(node.partWidth) ||
        tracedConstructionWidths(node.hostWidth)
      ) {
          const r: IAutoMovieSolidIntersection.IResult =
          profiler === undefined
            ? AutoMovieGeometrySolidIntersection.trace({
                part: partSurface,
                host: { type: "atlas", atlas },
                seed,
                parameter,
                count: node.count,
                tolerance,
                grazing: node.grazing,
              })
            : ((): IAutoMovieSolidIntersection.IResult => {
                profiler.record.counters.traceCalls += 1;
                profiler.family(node.name, op).traceCalls += 1;
                return profiler.measure(
                  `${op}.trace`,
                  node.name,
                  op,
                  (): IAutoMovieSolidIntersection.IResult =>
                    AutoMovieGeometrySolidIntersection.trace({
                      part: partSurface,
                      host: { type: "atlas", atlas },
                      seed,
                      parameter,
                      count: node.count,
                      tolerance,
                      grazing: node.grazing,
                    }),
                );
              })();
          if (
          r.curve === null ||
          (node.contactPort !== undefined && r.diagnostics.length !== 0)
        ) {
            absorb(node.name, r.diagnostics);
            return restoreConstructionState(body, state, snapshot);
          }
          traced = {
          curve: r.curve,
          part: partSurface,
          host: atlas,
          diff: node.kind === "diff",
        };
        }
        const width: IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"], IAutoMovieGeometryError, null> =
        profiler === undefined
          ? createConstructionWidths(
              node.partWidth,
              node.hostWidth,
              parameter.kind === "phase",
              traced,
            )
          : profiler.measure(
              `${op}.widths`,
              node.name,
              op,
              (): IAutoMovieResult<IAutoMovieSolidJoin.IInput["width"], IAutoMovieGeometryError, null> =>
                createConstructionWidths(
                  node.partWidth,
                  node.hostWidth,
                  parameter.kind === "phase",
                  traced,
                ),
            );
        if (width.warnings !== undefined)
        for (const warning of width.warnings)
          report(node.name, "width", warning.reason, [warning]);
        if (!width.success)
        return fail("width", readGeometryFailureReason(width), width.errors);
        input = {
        seed,
        parameter,
        count: node.count,
        tolerance,
        grazing: node.grazing,
        width: width.value,
        ...(traced === null ? {} : { curve: traced.curve }),
        ...(node.clamp === undefined ? {} : { clamp: node.clamp }),
      };
      }
      if (node.kind === "diff") body.faces[partIndex]!.inverted = true;
      const mergeInput: IAutoMovieSolidBody.IMerge = {
      name: node.name,
      kind: node.kind,
      part: { type: "index", index: partIndex },
      join: { ...input, continuity: node.continuity },
      count: node.count,
      rows: node.rows,
      ...(node.interiorGuide === undefined
        ? {}
        : { interiorGuide: node.interiorGuide }),
    };
      const attempted: ReturnType<typeof solidBodyMergeMerge> =
      solidBodyMergeMerge(body, mergeInput, profiler, { atlas, index });
      if (attempted.warnings !== undefined)
      for (const warning of attempted.warnings)
        report(node.name, "merge", warning.reason, [warning]);
      const merged: ISolidBodyMerged = attempted.value;
      if (merged.blend === null || merged.join === null) {
        if (
        node.contactPort !== undefined &&
        input.curve !== undefined &&
        state.chains.has(node.seed.hostFace)
      ) {
          const part: IAutoMovieLoftChain | undefined =
          state.chains.get(node.seed.partFace);
          const port: ReturnType<typeof constructionContactPort> | null = part === undefined
            ? null
            : profiler === undefined
              ? constructionContactPort(
                  node,
                  input.curve,
                  atlas.faces[face]!,
                  face,
                  part.layers[0]!.y,
                  node.contactPort * CONSTRUCTION_VIEWS_SCALE,
                )
              : profiler.measure(
                  `${op}.contactPort`,
                  node.name,
                  op,
                  (): ReturnType<typeof constructionContactPort> =>
                    constructionContactPort(
                      node,
                      input.curve!,
                      atlas.faces[face]!,
                      face,
                      part.layers[0]!.y,
                      node.contactPort! * CONSTRUCTION_VIEWS_SCALE,
                    ),
                );
          if (port?.warnings !== undefined)
          for (const warning of port.warnings)
            report(node.name, "contact port", warning.reason, [warning]);
          if (port !== null && !port.success)
          for (const error of port.errors)
            report(node.name, "contact port", error.reason, [error]);
          if (port?.success && port.value !== null) {
            if (profiler === undefined) {
              constructionPortRealize(
                port.value,
                body,
                state,
                walk,
                report,
                snapshot,
              );
            } else {
              profiler.record.counters.contactPorts += 1;
              const resolvedPort: IAutoMovieConstructionPort = port.value;
              profiler.measure(`${op}.contactPort`, node.name, op, (): void =>
                constructionPortRealize(
                  resolvedPort,
                  body,
                  state,
                  walk,
                  report,
                  snapshot,
                ),
              );
            }
            if (!state.faces.has(node.name))
            absorb(node.name, merged.diagnostics, attempted.success ? undefined : attempted.errors);
            return;
          }
        }
        absorb(
          node.name,
          merged.diagnostics,
          attempted.success ? undefined : attempted.errors,
        );
        return restoreConstructionState(body, state, snapshot);
      }
      absorb(node.name, merged.diagnostics);
      const blendFace: number = body.faces.length - 1;
      state.faces.set(node.name, blendFace);
      state.blendSurfaces.push(body.faces[blendFace]!.surface);
      if (withSkin && merged.readings !== null)
        gridReadings.set(body.faces[blendFace]!.surface, merged.readings);
      trace?.sources.set(body.faces[blendFace]!.surface, node);

    // The blend's band, faired once the skin is drawn (`IAutoMovieConstructionJoin.fair`).
      if (node.fair !== undefined)
      (state.fairs ??= []).push({
        surface: body.faces[blendFace]!.surface,
        radius: node.fair * CONSTRUCTION_VIEWS_SCALE,
      });
      state.joins.push({
        name: node.name,
        hostFace: node.seed.hostFace,
        partFace: node.seed.partFace,
        join: merged.join,
        blend: merged.blend,
      });
    }

  /**
   * Publish a shared open end only after the part's actual boundary is
   * realized.
   */
    function continuation(node: IAutoMovieConstructionContinuation): void {
      if (profiler === undefined) {
        constructionContinuationRealize(node, body, state, walk, report);
        return;
      }
      profiler.record.counters.continuations += 1;
      profiler.measure("continue", node.name, "continue", (): void =>
        constructionContinuationRealize(node, body, state, walk, report),
      );
    }

  /**
   * Leave the existing face unchanged when the declared trim cannot be
   * prepared.
   */
    function trim(node: IAutoMovieConstructionTrim): void {
      if (profiler !== undefined) {
        profiler.record.counters.trims += 1;
        profiler.family(node.name, "trim");
      }
      walk(node.host);
      const index: number | undefined = state.faces.get(node.face);
      if (index === undefined)
      return report(
        node.name,
        "trim face",
        `the face ${node.face} was not realized`,
      );
      const faceIndex: number = index;
      const surface: IAutoMovieSolidSurface = body.faces[faceIndex]!.surface;
      const result: IAutoMovieSolidTrim.IResult =
      profiler === undefined
        ? AutoMovieGeometrySolidTrim.create(
            surface,
            node.landmarks.map(pointConstructionViews),
            node.guesses.map(
              ({
                station,
                phase,
              }: IAutoMovieConstructionChartPoint): AutoMovieGeometrySolidTrim.IGuess => ({
                station: station * CONSTRUCTION_VIEWS_SCALE,
                phase,
              }),
            ),
            chordOf(node.face) / 1000,
          )
        : profiler.measure(
            "trim.project",
            node.name,
            "trim",
            (): IAutoMovieSolidTrim.IResult =>
              AutoMovieGeometrySolidTrim.create(
                surface,
                node.landmarks.map(pointConstructionViews),
                node.guesses.map(
                  ({
                    station,
                    phase,
                  }: IAutoMovieConstructionChartPoint): AutoMovieGeometrySolidTrim.IGuess => ({
                    station: station * CONSTRUCTION_VIEWS_SCALE,
                    phase,
                  }),
                ),
                chordOf(node.face) / 1000,
              ),
          );
      absorb(node.name, result.diagnostics, result.errors);
      if (result.warnings !== undefined)
      for (const warning of result.warnings)
        report(node.name, "trim", warning.reason, [warning]);
      if (result.trim === null) return;
      const t: IAutoMovieSolidTrim.ITrim = result.trim;
      function sampleTrim(): void {
        const count: number =
        AutoMovieGeometrySolidTrim.DENSITY * node.landmarks.length;
        const chart: [number, number][] = Array.from(
          { length: count },
          (_: unknown, m: number): [number, number] => {
            const at: [number, number, number, number] = t.at(
              (2 * Math.PI * m) / count,
            );
            return [at[0], at[1]];
          },
        );
        const points: AutoMovieVector3Tuple[] = [];
        for (const [u, v] of chart) {
          const sampled: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(
            surface,
            u,
            v,
          );
          if (sampled.warnings !== undefined)
          for (const warning of sampled.warnings)
            report(node.name, "trim", warning.reason, [warning]);
          if (!sampled.success)
          return report(node.name, "trim", readGeometryFailureReason(sampled), sampled.errors);
        // The surface may reuse its tuple. Keep one value for each chart
        // until every sample succeeds and the complete hole can be emitted.
          points.push([...sampled.value]);
        }
        const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
          body.mesh,
          surface,
        );
        const vertices: number[] = points.map(
          (point: AutoMovieVector3Tuple, m: number): number =>
            AutoMovieGeometrySolidMeshWrite.vertex(
              body.mesh,
              point,
              owner,
              chart[m]![0],
              chart[m]![1],
            ),
        );
        body.faces[faceIndex]!.cycles.push({
        kind: "hole",
        vertices,
        chart,
        neighbours: chart.map(
          (c: [number, number], m: number): IAutoMovieSolidCycle.INeighbour => ({
            face: -1,
            from: c,
            to: chart[(m + 1) % count]!,
          }),
        ),
      });
        state.trims.push(t);
      }
      if (profiler === undefined) sampleTrim();
      else profiler.measure("trim.sample", node.name, "trim", sampleTrim);
    }

  /**
   * Dispatch only the closed construction union in containment order.
   */
    function walk(node: IAutoMovieConstructionNode): void {
      switch (node.type) {
        case "view":
        case "source":
        case "join":
          return prepareBranch(node)();
        case "loft": {
          const draw = (): void => {
            const source: ReturnType<typeof createConstructionLoft> =
              createConstructionLoft(node);
            if (source.success)
              realizeProfileSource(
                source.value,
                "loft",
                body,
                state,
                chordOf(node.name),
              );
            else
              for (const error of source.errors)
                report(node.name, "loft", error.reason, [error]);
          };
          if (profiler === undefined) return draw();
          profiler.record.counters.profiles += 1;
          return profiler.measure("profile", node.name, "profile", draw);
        }
        case "profile":
          if (profiler === undefined)
          return constructionProfileRealize(
            node,
            props.profiles,
            body,
            state,
            chordOf(node.name),
          );
          profiler.record.counters.profiles += 1;
          return profiler.measure("profile", node.name, "profile", (): void =>
            constructionProfileRealize(
              node,
              props.profiles,
              body,
              state,
              chordOf(node.name),
            ),
          );
        case "continue":
          return continuation(node);
        case "split":
          if (profiler === undefined)
          return constructionSplitRealize(node, body, state, walk, report);
          profiler.record.counters.splits += 1;
          return profiler.measure("split", node.name, "split", (): void =>
            constructionSplitRealize(node, body, state, walk, report),
          );
        case "port":
          if (profiler === undefined)
          return constructionPortRealize(node, body, state, walk, report);
          profiler.record.counters.ports += 1;
          return profiler.measure("port", node.name, "port", (): void =>
            constructionPortRealize(node, body, state, walk, report),
          );
        case "patch":
          return profiler === undefined
            ? realizeConstructionPatch(node, body, state, walk, report)
            : profiler.measure("patch", node.name, "patch", (): void =>
                realizeConstructionPatch(node, body, state, walk, report),
              );
        case "trim":
          return trim(node);
      }
    }

    walk(construction.root);
    // Every trim is known now, and the grid bounds are published below.
    for (const end of state.profileEnds ?? []) extendProfilePole(body, end, report);
    function publish(): IAutoMovieSolidBody.IPublished {
      return profiler === undefined
        ? solidBodyPublish(body, trace?.boundary)
        : profiler.measure(
            "body.publish",
            construction.name,
            "construction",
            (): IAutoMovieSolidBody.IPublished =>
              solidBodyPublish(body, trace?.boundary),
          );
    }
  // Only faces with meshLoops publish grid bounds, and resampling skips
  // those faces. Drawing appends rows and fairing changes positions alone.
  // The pre-draw charts and their row numbers therefore serve both outputs.
    const captured: IAutoMovieSolidBody.IPublished | undefined =
    withSkin && selection?.capture === true ? publish() : undefined;
    if (withSkin) {
    // Apply optional per-face display-grid tessellation budgets after all
    // analytic joins, ports, splits, continuations and trims have settled,
    // keeping shared boundary cycles intact and exact `[owner, u, v]` charts.
      if (props.grid !== undefined && props.grid.size > 0) {
        for (const face of body.faces) {
          if (
          face.meshLoops !== undefined ||
          !state.chains.has(face.surface.name)
        )
          continue;
          const spec: IAutoMovieGeometryRealization.IFaceGrid | undefined =
          props.grid.get(face.surface.name);
          if (spec === undefined) continue;
          const activeSpec: IAutoMovieGeometryRealization.IFaceGrid = spec;
          function resampleFace(): void {
            let nextPhases: number[] =
            activeSpec.phases === undefined
              ? face.phases
              : resampleConstructionFacePhases(
                  face.phases,
                  face.surface.period,
                  activeSpec.phases,
                  activeSpec.phaseWindows,
                );
            let columns: Map<number, Float64Array> | undefined;
            if (
            activeSpec.phaseChord !== undefined ||
            activeSpec.requiredPhases?.length
          ) {
              columns = new Map();
              const refined = refineConstructionFacePhases(
                face.surface,
                face.stations,
                face.phases,
                nextPhases,
                activeSpec,
                columns,
                bisectRings?.get(face.surface),
              );
              for (const warning of refined.warnings ?? [])
              report(face.surface.name, "surface", warning.reason, [warning]);
              if (!refined.success) {
                report(
                  face.surface.name,
                  "surface",
                  readGeometryFailureReason(refined),
                  refined.errors,
                );
                return;
              }
              nextPhases = refined.value;
            }
            const thinned: ReturnType<typeof thinConstructionFaceStations> =
            thinConstructionFaceStations(
              face.surface,
              face.stations,
              nextPhases,
              activeSpec,
              bisectRings?.get(face.surface),
              columns,
            );
            if (thinned.warnings !== undefined)
            for (const warning of thinned.warnings)
              report(face.surface.name, "surface", warning.reason, [warning]);
            if (!thinned.success) {
              report(
                face.surface.name,
                "surface",
                readGeometryFailureReason(thinned),
                thinned.errors,
              );
              return;
            }
            face.phases = nextPhases;
            face.stations = thinned.value;
            if (profiler !== undefined) {
              profiler.record.counters.gridFacesResampled += 1;
              const entry: IRealizationFamilyProfile = profiler.family(
                face.surface.name,
              );
              entry.phasesOut = nextPhases.length;
              entry.stationsOut = thinned.value.length;
            }
          }
          if (profiler === undefined) resampleFace();
          else
          profiler.measure(
            "grid.resample",
            face.surface.name,
            "face",
            resampleFace,
          );
        }
        bisectRings?.clear();
      }
    // Joins and optional grid thinning have settled. Only now are the
    // extreme retained trim stations known on each capped loft.
      for (const face of body.faces) {
        const chain = state.chains.get(face.surface.name);
        if (chain?.pole === undefined) continue;
        const bottom = chain.pole.end === "bottom"
          ? chain.pole
          : chain.opposite;
        const top = chain.pole.end === "top" ? chain.pole : chain.opposite;
        extendConstructionPoleGrid(
          face,
          bottom?.source?.station,
          top?.source?.station,
        );
      }
    // Rollbacks finished before this private mesh enters face publication.
      const drawn: ReturnType<typeof AutoMovieGeometrySolidBody.draw> =
      solidBodyDraw(body, profiler, gridReadings, true);
      if (drawn.warnings !== undefined)
      for (const warning of drawn.warnings)
        report(warning.face, "face triangulation", warning.reason, [warning]);
      if (!drawn.success)
      for (const error of drawn.errors)
        report(error.face, "face triangulation", error.reason, [error]);
      const open: IAutoMovieSolidMesh.IOpen[][] = drawn.value;
      function closeSkin(): void {
        const skin: ReturnType<typeof closeConstructionSkin> =
        closeConstructionSkin(body, state, open);
        if (!skin.success)
        report(construction.name, "skin", readGeometryFailureReason(skin), skin.errors);
        if (skin.warnings !== undefined)
        for (const warning of skin.warnings)
          report(construction.name, "skin", warning.reason, [warning]);
        constructionProfileSkin(body, state.profileEnds ?? [], open, report);
      }
      if (profiler === undefined) closeSkin();
      else profiler.measure("skin.close", construction.name, "construction", closeSkin);

    // The fills a split or a merge declares, and the construction's own fills about its datum points (`IAutoMovieConstruction.fills`), once
    // every face is drawn and closed, so each region reads the whole skin round it. A region about a surface (a merge's blend) starts from
    // every vertex that surface owns; a datum's disc is centred on the skin vertex nearest it.
    // Vertices bucketed by owner in one pass, ascending within each bucket, so
    // every surface region reads its own list instead of rescanning the skin.
      function prepareFairRegions(): IRealizeConstructionRegion[] {
        let owned: number[][] | undefined;
        const list: IRealizeConstructionRegion[] = (state.fairs ?? [])
        .map(
          (
            fair: NonNullable<
              IAutoMovieConstructionState.IState["fairs"]
            >[number],
          ): IRealizeConstructionRegion => {
            if (fair.surface === undefined)
              return { vertices: fair.vertices ?? [], radius: fair.radius };
            const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
              body.mesh,
              fair.surface,
            );
            if (owned === undefined) {
              owned = [];
              for (
                let v: number = 0;
                3 * v < body.mesh.positions.length;
                ++v
              ) {
                const at: number = body.mesh.coordinates[3 * v]!;
                (owned[at] ??= []).push(v);
              }
            }
            return { vertices: owned[owner] ?? [], radius: fair.radius };
          },
        )
        .filter(
          (fair: IRealizeConstructionRegion): boolean => fair.vertices.length > 0,
        );
        for (const [k, fill] of (construction.fills ?? []).entries()) {
          const radius: number = fill.radius * CONSTRUCTION_VIEWS_SCALE;
          if (radius <= 0) {
            report(
              construction.name,
              "fill",
              `fill ${k}: its radius is not positive`,
            );
            continue;
          }
          let point: AutoMovieVector3Tuple;
          if ("point" in fill) {
            point = [
            fill.point[0] * CONSTRUCTION_VIEWS_SCALE,
            fill.point[1] * CONSTRUCTION_VIEWS_SCALE,
            fill.point[2] * CONSTRUCTION_VIEWS_SCALE,
          ];
          } else {
            const { face, stationShare, phase }: typeof fill.anchor = fill.anchor;
            const index: number | undefined = state.faces.get(face);
            const surface: IAutoMovieSolidSurface | undefined =
            index === undefined ? undefined : body.faces[index]?.surface;
            if (
            surface?.domain === undefined ||
            stationShare < 0 ||
            stationShare > 1
          ) {
              report(
                construction.name,
                "fill",
                `fill ${k}: invalid anchor on ${face}`,
              );
              continue;
            }
            const [start, end]: [number, number] = surface.domain;
            const station: number =
            stationShare === 1 ? end : start + stationShare * (end - start);
            const sampled: ReturnType<typeof solidSurfacePoint> =
            solidSurfacePoint(surface, station, phase);
            if (sampled.warnings !== undefined)
            for (const warning of sampled.warnings)
              report(construction.name, "fill", warning.reason, [warning]);
            if (!sampled.success) {
              report(
                construction.name,
                "fill",
                readGeometryFailureReason(sampled),
                sampled.errors,
              );
              continue;
            }
            point = sampled.value;
          }
          const positions: number[] = body.mesh.positions;
          const p0: number = point[0];
          const p1: number = point[1];
          const p2: number = point[2];
          const vertexCount: number = positions.length / 3;
          let nearest: number = -1;
          let bestDistSq: number = Infinity;
          let overflowed: boolean = false;
          for (let v: number = 0; v < vertexCount; ++v) {
            const off: number = 3 * v;
            const dx: number = positions[off]! - p0;
            const dy: number = positions[off + 1]! - p1;
            const dz: number = positions[off + 2]! - p2;
            const d2: number = dx * dx + dy * dy + dz * dz;
            if (
              d2 === Infinity ||
              (d2 === 0 && (dx !== 0 || dy !== 0 || dz !== 0))
            ) {
              overflowed = true;
              break;
            }
            if (d2 < bestDistSq) {
              bestDistSq = d2;
              nearest = v;
            }
          }
          let distance: number = Math.sqrt(bestDistSq);
          if (overflowed) {
            nearest = -1;
            distance = Infinity;
            for (let v: number = 0; v < vertexCount; ++v) {
              const off: number = 3 * v;
              const d: number = hypotBinary64(
                positions[off]! - p0,
                positions[off + 1]! - p1,
                positions[off + 2]! - p2,
              );
              if (d < distance) {
                nearest = v;
                distance = d;
              }
            }
          }
          if (distance > radius) {
            report(
            construction.name,
            "fill",
            `fill ${k}: no skin vertex lies within its radius of its point (nearest ${distance / CONSTRUCTION_VIEWS_SCALE} m)`,
          );
            continue;
          }
          list.push({ vertices: [nearest], radius });
        }
        return list;
      }
      const regions: IRealizeConstructionRegion[] =
      profiler === undefined
        ? prepareFairRegions()
        : profiler.measure(
            "fair.prepare",
            construction.name,
            "construction",
            prepareFairRegions,
          );
      const faired: ReturnType<typeof fairSolidMesh> =
      profiler === undefined
        ? fairSolidMesh(body.mesh, regions)
        : ((): ReturnType<typeof fairSolidMesh> => {
            profiler.record.counters.fairRegions += regions.length;
            return profiler.measure(
              "fair.solve",
              construction.name,
              "construction",
              (): ReturnType<typeof fairSolidMesh> =>
                fairSolidMesh(body.mesh, regions),
            );
          })();
      if (profiler !== undefined && faired.success)
      profiler.record.counters.fairVerticesMoved += faired.value;
      if (faired.warnings !== undefined)
      for (const warning of faired.warnings)
        report(construction.name, "fill", warning.reason, [warning]);
      if (!faired.success)
      for (const error of faired.errors)
        report(construction.name, "fill", error.reason, [error]);
    }
    const published: IAutoMovieSolidBody.IPublished = captured ?? publish();
    if (profiler !== undefined)
    profiler.record.counters.faces = body.faces.length;

  /**
   * Shared result fields in their original order, before either mesh variant.
   */
    const records: Omit<
    IAutoMovieGeometryRealization.IRealization,
    "mesh" | "diagnostics"
  > = {
    name: construction.name,
    chains: state.chainList,
    surfaces: [
      ...state.chainSurfaces,
      ...state.blendSurfaces,
      ...(state.profiles ?? []).flatMap(
        (
          profile: NonNullable<
            IAutoMovieConstructionState.IState["profiles"]
          >[number],
        ): IAutoMovieSolidSurface[] => [...profile.originals.values()],
      ),
    ],
    profiles: state.profiles ?? [],
    joins: state.joins,
    trims: state.trims,
    body: published,
  };
    const diagnostics: typeof state.diagnostics = state.diagnostics.length === 0
      ? state.diagnostics
      : state.diagnostics.map((diagnostic) =>
          diagnostic.findings === undefined
            ? diagnostic
            : {
                ...diagnostic,
                findings: diagnostic.findings.map(detachConstructionFinding),
              },
        );
    if (!withSkin) return { ...records, mesh: null, diagnostics };
    const emitted: IAutoMovieConstructionRealization.IMesh =
    profiler === undefined
      ? meshConstructionSkin(body)
      : profiler.measure(
          "skin.emit",
          construction.name,
          "construction",
          (): IAutoMovieConstructionRealization.IMesh =>
            meshConstructionSkin(body),
        );
    if (profiler !== undefined) {
      profiler.record.counters.verticesTotal = emitted.positions.length / 3;
      profiler.record.counters.trianglesTotal = emitted.indices.length / 3;
    }
    if (trace !== undefined) {
      trace.read =
      prepareConstructionVertexReader(
        emitted, published, records.surfaces, body.mesh.owners, trace.sources,
      );
      if (observe !== undefined)
      observe(emitted, prepareConstructionTriangleReader(emitted, trace.read));
    }
    return {
      ...records,
      mesh: emitted,
      diagnostics,
    };
  }

  if (profiler === undefined) return execute();
  try {
    return profiler.measure(
      "realize.overhead",
      construction.name,
      "construction",
      execute,
    );
  } finally {
    profilingActive = false;
  }
}
