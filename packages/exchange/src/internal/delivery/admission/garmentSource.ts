import type {
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";

import { exportError } from "./exportError";

/** Bind a recorded outfit without sampling its surfaces until acquisition. */
export function garmentSource(
  request: Pick<IAutoMovieExportModel, "model" | "revision">,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
  errors: IAutoMovieExportError[] = [],
): IAutoMovieExportSource {
  const { model: id, revision } = request;
  const histories: IAutoMovieGarmentHistory[] = [];
  if (!Number.isFinite(t) || !layers.length)
    errors.push(exportError("interval", "evaluation", t, "A snapshot of one or more layers at a finite time.",
      "The outfit or sample time is missing.", "Select layers and a recorded second."));
  const subjects: Set<string> = new Set();
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  for (const { history, finish } of layers) {
    const { subject, material, start, end } = history;
    if (
      !subject.trim() ||
      subjects.has(subject) ||
      material !== finish.id ||
      !(t >= start &&
      t <= end)
    )
      errors.push(exportError("binding", "layers", subject, "Distinct subjects with matching material and time.",
        "Layer identity or accepted interval does not match.", "Bind the accepted generation at this second."));
    subjects.add(subject);
    histories.push(history);
    const prior: IAutoMovieMaterial | undefined = materials.get(material);
    const color: IAutoMovieMaterial["baseColor"] = finish.baseColor;
    if ((color.a !== null &&
      color.a !== 1) || (prior && (prior.roughness !== finish.roughness ||
        prior.metallic !== finish.metallic || prior.baseColor.r !== color.r || prior.baseColor.g !== color.g || prior.baseColor.b !== color.b)))
      errors.push(exportError("identity", "material", material, "One opaque finish per material.",
        "The supplied finish is ambiguous or translucent.", "Use distinct opaque finishes."));
    materials.set(material, {
      id: material,
      name: null,
      baseColor: { ...color },
      metallic: finish.metallic,
      roughness: finish.roughness,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    });
  }
  return { acquire };

  function acquire(
    input: IAutoMovieExportRequest,
    reject?: (error: IAutoMovieExportError) => void,
  ): IAutoMovieExportSource.IGeneration | null {
    if (input.type !== "model" || input.model !== id) {
      const modelRequest: boolean = input.type === "model";
      reject?.(
        exportError(
          "binding",
          modelRequest ? "model" : "type",
          input.type === "model" ? input.model : input.type,
          "The bound garment model.",
          "This source describes a different subject.",
          "Select the recorded outfit as a model.",
        ),
      );
      return null;
    }
    if (input.revision !== revision) return null;
    if (errors.length) {
      for (const error of errors) reject?.(structuredClone(error));
      return null;
    }
    if (input.evaluation.type !== "rest") {
      reject?.(
        exportError(
          "interval",
          "evaluation",
          t,
          "A static model.",
          "A garment snapshot cannot carry a clip.",
          "Choose rest evaluation.",
        ),
      );
      return null;
    }
    const model: IAutoMovieModel = {
      id: input.model,
      name: null,
      origin: "generated",
      asset: null,
      body: null,
      skeleton: null,
      parts: [],
      materials: structuredClone([...materials.values()]),
    };
    const outcomes: IAutoMovieExportOutcome[] = [];
    let captureBytes: number = 0;
    for (const history of histories) {
      const { subject, material, item, cut } = history;
      const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
      if (!frame || frame.time !== t || frame.surface.domain !== subject) {
        reject?.(
          exportError(
            "binding",
            "layers",
            subject,
            "The requested accepted frame.",
            "The recorded frame is missing or belongs to another instance.",
            "Reprepare the required interval.",
          ),
        );
        return null;
      }
      const mesh: IAutoMovieMesh = frame.surface.mesh;
      if (mesh.skin || mesh.partSkin || mesh.targets?.length || mesh.contact) {
        reject?.(
          exportError(
            "binding",
            "layers",
            subject,
            "A resolved world-space draw surface.",
            "The sample still requires deformation.",
            "Evaluate the garment before capturing it.",
          ),
        );
        return null;
      }
      for (
        const key of
        ["positions", "normals", "uvs", "indices", "colors", "reliefWeights"] as const
      )
        captureBytes += 8 * (mesh[key]?.length ?? 0);
      if (captureBytes > input.limits.captureBytes) {
        reject?.(
          exportError(
            "capacity",
            "captureBytes",
            captureBytes,
            "A bounded snapshot.",
            "The layer arrays exceed the capture budget.",
            "Reduce the selection or increase the capture budget.",
          ),
        );
        return null;
      }
      // A history pins its recorded state, but its sampled draw arrays can be
      // reused on the next read. Retain the streams for delivery and loss checks.
      const snapshot: IAutoMovieMesh = {
        positions: mesh.positions.slice(),
        normals: mesh.normals?.slice() ?? null,
        indices: mesh.indices?.slice() ?? null,
        uvs: mesh.uvs?.slice() ?? null,
        skin: null,
        ...(mesh.colors ? { colors: mesh.colors.slice() } : {}),
        ...(mesh.reliefWeights ? { reliefWeights: mesh.reliefWeights.slice() } : {}),
      };
      model.parts.push({
        id: subject,
        name: item,
        attachedBone: null,
        transform: null,
        material,
        geometry: { type: "mesh", mesh: snapshot },
      });
      for (const feature of ["animation", "physics"] as const)
        outcomes.push({
          source: ["garment", subject, "item", item, "cut", cut, "support", frame.support, "time", String(t), feature],
          feature, status: "unsupported", destination: null,
          evidence: [{
            type: "unknown", metric: null, reason: feature === "animation"
              ? "A single snapshot omits the recorded trajectory and support changes."
              : "The surface cannot recover panel edits, seam constraints or material response.",
          }],
        });
    }
    return {
      revision: input.revision,
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes,
      models: [model],
      scenes: [],
      resources: [],
      production: null,
      clips: [],
      outcomes,
      release(): void {},
    };
  }
}
