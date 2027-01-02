import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryModelSweep } from "../../model/IAutoMovieGeometryModelSweep";
import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { supportArea } from "../environment-runtime/supportArea";
import { familyFinding } from "../family/familyFinding";
import { findingSegments } from "../family/findingSegments";
import { poseLines } from "../model-lines/poseLines";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import { realizeGeometryResult } from "../primitive-meshing/realizeGeometryResult";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import { dot, length, normalize, subtract } from "../vectors/vector3";
import type { IIndexedPose } from "./IIndexedPose";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { detachParts } from "./detachParts";
import { freezeData } from "./freezeData";
import { freezeDrawings } from "./freezeDrawings";
import { invertFrame } from "./invertFrame";
import { modelCavity } from "./modelCavity";
import { modelCrossings } from "./modelCrossings";
import { modelDirection } from "./modelDirection";
import { modelGap } from "./modelGap";
import { modelResult } from "./modelResult";
import { modelSpan } from "./modelSpan";
import { modelState } from "./modelState";
import { modelSweepGeometry } from "./modelSweepGeometry";
import { partSpan } from "./partSpan";
import { poseModel } from "./poseModel";
import { posedMesh } from "./posedMesh";
import { posedParts } from "./posedParts";
import { posedPoint } from "./posedPoint";
import { posedSolids } from "./posedSolids";
import { prepareModelCores } from "./prepareModelCores";
import { prepareShapeReads } from "./prepareShapeReads";
import { prepareSweepSpace } from "./prepareSweepSpace";
import { resolveModelProperties } from "./resolveModelProperties";
import { selectModelPartIndices } from "./selectModelPartIndices";
import { siteFrame } from "./siteFrame";
import { splitModel } from "./splitModel";

/**
 * Prepare the questions on a posed model.
 *
 * @param issues Hears of a site or a table that cannot be prepared, which is then left
 *   out. Without it the first one throws.
 * @param frozen The frozen drawings of the record, when its keeper knows them already.
 */
