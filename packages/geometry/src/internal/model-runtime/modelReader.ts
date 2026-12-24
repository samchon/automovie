import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import { poseLines } from "../model-lines/poseLines";
import { modelSweep } from "../model-sweep/modelSweep";
import { supportArea } from "../environment-runtime/supportArea";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import { dot, length, normalize, subtract } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { invertFrame } from "./invertFrame";
import { modelCavity } from "./modelCavity";
import { modelCrossings } from "./modelCrossings";
import { modelDirection } from "./modelDirection";
import { modelGap } from "./modelGap";
import { modelResult } from "./modelResult";
import { modelSpan } from "./modelSpan";
import { modelState } from "./modelState";
import { partSpan } from "./partSpan";
import { poseModel } from "./poseModel";
import { posedMesh } from "./posedMesh";
import { posedParts } from "./posedParts";
import { posedPoint } from "./posedPoint";
import { posedSolids } from "./posedSolids";
import { prepareEntityPose } from "./prepareEntityPose";
import { siteFrame } from "./siteFrame";
import { splitModel } from "./splitModel";

/**
 * Prepare the questions on a posed model.
 *
 * @param issues Hears of a site or a table that cannot be prepared, which is then left
 *   out. Without it the first one throws.
 */
export function modelReader(
  record: IModelRecord, preparation: IAutoMovieModelReader.IPreparation, issues?: ModelIssues,
): IAutoMovieModelReader {
  type Request = IAutoMovieModelReader.IRequest;
  type Sample = IAutoMovieModelReader.ISample;
  type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, T | null>;
  const tables: Set<Request["type"]> = new Set(preparation.tables);
  const sites: Set<string> = new Set(preparation.sites);
  if (
    tables.size !== preparation.tables.length ||
    sites.size !== preparation.sites.length
  )
    miss(["sites"], "Duplicate table or site in model preparation", null);
  for (const id of sites) if (
    !record.model.affordances.some((a) => a.id === id)
  ) {
    miss(
      ["sites", preparation.sites.indexOf(id)],
      `Missing site ${id}. Available sites include ${record.model.affordances.map((a) => a.id).join(", ") || "none"}.`,
      id,
    );
    sites.delete(id);
  }
  const state: ReturnType<typeof modelState> = modelState(record);
  const pose: ReturnType<typeof poseModel> = poseModel(record);
  let entity: ReturnType<typeof prepareEntityPose> | undefined;
  if (tables.has("entityPose")) {
    entity =
      issues ? issues.attempt("model.prepare", ["tables"], () => prepareEntityPose(record)) : prepareEntityPose(record);
    if (!entity) tables.delete("entityPose");
  }
  const meshes: WeakMap<IAutoMovieModelPart["geometry"], IAutoMovieMesh> = new WeakMap();
  function mesh(part: IAutoMovieModelPart): IAutoMovieMesh {
    const known = meshes.get(part.geometry);
    if (known) return known;
    const result = realizeGeometry(part.geometry, "complete").mesh;
    meshes.set(part.geometry, result);
    return result;
  }
  const indexed: Map<number, ReturnType<typeof support>> = new Map();
  function support(part: IAutoMovieModelPart) {
    return {
      inverse: invertFrame(part.transform ?? identity()),
      spans: (Object.hasOwn(record.solids, part.id) ? record.solids[part.id]! : []).map(
        preparePhysicalShapeSpan,
      ),
    };
  }
  const joints: IAutoMovieModelProducts["joints"] = structuredClone(
    record.joints,
  );
  freeze(joints);
  return { read, batch, joints };

  function miss(
    segments: readonly (string | number)[],
    reason: string,
    value: string | null,
  ): void {
    if (!issues) throw new RangeError(reason);
    issues.tell("model.prepare", "reference", segments, reason, value);
  }

  function freeze(value: unknown): void {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return;
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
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
    // A resolved state states every coordinate of every joint in one order.
    const poses: IPathTree<number, ReturnType<typeof pose>> = {
      next: new Map(),
    };
    return requests.map((request: Request): Result<Sample> => {
      const errors = finiteInputs("model.reader", request);
      if (errors.length) return { success: false, value: null, errors };
      if (!tables.has(request.type)) return { success: false, value: null,
        errors: [familyFinding("model.reader", "reference", ["type"], request.type,
          "Unprepared table.", "Include this table in the preparation.")] };
      return modelResult("model.reader", (told): Sample => {
        const value = sample(request, told);
        return value.type === "mesh" ? value : structuredClone(value);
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
      if (request.type === "entityPose")
        return entity!(request.pose, (
        segments,
        reason,
        value,
      ) => tell(["pose", ...segments], reason, value));
      if (request.type === "sweep")
        return modelSweep(record, request, state, pose, told);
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
        const adjusted = poseLines(record.model.spans, parts, affordances);
        return {
          type: "repose",
          model: {
            ...record.model,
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
      const resolved = state(request.state, (segments, reason, value) =>
        tell(["state", ...segments], reason, value),
      );
      if (request.type === "state") return { type: "state", state: resolved };
      const posed = pathNode(poses, Object.values(resolved).flat()).value ??=
        pose(resolved);
      switch (request.type) {
        case "mesh": {
          const part = posed.parts.find(
            (candidate) => candidate.id === request.part,
          );
          if (!part) throw new RangeError(`Missing part ${request.part}`);
          return { type: "mesh", mesh: posedMesh(part, mesh(part)) };
        }
        case "solids":
          return {
            type: "solids",
            solids: posedSolids(
              record,
              posed.parts,
              request.parts,
              false,
              lost("parts"),
            ),
          };
        case "siteExtent": {
          if (!sites.has(request.site))
            throw new RangeError(`Unprepared site ${request.site}`);
          const site = posed.affordances.find(
            (item) => item.id === request.site,
          )!;
          const area = supportArea(site);
          if (!area) throw new RangeError(`Missing area at ${request.site}`);
          const direction = modelDirection(record, posed, sites, {
            type: "direction",
            state: resolved,
            from: request.along,
          }).unit;
          const x: number = dot(direction, rotateVector(area.frame.rotation, { x: 1, y: 0, z: 0 }));
          const z: number = dot(direction, rotateVector(area.frame.rotation, { x: 0, y: 0, z: 1 }));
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
            metres: modelGap(record, posed, request, told),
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
            count: modelCrossings(posedParts(record, posed.parts, request.parts, lost("parts")), mesh, from, to) };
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
            affordances: posed.affordances,
          };
        case "site": {
          if (!sites.has(request.id))
            throw new RangeError(`Unprepared site ${request.id}`);
          const site = posed.affordances.find((a) => a.id === request.id)!;
          const frame = compose(request.placement, siteFrame(site, request));
          // Composing placement with site frame can overflow translation to Infinity.
          if (Math.abs(frame.translation.x) === Infinity || Math.abs(frame.translation.y) === Infinity ||
            Math.abs(frame.translation.z) === Infinity)
            throw new RangeError("Nonfinite placed site");
          return { type: "site", frame };
        }
        case "extent": {
          let along: IAutoMovieVector3 = request.along;
          if (Math.abs(length(along) - 1) > 8 * Number.EPSILON) {
            along = normalize(along);
            if (!length(along))
              throw new RangeError("A support needs a direction");
            tell(
              ["along"],
              "Directional support requires a unit axis, so the direction is taken at length one",
              length(request.along),
            );
          }
          const names = new Set(
            posedParts(record, posed.parts, request.parts, lost("parts")).map(
              (part) => part.id,
            ),
          );
          let min: number = Infinity;
          let max: number = -Infinity;
          for (const [i, part] of posed.parts.entries()) {
            if (!names.delete(part.id)) continue;
            const frame: IAutoMovieTransform = part.transform ?? identity();
            let row = indexed.get(i);
            if (!row) {
              row = support(record.model.parts[i]!);
              indexed.set(i, row);
            }
            if (!row.spans.length) {
              if (request.geometry === "solids") {
                if (request.parts !== null)
                  lost("parts")(`Missing collider on ${part.id}`, part.id);
                continue;
              }
              const [a, b] = partSpan(part.geometry, frame, along);
              min = Math.min(min, a);
              max = Math.max(max, b);
            } else {
              const delta: IAutoMovieTransform = compose(frame, row.inverse);
              for (const project of row.spans) {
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
          const line = record.model.spans.find((s) => s.id === request.line);
          if (!line) throw new RangeError(`Missing line ${request.line}`);
          return { type: "span", span: modelSpan(line, posed) };
        }
        case "broken":
          return splitModel(record, posed, request.hit, request.scenes);
        case "cavity":
          if (!sites.has(request.id))
            throw new RangeError(`Unprepared site ${request.id}`);
          return modelCavity(record, posed, resolved, request, told);
      }
    }
  }
}
