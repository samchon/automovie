import { AutoMovieGeometryMath, AutoMovieGeometryMatrix4, AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieExportUnknown,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneDisplay,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IExportAppearance } from "../admission/IExportAppearance";
import type { IExportCatalog } from "../admission/IExportCatalog";
import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfMaterial } from "./IGltfMaterial";
import type { IGltfMaterialExtensions } from "./IGltfMaterialExtensions";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfRig } from "./IGltfRig";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";
import { bindGltfSkin } from "./bindGltfSkin";
import { isClosedGltfVolume } from "./isClosedGltfVolume";
import { levelGltfTransform } from "./levelGltfTransform";
import { measureLength3 } from "./measureLength3";
import { placeGltfGeometry } from "./placeGltfGeometry";
import { planGltfAttribute } from "./planGltfAttribute";
import { prepareGltfAnimation } from "./prepareGltfAnimation";
import { prepareGltfMaterial } from "./prepareGltfMaterial";
import { prepareGltfRig } from "./prepareGltfRig";
import { prepareGltfScene } from "./prepareGltfScene";

/** Prepare rest meshes in local space and instance them under placement nodes. */
export function prepareGltfAsset(
  request: Exclude<IAutoMovieExportRequest, { type: "production" }>,
  source: IAutoMovieExportSource.IGeneration,
  pending: Map<string, (bytes: Uint8Array<ArrayBuffer>) => void>,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
  evaluation: IGltfEvaluation,
): IGltfAsset {
  const initial: number = errors.length;
  const { compose, multiply } = AutoMovieGeometryMatrix4;
  const { modelPartMatrices } = AutoMovieGeometryProductionModelOperations;
  const asset: IGltfAsset = {
    buffer: {
      length: 0,
      limit: request.limits.outputBytes,
      views: [],
      streams: [],
      accessors: [],
    },
    roots: [],
    nodes: [],
    meshes: [],
    materials: [],
    images: [],
    cameras: [],
    lights: [],
    skins: [],
    animations: [],
    textures: [],
    samplers: [],
    required: new Set(),
  };
  const geometry: Map<IAutoMovieGeometry, IGltfGeometry> = new Map();
  const studies: IGltfReduction[] = [];
  const requireSpatial: boolean = request.budgets.some((
    budget: IAutoMovieExportOptions.IBudget,
  ): boolean =>
    budget.feature === "influences" && budget.metric === "position-m");
  const bindMaterial: ReturnType<typeof prepareGltfMaterial> = prepareGltfMaterial(
    asset,
    pending,
    catalog.resources,
    errors,
    request.target.extensions,
    catalog.appearances,
    evaluation.images,
  );
  const levelled: Map<IAutoMovieModel, IAutoMovieModelPart[]> = new Map();
  const notes: Map<IAutoMovieTransform, IAutoMovieExportUnknown[]> =
    new Map();
  const matrices: Map<IAutoMovieModel, ReturnType<typeof modelPartMatrices>> = new Map();
  const linear: number[] = new Array<number>(9);
  const models: Map<string, IAutoMovieModel> = catalog.models;
  if (request.type === "model")
    place(models.get(request.model)!, null, null, ["model", request.model]);
  else {
    const scene: IAutoMovieSceneDisplay = catalog.scenes.get(request.scene)!;
    if (request.type === "selection") {
      const nodes: Map<string, IAutoMovieSceneNode> = new Map();
      for (const node of scene.nodes) nodes.set(node.id, node);
      for (const item of request.placements) {
        const node: IAutoMovieSceneNode = nodes.get(item.id)!;
        place(models.get(node.model)!, node.transform, item.parts, [
          "scene",
          scene.id,
          "placement",
          node.id,
        ]);
      }
    } else {
      prepareGltfScene(asset, request, scene, outcomes, errors, catalog.compiler().film);
      for (const node of scene.nodes)
        place(models.get(node.model)!, node.transform, null, ["scene", scene.id, "placement", node.id]);
    }
  }
  if (asset.roots.length === 0 && errors.length === initial)
    refuse("scene", "The selection has no deliverable nodes.");
  if (request.evaluation.type !== "rest") {
    const first: number = evaluation.targets.length;
    prepareGltfAnimation(asset, request, catalog.clips, outcomes, errors, evaluation);
    if (studies.length && errors.length === initial) {
      const document: string | undefined = evaluation.targets[first]?.bindings[0]?.entryId;
      if (document === undefined) {
        refuse("influences", "A posed skin requires a bound destination clip.");
        return asset;
      }
      for (const { node, joints, inverse, source, geometry, evidence } of studies) {
        const { indices, weights } = geometry.influences!;
        evaluation.influences.push({
          study: {
            document, node, joints, inverse, source, indices, weights,
            positions: geometry.positions, targets: geometry.source.targets,
          },
          evidence,
        });
      }
    }
  }
  return asset;

  function refuse(path: string, reason: string): void {
    errors.push(
      exportError(
        "binding",
        path,
        null,
        "A supported rest model",
        reason,
        "Choose a delivery that represents the selected features.",
      ),
    );
  }

  function place(
    model: IAutoMovieModel,
    staged: IAutoMovieTransform | null,
    parts: readonly string[] | null,
    path: string[],
  ): void {
    const transform: IAutoMovieTransform | null = level(staged);
    const appearance: IExportAppearance = catalog.appearances.get(model)!;
    if (appearance.externalAsset !== undefined) {
      errors.push(
        exportError(
          "binding",
          JSON.stringify(path),
          appearance.externalAsset,
          "A resolved visible surface",
          "An imported appearance cannot be replaced by its proxy.",
          "Supply the authorized visible geometry at the selected detail level or omit this placement.",
        ),
      );
      return;
    }
    if ((!model.skeleton && model.parts.length === 0) || parts?.length === 0)
      return refuse(JSON.stringify(path), "The selection contains no geometry.");
    const placement: number[] | undefined = transform === null
      ? undefined
      : compose(transform.translation, transform.rotation, transform.scale);
    if (!valid(transform, placement))
      return refuse(JSON.stringify(path), "Invalid placement transform.");
    const children: number[] = [];
    const root: number = asset.nodes.length;
    asset.roots.push(root);
    asset.nodes.push({
      name: `p${asset.nodes.length}`,
      children,
      matrix: placement,
    });
    preserve(path, "hierarchy", `/nodes/${root}`, noted(transform));
    const file: string = `scene.${request.target.format}`;
    const before: number = errors.length;
    const rig: IGltfRig = prepareGltfRig(
      asset,
      model,
      root,
      path,
      file,
      outcomes,
      errors,
    );
    if (errors.length !== before) return;
    const selected: Set<string> | null = parts && new Set(parts);
    let visible: IAutoMovieModelPart[] | undefined = levelled.get(model);
    if (visible === undefined) {
      visible = (appearance.selectedParts ?? model.parts).map(
        (part: IAutoMovieModelPart): IAutoMovieModelPart => {
          const own: IAutoMovieTransform | null = level(part.transform);
          return own === part.transform ? part : { ...part, transform: own };
        },
      );
      levelled.set(model, visible);
    }
    const partJoints: Set<string> = new Set();
    for (const part of visible) {
      if (selected && !selected.has(part.id)) continue;
      if (part.geometry.type === "mesh" && part.geometry.mesh.partSkin)
        for (const joint of part.geometry.mesh.partSkin.joints)
          partJoints.add(joint);
    }
    // A hidden joint still contributes its transform, never its material or mesh.
    for (const part of partJoints.size ? model.parts : []) {
      if (!partJoints.has(part.id)) continue;
      const parent: number | undefined = part.attachedBone === null
        ? root
        : rig.bones.get(part.attachedBone)?.index;
      if (parent === undefined)
        return refuse(JSON.stringify(path), "Missing rigid joint parent.");
      const index: number = asset.nodes.length;
      const t: IAutoMovieTransform | null = level(part.transform);
      const matrix: number[] | undefined = t
        ? compose(t.translation, t.rotation, t.scale)
        : undefined;
      if (!valid(t, matrix))
        return refuse(JSON.stringify(path), "Invalid joint transform.");
      (asset.nodes[parent]!.children ??= []).push(index);
      asset.nodes.push({ name: `p${index}`, matrix });
      rig.parts.set(part.id, index);
      preserve([...path, "part", part.id], "hierarchy", `/nodes/${index}`, noted(t));
    }
    if (!matrices.has(model))
      matrices.set(model, modelPartMatrices({ ...model, parts: visible }));
    for (const part of visible) {
      if (selected && !selected.has(part.id)) continue;
      const location: string[] = [...path, "part", part.id];
      const address: string = JSON.stringify(location);
      const matrix: number[] | undefined = matrices.get(model)!.get(part) ??
        undefined;
      if (!valid(part.transform, matrix))
        return refuse(address, "Invalid part transform.");
      const world: number[] | undefined = placement && matrix
        ? multiply(placement, matrix)
        : (placement ?? matrix);
      if (placement && matrix && !valid(null, world))
        return refuse(address, "The world transform overflows, collapses or reverses orientation at recipient precision.");
      let streams: IGltfGeometry | undefined = geometry.get(part.geometry);
      if (streams === undefined) {
        const prepared: IGltfGeometry | IAutoMovieExportError =
          placeGltfGeometry(
            asset.buffer,
            part.geometry,
            request.target.influences,
            address,
            evaluation.geometry,
          );
        if ("domain" in prepared) {
          errors.push(prepared);
          return;
        }
        streams = prepared;
        geometry.set(part.geometry, streams);
      }
      const material: number = bindMaterial(
        model,
        part.material,
        streams.attributes.TEXCOORD_0 !== undefined,
      );
      if (material < 0) continue;
      const surface: IGltfMaterial = asset.materials[material]!;
      const frame: boolean = surface.normalTexture !== undefined
        || surface.extensions?.KHR_materials_anisotropy !== undefined;
      if (
        frame &&
        (!uniform(transform) ||
        !uniform(part.transform) ||
        surface.normalTexture?.extensions)
      )
        return refuse(address, "A transformed tangent frame needs a separate surface conversion.");
      let mesh: number | undefined = streams.meshes.get(material);
      if (mesh === undefined) {
        if (frame && streams.tangent === undefined) {
          if (
            streams.positions.length / 3 >
            (asset.buffer.limit -
            asset.buffer.length) / 16
          ) {
            errors.push(
              exportError(
                "capacity",
                address,
                streams.positions.length / 3,
                "Space for the tangent frame",
                "Tangent vectors exceed the remaining output limit.",
                "Increase the limit or narrow the selection.",
              ),
            );
            return;
          }
          if (!streams.uvs)
            return refuse(address, "A tangent frame requires texture coordinates.");
          const frameResult: ReturnType<IAutoMovieCompilerModel["tangents"]> =
            catalog.compiler().model.tangents({
              positions: streams.positions,
              normals: streams.normals,
              uvs: streams.uvs,
              indices: streams.source.indices,
            });
          if (!frameResult.success)
            return refuse(address, frameResult.errors.map((finding) => finding.reason).join(" "));
          const tangents: Float32Array = frameResult.value;
          const tangent: number | IAutoMovieExportError = planGltfAttribute(
            asset.buffer,
            "TANGENT",
            tangents,
            tangents.length / 4,
            address,
          );
          if (typeof tangent !== "number") {
            errors.push(tangent);
            return;
          }
          streams.tangent = tangent;
        }
        const attributes: Record<string, number> = frame
          ? { ...streams.attributes, TANGENT: streams.tangent! }
          : streams.attributes;
        mesh = asset.meshes.length;
        streams.meshes.set(material, mesh);
        asset.meshes.push([
          {
            attributes,
            indices: streams.indices,
            material,
            targets: streams.morphs?.attributes,
          },
        ]);
      }
      preserve(location, "material", `/materials/${material}`);
      if (streams.source.contact)
        outcomes.push({
          source: location, feature: "contact", destination: null, status: "unsupported",
          evidence: [{ type: "unknown", metric: "position-m",
            reason: "A glTF skin does not project the posed surface onto its implicit contact fields." }],
        });
      if (streams.source.reliefWeights)
        outcomes.push({
          source: [...location, "reliefWeights"], feature: "material", destination: null, status: "unsupported",
          evidence: [{ type: "unknown", metric: null,
            reason: "A glTF normal map has no per-vertex slope multiplier." }],
        });
      const volume: IGltfMaterialExtensions["KHR_materials_volume"] = surface.extensions?.KHR_materials_volume;
      if (
        volume &&
        !(streams.closed ??=
        isClosedGltfVolume(streams.source, streams.positions))
      )
        return refuse(address, "A volume requires a closed, consistently wound manifold after narrowing.");
      const thickness: IGltfTextureInfo | undefined = volume?.thicknessTexture;
      if (thickness)
        preserve([...location, "thicknessTexture"], "texture", `/textures/${thickness.index}`);
      const shine: IGltfTextureInfo | undefined = surface.extensions?.KHR_materials_specular?.specularTexture;
      if (shine)
        preserve([...location, "specularIntensityTexture"], "texture", `/textures/${shine.index}`);
      const direction: IGltfTextureInfo | undefined = surface.extensions?.KHR_materials_anisotropy?.anisotropyTexture;
      if (direction)
        preserve([...location, "anisotropy", "texture"], "texture", `/textures/${direction.index}`);
      for (
        const slot of
        [
          "baseColorTexture",
          "metallicRoughnessTexture",
          "normalTexture",
          "occlusionTexture",
          "emissiveTexture",
        ] as const
      ) {
        const texture: IGltfTextureInfo | undefined = slot === "baseColorTexture" || slot === "metallicRoughnessTexture"
          ? surface.pbrMetallicRoughness[slot]
          : surface[slot];
        if (texture !== undefined)
          preserve([...location, slot], "texture", `/textures/${texture.index}`);
      }
      let index: number;
      if (streams.morphs) {
        const targets: NonNullable<IAutoMovieMesh["targets"]> = streams.source.targets!;
        if (source.morphWeights) evaluation.defaults.push((): void => {
          const defaults: ArrayLike<number> | null = source.morphWeights!(model.id, part.id, path[3] ?? null);
          const stopped: IAutoMovieExportError | null = evaluation.interruption();
          if (stopped) return;
          if (!defaults) return;
          if (defaults.length !== targets.length)
            return refuse(address, "Incomplete morph defaults.");
          const weights: number[] = Array.from(defaults);
          // Detect binary32 conversion overflow of morph weights.
          if (
            weights.some((value: number): boolean => Math.abs(Math.fround(value)) === Infinity)
          )
            return refuse(address, "A morph weight is outside the recipient's numeric domain.");
          asset.nodes[index]!.weights = weights;
        });
        for (const [slot, target] of targets.entries()) {
          const sourcePath: string[] = [...location, "target", target.name];
          const evidence: IAutoMovieExportObservation[] = streams.morphs.evidence[slot]!;
          outcomes.push({
            source: sourcePath,
            feature: "morph",
            status: evidence.some(
              (entry: IAutoMovieExportObservation): boolean => entry.maximum > 0,
            )
              ? "approximated"
              : "preserved",
            destination: {
              file,
              pointer: `/meshes/${mesh}/primitives/0/targets/${slot}`,
            },
            evidence,
          });
          if (target.driver)
            outcomes.push({
              source: sourcePath, feature: "driver", status: "unsupported", destination: null,
              evidence: [{ type: "unknown", metric: "weight", reason: "No live corrective driver in glTF." }],
            });
        }
      }
      const skin: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin | undefined = streams.source.skin ??
        streams.source.partSkin;
      if (skin) {
        if (part.attachedBone !== null || partJoints.has(part.id))
          return refuse(address, "A skinned part cannot also act as a rigid joint or attachment.");
        const binding: number | IAutoMovieExportError = bindGltfSkin(
          asset,
          rig,
          root,
          skin,
          matrix,
          location,
          file,
          streams,
          outcomes,
          studies,
          requireSpatial,
          request.evaluation.type !== "rest",
        );
        if (typeof binding !== "number") {
          errors.push(binding);
          return;
        }
        index = asset.nodes.length;
        asset.roots.push(index);
        asset.nodes.push({ name: `p${index}`, mesh, skin: binding });
      } else {
        const joint: number | undefined = rig.parts.get(part.id);
        const parent: number | undefined = joint ??
          (part.attachedBone === null ? root : rig.bones.get(part.attachedBone)?.index);
        if (parent === undefined)
          return refuse(address, "Missing attachment bone.");
        const t: IAutoMovieTransform | null = part.transform;
        const local: number[] | undefined = joint !== undefined || !t
          ? undefined
          : part.attachedBone === null
            ? matrix
            : compose(t.translation, t.rotation, t.scale);
        index = asset.nodes.length;
        (asset.nodes[parent]!.children ??= []).push(index);
        asset.nodes.push({ name: `p${index}`, mesh, matrix: local });
      }
      let maximum: number = 0;
      let witness: number = 0;
      // Translation cancels exactly in a difference. Apply the composed
      // linear map so that each placed copy gets its own world-space error.
      if (!streams.exactPositions) {
        const points: ArrayLike<number> = streams.source.positions;
        const narrowed: Float32Array = streams.positions;
        if (world !== undefined) {
          const w0: number = world[0]!;
          const w1: number = world[1]!;
          const w2: number = world[2]!;
          const w4: number = world[4]!;
          const w5: number = world[5]!;
          const w6: number = world[6]!;
          const w8: number = world[8]!;
          const w9: number = world[9]!;
          const w10: number = world[10]!;
          for (let i: number = 0; i < points.length; i += 3) {
            const x: number = points[i]! - narrowed[i]!;
            const y: number = points[i + 1]! - narrowed[i + 1]!;
            const z: number = points[i + 2]! - narrowed[i + 2]!;
            if (x === 0 && y === 0 && z === 0) continue;
            const wx: number = w0 * x + w4 * y + w8 * z;
            const wy: number = w1 * x + w5 * y + w9 * z;
            const wz: number = w2 * x + w6 * y + w10 * z;
            const distance: number = measureLength3(wx, wy, wz);
            // Detect overflow of the world-space vertex error norm.
            if (distance === Infinity)
              return refuse(address, "Unrepresentable world-space error.");
            if (distance > maximum) {
              maximum = distance;
              witness = i / 3;
            }
          }
        } else {
          for (let i: number = 0; i < points.length; i += 3) {
            const x: number = points[i]! - narrowed[i]!;
            const y: number = points[i + 1]! - narrowed[i + 1]!;
            const z: number = points[i + 2]! - narrowed[i + 2]!;
            if (x === 0 && y === 0 && z === 0) continue;
            const distance: number = measureLength3(x, y, z);
            // Detect overflow of the world-space vertex error norm.
            if (distance === Infinity)
              return refuse(address, "Unrepresentable world-space error.");
            if (distance > maximum) {
              maximum = distance;
              witness = i / 3;
            }
          }
        }
      }
      // The position error at a corresponding barycentric point is a convex
      // combination of the three world-space vertex errors. Its norm cannot
      // exceed the greatest vertex norm, and that vertex attains the bound.
      const changed: boolean = maximum > 0 ||
        streams.evidence.some((
        entry: IAutoMovieExportObservation,
      ): boolean => entry.maximum > 0);
      outcomes.push({
        source: location,
        feature: "geometry",
        status: changed ? "approximated" : "preserved",
        destination: {
          file: `scene.${request.target.format}`,
          pointer: `/nodes/${index}`,
        },
        evidence: [
          {
            type: "measured",
            metric: "position-m",
            maximum,
            witness: ["vertex", String(witness)],
            bound: maximum,
          },
          ...streams.evidence,
          ...noted(part.transform),
        ],
      });
    }
  }

  function preserve(
    sourcePath: string[],
    feature: "hierarchy" | "material" | "texture",
    pointer: string,
    extra: readonly IAutoMovieExportUnknown[] = [],
  ): void {
    outcomes.push({
      source: sourcePath,
      feature,
      status: "preserved",
      destination: { file: `scene.${request.target.format}`, pointer },
      evidence: [
        {
          type: "unknown",
          metric: null,
          reason: "No recipient measurement at this stage.",
        },
        ...extra,
      ],
    });
  }

  /** Keeps a rotation without a direction, which `valid` then refuses. */
  function level(
    transform: IAutoMovieTransform | null,
  ): IAutoMovieTransform | null {
    const result: ReturnType<typeof levelGltfTransform> =
      transform && levelGltfTransform(transform);
    if (!result) return transform;
    if (result.notes.length) notes.set(result.transform, result.notes);
    return result.transform;
  }

  function noted(
    transform: IAutoMovieTransform | null,
  ): readonly IAutoMovieExportUnknown[] {
    return transform === null ? [] : (notes.get(transform) ?? []);
  }

  function uniform(transform: IAutoMovieTransform | null): boolean {
    return transform === null ||
      (transform.scale.x === transform.scale.y &&
      transform.scale.y === transform.scale.z);
  }

  function valid(
    transform: IAutoMovieTransform | null,
    matrix: number[] | undefined,
  ): boolean {
    if (transform !== null) {
      const { x, y, z } = transform.scale;
      if (Math.fround(x) <= 0 || Math.fround(y) <= 0 || Math.fround(z) <= 0)
        return false;
      if (levelGltfTransform(transform) === null) return false;
    }
    if (!matrix) return true;
    // Positive source scales preserve orientation. A narrowed basis must
    // retain that sign for winding and have an inverse for shading normals.
    for (let row: number = 0; row < 3; ++row) {
      // Detect binary32 conversion overflow in the transform matrix.
      if (Math.abs(Math.fround(matrix[12 + row]!)) === Infinity) return false;
      for (let column: number = 0; column < 3; ++column) {
        const value: number = Math.fround(matrix[4 * column + row]!);
        if (Math.abs(value) === Infinity) return false;
        linear[3 * row + column] = value;
      }
    }
    return AutoMovieGeometryMath.determinantMatrix3(linear) > 0;
  }
}