export function modelReader(
  record: IModelRecord, preparation: IAutoMovieModelReader.IPreparation, issues?: ModelIssues,
  frozen?: ReturnType<typeof freezeDrawings>,
  resolveProperties?: () => IModelRecord["model"]["properties"],
  sweep?: IAutoMovieGeometryModelSweep.Read,
): IAutoMovieModelReader {
  type Request = IAutoMovieModelReader.IRequest;
  type Sample = IAutoMovieModelReader.ISample;
  type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, T | null>;
  const drawings: ReturnType<typeof freezeDrawings> = frozen ?? freezeDrawings({
    parts: record.model.parts,
    solids: record.solids,
  });
  let resolvedPropertiesCache: IModelRecord["model"]["properties"] | undefined;
  const readResolvedProperties = (): IModelRecord["model"]["properties"] => {
    if (resolveProperties) return resolveProperties();
    return resolvedPropertiesCache === undefined
      ? (resolvedPropertiesCache = resolveModelProperties(record))
      : resolvedPropertiesCache;
  };
  const tables: Set<Request["type"]> = new Set(preparation.tables);
  const sites: Set<string> = new Set();
  const siteFirstIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < preparation.sites.length; ++i) {
    const id: string = preparation.sites[i]!;
    if (!sites.has(id)) {
      sites.add(id);
      siteFirstIndex.set(id, i);
    }
  }
  if (
    tables.size !== preparation.tables.length ||
    sites.size !== preparation.sites.length
  )
    miss(["sites"], "Duplicate table or site in model preparation", null);
  if (!sweep && tables.delete("sweep"))
    miss(["tables", preparation.tables.indexOf("sweep")], "Model sweep requires a physical solver.", "sweep");
  const requestedSites = sites.size ? firstIndices(record.model.affordances) : undefined;
  let availableSites: string | undefined;
  for (const id of sites) if (!requestedSites!.has(id)) {
    availableSites ??=
      record.model.affordances.map((a) => a.id).join(", ") || "none";
    miss(
      ["sites", siteFirstIndex.get(id)!],
      `Missing site ${id}. Available sites include ${availableSites}.`,
      id,
    );
    sites.delete(id);
  }
  const state: ReturnType<typeof modelState> = modelState(record);
  // State and repose return before ordinary posing. Keep eager preparation
  // when it validates line drawings, channels, forms or parent frames.
  const unposedTables = Number(tables.has("state")) + Number(tables.has("repose"));
  const pose =
    tables.size > unposedTables ||
    record.model.spans.length ||
    record.statedRig?.channels?.length ||
    record.forms?.length ||
    record.joints.some((joint) => joint.parent !== null)
      ? poseModel(record)
      : undefined;
  const scenePlaces = tables.has("pose") && preparation.poseAffordances === "scene"
    ? record.scene.affordances : undefined;
  const affordanceIndex = requestedSites ??
    (scenePlaces?.length ? firstIndices(record.model.affordances) : undefined);
  const selectsParts = tables.has("solids") || tables.has("gap") ||
    tables.has("crossings") || tables.has("extent");
  const partIndex = selectsParts || tables.has("mesh") ? firstIndices(record.model.parts) : undefined;
  const featureIndex = selectsParts ? new Map<string, string[]>() : undefined;
  if (featureIndex) {
    for (const { partId, source } of record.features) {
      if (source.path.length !== 1) continue;
      const root: string = source.path[0]!;
      const list: string[] | undefined = featureIndex.get(root);
      if (list) list.push(partId);
      else featureIndex.set(root, [partId]);
    }
  }
  const spanIndex = tables.has("span") ? firstIndices(record.model.spans) : undefined;
  const jointNames = scenePlaces && record.model.archetype === "part-model"
    ? new Set(record.joints.map(({ id }) => id)) : undefined;
  const cores: ReturnType<typeof prepareModelCores> = prepareModelCores(record);
  let sweepSpace: ReturnType<typeof prepareSweepSpace> | undefined;
  const space = () => sweepSpace === undefined ? (sweepSpace = prepareSweepSpace(record)) : sweepSpace;
  type RestFinding = readonly [
    readonly (string | number)[],
    string,
    string | number | null,
  ];
  let restState:
    | {
        readonly resolved: IAutoMovieModelReader.IState;
        readonly findings: readonly RestFinding[];
      }
    | undefined;
  let restPose: IIndexedPose | undefined;
  const meshes: Map<
    IAutoMovieModelPart["geometry"],
    ReturnType<typeof realizeGeometryResult>
  > = new Map();
  function realizePart(
    part: IAutoMovieModelPart,
  ): ReturnType<typeof realizeGeometryResult> {
    const known = meshes.get(part.geometry);
    if (known) return known;
    const result = realizeGeometryResult(part.geometry);
    // A line's moving drawing belongs to the batch. Only retained geometry
    // can be reused by a later batch.
    if (part.geometry === record.model.parts[partIndex!.get(part.id)!]?.geometry)
      meshes.set(part.geometry, result);
    return result;
  }
  function recordGeometryFindings(
    part: IAutoMovieModelPart,
    realized: ReturnType<typeof realizeGeometryResult>,
    told: ModelIssues,
  ): void {
    for (const warning of realized.warnings ?? [])
      told.warnings.push({
        ...familyFinding(
          "model.reader",
          "range",
          ["part", part.id, ...findingSegments(warning.path)],
          null,
          warning.reason,
          warning.fix,
          warning.expected,
        ),
        severity: "warning",
      });
    if (!realized.success)
      for (const error of realized.errors)
        told.errors.push(
          familyFinding(
            "model.reader",
            "range",
            ["part", part.id, ...findingSegments(error.path)],
            null,
            error.reason,
            error.fix,
            error.expected,
          ),
        );
  }
  function displayMesh(part: IAutoMovieModelPart, told: ModelIssues): IAutoMovieMesh {
    const realized = realizePart(part);
    recordGeometryFindings(part, realized, told);
    if (realized.value === null) throw told;
    return realized.value.mesh;
  }
  function completeMesh(part: IAutoMovieModelPart, told: ModelIssues): IAutoMovieMesh {
    const realized = realizePart(part);
    recordGeometryFindings(part, realized, told);
    if (!realized.success || !realized.value.complete) {
      if (told.errors.length === 0)
        told.tell(
          "model.reader",
          "unsupported",
          ["part", part.id],
          `Part "${part.id}" has incomplete geometry, so crossings cannot be proven.`,
          part.id,
        );
      throw told;
    }
    return realized.value.mesh;
  }
  const inverses: Map<number, IAutoMovieTransform> = new Map();
  /** Undo where a part stands at rest, where its solids are stored. */
  function inverseOf(index: number): IAutoMovieTransform {
    let inverse: IAutoMovieTransform | undefined = inverses.get(index);
    if (!inverse) {
      inverse = invertFrame(record.model.parts[index]!.transform ?? identity());
      inverses.set(index, inverse);
    }
    return inverse;
  }
  const spansOf = prepareShapeReads(preparePhysicalShapeSpan);
  const joints: IAutoMovieModelProducts["joints"] = copyPlainContent(
    record.joints,
  );
  freezeData(joints);
  return { read, batch, joints };

  function readRestState(
    tell: (
      segments: readonly (string | number)[],
      reason: string,
      value: string | number | null,
    ) => void,
  ): IAutoMovieModelReader.IState {
    if (!restState) {
      const findings: RestFinding[] = [];
      const resolved: IAutoMovieModelReader.IState = state(
        {},
        (segments, reason, value) => {
          findings.push([segments, reason, value]);
        },
      );
      restState = { resolved, findings };
    }
    for (const [segments, reason, value] of restState.findings)
      tell(["state", ...segments], reason, value);
    return restState.resolved;
  }

  function posedPart(
    posed: IIndexedPose,
    id: string,
  ): IAutoMovieModelPart | undefined {
    const index: number | undefined = partIndex!.get(id);
    if (index !== undefined) {
      const candidate: IAutoMovieModelPart | undefined = posed.part?.(index) ??
        posed.parts[index];
      if (candidate?.id === id) return candidate;
    }
    return posed.parts.find((candidate) => candidate.id === id);
  }

  function posedAffordance(
    posed: IIndexedPose,
    id: string,
  ): IAutoMovieModelPlace | undefined {
    const index: number | undefined = affordanceIndex!.get(id);
    if (index !== undefined) {
      const candidate: IAutoMovieModelPlace | undefined = posed.site?.(index) ??
        posed.affordances[index];
      if (candidate?.id === id) return candidate;
    }
    return posed.affordances.find((candidate) => candidate.id === id);
  }

  function miss(
    segments: readonly (string | number)[],
    reason: string,
    value: string | null,
  ): void {
    if (!issues) throw new RangeError(reason);
    issues.tell("model.prepare", "reference", segments, reason, value);
  }

  function read<T extends Request>(
    request: T,
  ): Result<IAutoMovieModelReader.ISampleOf<T>>;
  function read(request: Request): Result<Sample> {
    return batch([request])[0];
  }

  function batch<const T extends readonly Request[]>(
    requests: T,
  ): IAutoMovieModelReader.IBatch<T>;
  function batch(requests: readonly Request[]): readonly Result<Sample>[] {
    type BatchState =
      | {
          readonly resolved: IAutoMovieModelReader.IState;
          readonly findings: readonly RestFinding[];
          posed?: IIndexedPose;
        }
      | {
          readonly threw: unknown;
          readonly findings: readonly RestFinding[];
        };
    // A resolved state states every coordinate of every joint in one order.
    const poses: IPathTree<number, IIndexedPose> = {
      next: new Map(),
    };
    // Share nonempty state resolutions across sibling requests in one batch by
    // value snapshot so mutable getters or callbacks never alias by identity.
    const resolvedStates: Map<string, BatchState> | null =
      requests.length > 1 ? new Map() : null;
    return requests.map((request: Request): Result<Sample> => {
      if (!tables.has(request.type)) return { success: false, value: null,
        errors: [familyFinding("model.reader", "reference", ["type"], request.type,
          "Unprepared table.", "Include this table in the preparation.")] };
      return modelResult("model.reader", (told): Sample => {
        const value = sample(request, told);
        if (value.type === "mesh") return value;
        if (value.type === "pose") return detachParts(value, drawings);
        if (value.type === "repose")
          return { ...value, model: detachParts(value.model, drawings) };
        return copyPlainContent(value);
      });
    });

    /** Read one question, telling what of it cannot be read and going on without that. */
    function sample(request: Request, told: ModelIssues): Sample {
      const tell = (
        segments: readonly (string | number)[],
        reason: string,
        value: string | number | null,
      ): void =>
        told.tell("model.reader", "range", segments, reason, value);
      const lost = (field: string) => (reason: string, id: string): void =>
        told.tell("model.reader", "reference", [field], reason, id);
      if (request.type === "sweep")
        return sweep!(modelSweepGeometry(record, cores, request, state, pose!, told, space));
      if (request.type === "repose") {
        const contacts = new Map(Object.entries(request.contacts));
        const affordances = record.model.affordances.map((a) => {
          const frame = contacts.get(a.id);
          contacts.delete(a.id);
          return frame
            ? { ...a, frame: moved(["contacts", a.id], frame) ?? a.frame }
            : a;
        });
        for (const id of contacts.keys())
          tell(["contacts", id], "Unknown contact frame", id);
        const replacements = new Map(Object.entries(request.transforms ?? {}));
        for (const line of record.model.spans)
          if (replacements.delete(line.id))
            tell(["transforms", line.id], `Move the endpoints of line ${line.id}`, line.id);
        const parts = record.model.parts.map((part) => {
          const transform = replacements.get(part.id);
          replacements.delete(part.id);
          return transform
            ? {
                ...part,
                transform: moved(["transforms", part.id], transform) ?? part.transform,
              }
            : part;
        });
        for (const id of replacements.keys())
          tell(["transforms", id], "Unknown replacement part", id);
        const adjusted = poseLines(
          record.model.spans,
          parts,
          affordances,
          record.linePaths,
        );
        if (adjusted.warnings)
          told.warnings.push(...copyPlainContent(adjusted.warnings()));
        return {
          type: "repose",
          model: {
            ...record.model,
            ...(record.deferredProperties && {
              properties: readResolvedProperties(),
            }),
            parts: adjusted.parts,
            affordances: adjusted.affordances,
          },
        };

        function moved(
          segments: readonly string[],
          frame: IAutoMovieTransform,
        ): IAutoMovieTransform | undefined {
          return told.attempt("model.reader", segments, () =>
            admitRigidTransform(frame),
          );
        }
      }
      const coordinates = request.state;
      const entries = Object.entries(coordinates);
      const atRest: boolean = entries.length === 0;
      let resolved: IAutoMovieModelReader.IState;
      let batchState: BatchState | undefined;
      if (atRest) {
        resolved = readRestState(tell);
      } else if (resolvedStates !== null) {
        const snap = snapshotBatchState(entries);
        if (snap !== null) {
          batchState = resolvedStates.get(snap.key);
          if (!batchState) {
            const findings: RestFinding[] = [];
            try {
              const nextResolved: IAutoMovieModelReader.IState = state(
                snap.input,
                (segments, reason, value) => {
                  findings.push([segments, reason, value]);
                },
              );
              batchState = { resolved: nextResolved, findings };
            } catch (threw) {
              batchState = { threw, findings };
            }
            resolvedStates.set(snap.key, batchState);
          }
          for (const [segments, reason, value] of batchState.findings)
            tell(["state", ...segments], reason, value);
          if ("threw" in batchState) throw batchState.threw;
          resolved = batchState.resolved;
        } else {
          resolved = state(coordinates, (segments, reason, value) =>
            tell(["state", ...segments], reason, value),
          );
        }
      } else {
        resolved = state(coordinates, (segments, reason, value) =>
          tell(["state", ...segments], reason, value),
        );
      }
      if (request.type === "state") return { type: "state", state: resolved };
      let posed: IIndexedPose;
      if (atRest) {
        restPose ??= pose!(resolved);
        posed = restPose;
      } else if (batchState && "resolved" in batchState && batchState.posed) {
        posed = batchState.posed;
      } else {
        const node = pathNode(poses, Object.values(resolved).flat());
        node.value ??= pose!(resolved);
        posed = node.value;
        if (batchState && "resolved" in batchState) batchState.posed = posed;
      }







      // Scope diagnostics to the result, independently of what else may
      // already have been resolved in this batch at the same coordinates.
      if (posed.warnings) {
        const warnings = request.type === "pose"
          ? posed.warnings()
          : request.type === "mesh"
            ? posed.warnings(request.part)
            : request.type === "span"
              ? posed.warnings(request.line)
              : request.type === "site"
                ? posed.warnings(request.id, true)
                : undefined;
        if (warnings?.length) told.warnings.push(...copyPlainContent(warnings));
      }
      switch (request.type) {
        case "mesh": {
          const part: IAutoMovieModelPart | undefined = posedPart(
            posed,
            request.part,
          );
          if (!part) throw new RangeError(`Missing part ${request.part}`);
          return { type: "mesh", mesh: posedMesh(part, displayMesh(part, told)) };
        }
        case "solids":
          return {
            type: "solids",
            solids: posedSolids(
              record,
              posed,
              request.parts,
              false,
              lost("parts"),
              partIndex,
              featureIndex,
              told,
            ),
          };
        case "siteExtent": {
          if (!sites.has(request.site))
            throw new RangeError(`Unprepared site ${request.site}`);
          const site: IAutoMovieModelPlace = posedAffordance(
            posed,
            request.site,
          )!;
          const area = supportArea(site);
          if (!area) throw new RangeError(`Missing area at ${request.site}`);
          const direction = modelDirection(record, posed, sites, {
            type: "direction",
            state: resolved,
            from: request.along,
          }).unit;
          const x: number = dot(
            direction,
            rotateVector(area.frame.rotation, { x: 1, y: 0, z: 0 }),
          );
          const z: number = dot(
            direction,
            rotateVector(area.frame.rotation, { x: 0, y: 0, z: 1 }),
          );
          const offset: number = dot(direction, area.frame.position);
          let min: number = Infinity;
          let max: number = -Infinity;
          for (const point of area.outline) {
            const d: number = offset + x * point.x + z * point.z;
            min = Math.min(min, d);
            max = Math.max(max, d);
          }
          // Projected support coordinates can overflow to Infinity.
          if (Math.abs(min) === Infinity || Math.abs(max) === Infinity)
            throw new RangeError("Nonfinite support projection");
          return { type: "siteExtent", min, max };
        }
        case "direction":
          return modelDirection(record, posed, sites, request, lost("from"));
        case "gap":
          return {
            type: "gap",
            metres: modelGap(record, cores, posed, request, told, partIndex, featureIndex),
          };
        case "distance":
        case "crossings": {
          const from = posedPoint(
            record,
            posed,
            sites,
            request.from,
            lost("from"),
          );
          const to = posedPoint(record, posed, sites, request.to, lost("to"));
          if (request.type === "crossings") return { type: "crossings",
            count: modelCrossings(posedParts(record, posed, request.parts, lost("parts"), partIndex, featureIndex), (part) => completeMesh(part, told), from, to) };
          const delta = subtract(to, from);
          const metres: number = request.along ? dot(delta, modelDirection(record, posed, sites,
            { type: "direction", state: resolved, from: request.along }, lost("along")).unit) : length(delta);
          // Difference or projection of distant points can overflow to Infinity.
          if (Math.abs(metres) === Infinity)
            throw new RangeError("Distance is not representable");
          return { type: "distance", metres };
        }
        case "pose":
          return {
            type: "pose",
            state: resolved,
            parts: posed.parts,
            affordances: scenePlaces?.map((place) => {
              const index = affordanceIndex!.get(place.id);
              const renamed = record.sceneJointIds;
              const frame = index === undefined
                ? posed.joint(renamed && Object.hasOwn(renamed, place.id) ? renamed[place.id]! : place.id)
                : (jointNames?.has(place.id) && posed.physicalSite
                    ? posed.physicalSite(index)
                    : posed.site?.(index) ?? posed.affordances[index]!).frame;
              return frame && frame !== place.frame ? { ...place, frame } : place;
            }) ?? posed.affordances,
          };
        case "site": {
          if (!sites.has(request.id))
            throw new RangeError(`Unprepared site ${request.id}`);
          const site: IAutoMovieModelPlace = posedAffordance(
            posed,
            request.id,
          )!;
          const frame = compose(request.placement, siteFrame(site, request));
          // Composing placement with site frame can overflow translation to Infinity.
          if (Math.abs(frame.translation.x) === Infinity || Math.abs(frame.translation.y) === Infinity ||
            Math.abs(frame.translation.z) === Infinity)
            throw new RangeError("Nonfinite placed site");
          return { type: "site", frame };
        }
        case "extent": {
          const along: IAutoMovieVector3 = normalize(request.along);
          if (!length(along))
            throw new RangeError("A support needs a direction");
          if (!(Math.abs(length(request.along) - 1) <= UNIT_TOLERANCE))
            tell(
              ["along"],
              "Directional support requires a unit axis, so the direction is taken at length one",
              length(request.along),
            );
          const indices: readonly number[] = selectModelPartIndices(
            record,
            request.parts,
            lost("parts"),
            partIndex,
            featureIndex,
          );
          let min: number = Infinity;
          let max: number = -Infinity;
          for (const i of indices) {
            const part: IAutoMovieModelPart = posed.part ? posed.part(i) : posed.parts[i]!;
            const frame: IAutoMovieTransform = part.transform ?? identity();
            const spans = spansOf(i, posed.solids(i, told));
            if (!spans.length) {
              if (request.geometry === "solids") {
                if (request.parts !== null)
                  lost("parts")(`Missing collider on ${part.id}`, part.id);
                continue;
              }
              const [a, b] = partSpan(part.geometry, frame, along);
              min = Math.min(min, a);
              max = Math.max(max, b);
            } else {
              const delta: IAutoMovieTransform = compose(frame, inverseOf(i));
              for (const project of spans) {
                const [a, b] = project(
                  { position: delta.translation, rotation: delta.rotation },
                  along,
                );
                min = Math.min(min, a);
                max = Math.max(max, b);
              }
            }
          }
          // Sentinel Infinity remains if no parts were projected, or projections overflowed.
          if (Math.abs(min) === Infinity || Math.abs(max) === Infinity)
            throw new RangeError("Missing or empty part selection");
          return { type: "extent", min, max };
        }
        case "span": {
          const lineIndex: number | undefined = spanIndex!.get(request.line);
          const line =
            lineIndex !== undefined ? record.model.spans[lineIndex] : undefined;
          if (!line) throw new RangeError(`Missing line ${request.line}`);
          return { type: "span", span: modelSpan(line, posed) };
        }
        case "broken":
          return splitModel(record, posed, request.hit, request.scenes);
        case "cavity":
          if (!sites.has(request.id))
            throw new RangeError(`Unprepared site ${request.id}`);
          return modelCavity(
            record,
            cores,
            posed,
            resolved,
            request,
            told,
            posedAffordance(posed, request.id),
          );
      }
    }
  }
}

