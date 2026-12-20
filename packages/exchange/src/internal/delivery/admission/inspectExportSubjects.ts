import { AutoMovieCoreMotionRootNodeId } from "@automovie/core";
import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePropSpec,
  IAutoMovieSceneDisplay,
  IAutoMovieSceneNode,
} from "@automovie/interface";

import type { IExportCatalog } from "./IExportCatalog";
import type { IExportSelection } from "./IExportSelection";
import { collectExportResources } from "./collectExportResources";
import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/** Keep scoped IDs for delivery and check the separate flat playback namespace. */
export function inspectExportSubjects(
  request: IAutoMovieExportRequest,
  generation: IAutoMovieExportSource.IGeneration,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
): IAutoMovieExportResource[] {
  const props: Map<string, IAutoMoviePropSpec> = indexExportRecords(
    generation.props ?? [],
    (prop: IAutoMoviePropSpec): string => prop.model.id,
    "props",
    errors,
  );
  const models: Map<string, IAutoMovieModel> = indexExportRecords(
    [
      ...generation.models,
      ...Array.from(props.values(), (
        prop: IAutoMoviePropSpec,
      ): IAutoMovieModel => prop.model),
    ],
    (model: IAutoMovieModel): string => model.id,
    "models",
    errors,
    catalog.models,
  );
  const scenes: Map<string, IAutoMovieSceneDisplay> = indexExportRecords(
    generation.scenes,
    (scene: IAutoMovieSceneDisplay): string => scene.id,
    "scenes",
    errors,
    catalog.scenes,
  );
  const selected: Map<IAutoMovieModel, IExportSelection> = new Map();
  const external: Set<string> = new Set();
  if (request.type === "model") select(request.model, null);
  else {
    const ids: Set<string> = request.type === "production"
      ? new Set(
          generation.production?.segments.map(
            (segment: IAutoMovieExportSource.ISegment): string => segment.scene,
          ),
        )
      : new Set([request.scene]);
    for (const id of ids) {
      const scene: IAutoMovieSceneDisplay | undefined = scenes.get(id);
      if (scene === undefined) {
        missing("scenes", id);
        continue;
      }
      const path: string = JSON.stringify(["scene", id]);
      const owners: Map<string, string> = new Map();
      const nodes: Map<string, IAutoMovieSceneNode> = new Map();
      for (const node of scene.nodes) {
        claim(node.id, "placement");
        nodes.set(node.id, node);
        const prefix: string = AutoMovieGeometryProductionModelOperations.placementNodePrefix(node.id);
        for (const joint of props.get(node.model)?.articulation?.nodes ?? [])
          claim(prefix + joint.id, "prop joint of " + node.id);
        const skeleton: IAutoMovieModel["skeleton"] | undefined = models.get(
          node.model,
        )?.skeleton;
        if (skeleton !== undefined && skeleton !== null) {
          claim(prefix + AutoMovieCoreMotionRootNodeId, "root of " + node.id);
          for (const bone of skeleton.bones)
            claim(prefix + bone.bone, "bone of " + node.id);
          for (const helper of skeleton.helpers ?? [])
            claim(prefix + helper.bone, "helper of " + node.id);
        }
      }
      for (const camera of scene.cameras) claim(camera.id, "camera");
      for (const light of scene.lights) claim(light.id, "light");
      if (request.type === "selection") {
        for (const item of request.placements) {
          const node: IAutoMovieSceneNode | undefined = nodes.get(item.id);
          if (node === undefined) missing(path + ".nodes", item.id);
          else visit(node, item.parts);
        }
      } else {
        for (const node of scene.nodes) visit(node, null);
        for (const feature of ["fog", "medium"] as const)
          if (scene[feature] !== undefined && scene[feature] !== null)
            outcomes.push({
              source: ["scene", id, feature],
              feature,
              status: "unsupported",
              destination: null,
              evidence: [{ type: "unknown", metric: null, reason: "No portable volume law." }],
            });
      }

      function claim(key: string, owner: string): void {
        const first: string | undefined = owners.get(key);
        if (first !== undefined || key.length === 0)
          errors.push(exportError("identity", path, key, "A unique playback address",
            first === undefined ? "The address is empty." : `${owner} collides with ${first}.`,
            "Rename the conflicting scene elements or joint prefix."));
        else owners.set(key, owner);
      }

      function visit(
        node: IAutoMovieSceneNode,
        parts: readonly string[] | null,
      ): void {
        if (node.pose !== null && node.motion !== null)
          errors.push(exportError("binding", path + ".nodes", node.id, "Either a pose or motion",
            "Choosing motion would silently discard a held pose.", "Clear one of the bindings."));
        select(node.model, parts);
      }
    }
  }
  return collectExportResources(
    selected,
    props,
    external,
    generation.resources,
    errors,
    catalog,
  );

  function missing(path: string, id: string): void {
    errors.push(
      exportError(
        "binding",
        path,
        id,
        "An existing nonempty selection",
        "The requested record is absent or ambiguous.",
        "Bind the requested ID in this generation.",
      ),
    );
  }

  function select(id: string, parts: readonly string[] | null): void {
    const model: IAutoMovieModel | undefined = models.get(id);
    if (model === undefined) return missing("models", id);
    let entry: IExportSelection | undefined = selected.get(model);
    if (entry === undefined) {
      entry = {
        parts: indexExportRecords(
          model.parts, (part: IAutoMovieModelPart): string => part.id,
          JSON.stringify(["model", id]) + ".parts", errors,
        ),
        selection: parts === null ? null : new Set(),
      };
      selected.set(model, entry);
    }
    if (parts === null) {
      entry.selection = null;
      return;
    }
    for (const part of parts) {
      if (!entry.parts.has(part))
        missing(JSON.stringify(["model", id, "parts"]), part);
      else entry.selection?.add(part);
    }
  }
}