/** Match the first row that a sequential lookup would return. */
function firstIndices(rows: readonly { readonly id: string }[]): ReadonlyMap<string, number> {
  const indices = new Map<string, number>();
  for (let i = 0; i < rows.length; ++i) {
    const id = rows[i]!.id;
    if (!indices.has(id)) indices.set(id, i);
  }
  return indices;
}

/**
 * Snapshot ordered state entries into a plain copy and an exact binary64 value key.
 * Returns null if any coordinate array holds a non-numeric entry so callers fall back
 * directly without caching.
 */
function snapshotBatchState(
  entries: readonly (readonly [string, readonly number[]])[],
): { readonly key: string; readonly input: IAutoMovieModelReader.IState } | null {
  const keyParts: string[] = new Array<string>(entries.length);
  const copy: Record<string, readonly number[]> = Object.create(null);
  for (let i: number = 0; i < entries.length; ++i) {
    const entry = entries[i]!;
    const name: string = entry[0];
    const supplied: readonly number[] = entry[1];
    if (!Array.isArray(supplied)) {
      if (typeof supplied === "object" && supplied !== null) return null;
      keyParts[i] = `${JSON.stringify(name)}:!`;
      copy[name] = supplied;
      continue;
    }
    const values: number[] = new Array<number>(supplied.length);
    const encoded: string[] = new Array<string>(supplied.length);
    for (let j: number = 0; j < supplied.length; ++j) {
      const value: unknown = supplied[j];
      if (typeof value !== "number") return null;
      values[j] = value;
      encoded[j] = Object.is(value, -0) ? "-0" : String(value);
    }
    copy[name] = values;
    keyParts[i] = `${JSON.stringify(name)}:${values.length}:${encoded.join(",")}`;
  }
  return { key: keyParts.join(";"), input: copy };
}
