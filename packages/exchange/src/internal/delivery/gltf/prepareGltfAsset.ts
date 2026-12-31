import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryProductionModelOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneDisplay,
  IAutoMovieSceneNode,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IExportAppearance } from "../admission/IExportAppearance";
import type { IExportCatalog } from "../admission/IExportCatalog";
import { exportError } from "../admission/exportError";
import { mergeExportEvidence } from "../admission/mergeExportEvidence";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfCoordinates } from "./IGltfCoordinates";
import type { IGltfDrawn } from "./IGltfDrawn";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfLevers } from "./IGltfLevers";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfRig } from "./IGltfRig";
import type { IGltfSurface } from "./IGltfSurface";
import type { IGltfTangents } from "./IGltfTangents";
import type { IGltfUvBinding } from "./IGltfUvBinding";
import type { IGltfUvMap } from "./IGltfUvMap";
import type { IGltfUvSet } from "./IGltfUvSet";
import { bindGltfSkin } from "./bindGltfSkin";
import { createGltfNames } from "./createGltfNames";
import { isClosedGltfVolume } from "./isClosedGltfVolume";
import { levelGltfTransform } from "./levelGltfTransform";
import { mapGltfUvs } from "./mapGltfUvs";
import { measureGltfFrameStretch } from "./measureGltfFrameStretch";
import { measureGltfLevers } from "./measureGltfLevers";
import { measureLength3 } from "./measureLength3";
import { placeGltfGeometry } from "./placeGltfGeometry";
import { planGltfAttribute } from "./planGltfAttribute";
import { prepareGltfAnimation } from "./prepareGltfAnimation";
import { prepareGltfMaterial } from "./prepareGltfMaterial";
import { prepareGltfRig } from "./prepareGltfRig";
import { prepareGltfScene } from "./prepareGltfScene";
import { settleGltfRig } from "./settleGltfRig";

/**
 * Prepare rest meshes in local space and instance them under placement nodes.
 *
 * What the file cannot hold as stated is told and written in the nearest form, and a
 * part or placement without any such form is left out. Only the byte limit of the
 * request ends the preparation early.
 */
export function prepareGltfAsset(
  request: Exclude<IAutoMovieExportRequest, { type: "production" }>,
  source: IAutoMovieExportSource.IGeneration,
  pending: Map<string, (bytes: Uint8Array<ArrayBuffer> | null) => void>,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
  evaluation: IGltfEvaluation,
): IGltfAsset {
  /** Whether a stream has passed the byte limit. */
  let full: boolean = false;
  const { compose, multiply } = AutoMovieGeometryMatrix4;
  const { modelPartMatrices } = AutoMovieGeometryProductionModelOperations;
  const asset: IGltfAsset = {
    name: evaluation.name ?? createGltfNames(evaluation.names),
    buffer: {
      length: 0,
      limit: request.limits.outputBytes,
      views: [],
      streams: [],
      accessors: [],
    },
    roots: [],
    nodes: [],
    movable: new Map(),
    cameraNodes: new Map(),
    meshes: [],
    meshNames: [],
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
  const drawn: IGltfDrawn[] = [];
  const requireSpatial: boolean = request.budgets.some((
    budget: IAutoMovieExportOptions.IBudget,
  ): boolean =>
    budget.feature === "influences" && budget.metric === "position-m");
  const bindMaterial: ReturnType<typeof prepareGltfMaterial> = prepareGltfMaterial(
    asset,
    pending,
    outcomes,
    catalog.resources,
    errors,
    request.target.extensions,
    catalog.appearances,
    `scene.${request.target.format}`,
    evaluation.images,
    request.target.samplerColorSpaces,
  );
  const levelled: Map<IAutoMovieModel, IAutoMovieModelPart[]> = new Map();
  const levels: Map<IAutoMovieTransform, IAutoMovieTransform> = new Map();
  const rigs: Map<IAutoMovieModel, IAutoMovieSkinRig | null> = new Map();
  const notes: Map<IAutoMovieTransform, IAutoMovieExportObservation[]> =
    new Map();
  const matrices: Map<IAutoMovieModel, ReturnType<typeof modelPartMatrices>> = new Map();
  const positionErrors: Map<IGltfGeometry, IGeometryErrorCache> = new Map();
  const linear: number[] = new Array<number>(9);
  const models: Map<string, IAutoMovieModel> = catalog.models;
  // The admission has told each record that the generation lacks.
  if (request.type === "model") {
    const model: IAutoMovieModel | undefined = models.get(request.model);
    if (model)
      place(model, null, null, ["model", request.model], request.model, "");
  } else {
    const scene: IAutoMovieSceneDisplay = catalog.scenes.get(request.scene)!;
    if (request.type === "selection") {
      const nodes: Map<string, IAutoMovieSceneNode> = new Map();
      for (const node of scene.nodes) nodes.set(node.id, node);
      for (const item of request.placements) {
        const node: IAutoMovieSceneNode | undefined = nodes.get(item.id);
        const model: IAutoMovieModel | undefined = node &&
          models.get(node.model);
        if (!node || !model) continue;
        // The request check has told a placement that is named twice.
        nodes.delete(item.id);
        place(
          model,
          node.transform,
          item.parts,
          ["scene", scene.id, "placement", node.id],
          node.id,
          request.placements.length > 1 ? `${node.id}/` : "",
        );
      }
    } else {
      prepareGltfScene(
        asset,
        request,
        scene,
        outcomes,
        errors,
        catalog.compiler.film,
      );
      for (const node of scene.nodes) {
        const model: IAutoMovieModel | undefined = models.get(node.model);
        if (model) place(model, node.transform, null, ["scene", scene.id, "placement", node.id],
          node.id, scene.nodes.length > 1 ? `${node.id}/` : "");
      }
    }
  }
  if (!full && request.evaluation.type !== "rest") {
    const first: number = evaluation.targets.length;
    prepareGltfAnimation(
      asset,
      request,
      catalog.clips,
      outcomes,
      errors,
      evaluation,
    );
    if (request.surfaceTolerance !== undefined) {
      const levers: IGltfLevers = measureGltfLevers(
        asset,
        drawn,
        evaluation.targets.slice(first).flatMap(({ tracks }) =>
          tracks.flatMap(({ binding, sampled }) =>
            sampled && binding.type === "node"
              ? [{ node: binding.node, path: binding.property }]
              : [],
          ),
        ),
      );
      for (const path of Object.keys(levers) as (keyof IGltfLevers)[])
        evaluation.levers[path] =
          Math.max(evaluation.levers[path], levers[path]);
    }
    const document: string | undefined = evaluation.origin ??
      evaluation.targets[first]?.name;
    if (document !== undefined) {
      for (
        const { node, joints, inverse, source, geometry, evidence } of
        studies
      ) {
        const { indices, weights } = geometry.influences!;
        evaluation.influences.push({
          study: {
            document,
            node,
            joints,
            inverse,
            source,
            indices,
            weights,
            positions: geometry.positions,
            // A target that the file could not take stays in its place and moves nothing.
            targets: geometry.source.targets?.map((target, slot): typeof target =>
              geometry.morphs?.lost.has(slot)
                ? { ...target, indices: [], positions: [] }
                : target),
          },
          evidence,
        });
      }
    }
  }
  return asset;

  function tell(path: string, reason: string): void {
    errors.push(
      exportError(
        "binding",
        path,
        null,
        "A supported rest model",
        reason,
        "Correct the record at this address.",
      ),
    );
  }

  /** Keep a finding of a stream, and end the preparation at the byte limit. */
  function record(error: IAutoMovieExportError): void {
    errors.push(error);
    full ||= error.kind === "capacity";
  }

  function place(
    model: IAutoMovieModel,
    staged: IAutoMovieTransform | null,
    parts: readonly string[] | null,
    path: string[],
    name: string,
    scope: string,
  ): void {
    if (full) return;
    const placed: string = JSON.stringify(path);
    const appearance: IExportAppearance = catalog.appearances.get(model)!;
    if (appearance.externalAsset !== undefined) {
      errors.push(
        exportError(
          "binding",
          placed,
          appearance.externalAsset,
          "A resolved visible surface",
          appearance.externalAsset === null
            ? "The imported model names no file and no detail level. The placement is left out."
            : "An imported appearance cannot be replaced by its proxy. The placement is left out.",
          appearance.externalAsset === null
            ? "Bind the model to the file of its appearance or omit this placement."
            : "Supply the authorized visible geometry at the selected detail level or omit this placement.",
        ),
      );
      return;
    }
    // The request check has told a placement without a named part.
    if (parts?.length === 0) return;
    const effectiveRig: IAutoMovieSkinRig | null =
      appearance.externalRig ?? model.rig ?? null;
    const effectiveParts: readonly IAutoMovieModelPart[] =
      appearance.selectedParts ?? model.parts;
    if (!effectiveRig && effectiveParts.length === 0)
      return tell(placed, "The model contains no geometry. The placement is left out.");
    const transform: IAutoMovieTransform | null = level(staged, placed);
    const placement: number[] | undefined = transform === null
      ? undefined
      : compose(transform.translation, transform.rotation, transform.scale);
    if (!fits(placement))
      return tell(placed, "The placement leaves the range of a binary32 number. It is left out.");
    if (flattened(placement))
      tell(placed, "The placement flattens the model, whose shading has no direction there. It is written so.");
    const children: number[] = [];
    const root: number = asset.nodes.length;
    asset.roots.push(root);
    asset.nodes.push({
      name: asset.name("node", name),
      children,
      ...nodeTransform(transform, placement),
    });
    preserve(path, "hierarchy", `/nodes/${root}`, noted(transform));
    const file: string = `scene.${request.target.format}`;
    let skin: IAutoMovieSkinRig | null | undefined = rigs.get(model);
    if (skin === undefined) {
      skin = effectiveRig
        ? settleGltfRig(effectiveRig, (link: string, reason: string): void =>
            tell(JSON.stringify(["model", model.id, "joint", link]), reason))
        : null;
      rigs.set(model, skin);
    }
    const rig: IGltfRig = prepareGltfRig(
      asset,
      skin,
      root,
      path,
      file,
      outcomes,
      errors,
      scope,
    );
    for (const { light } of model.lights ?? [])
      outcomes.push({
        source: [...path, "light", light.id],
        feature: "light",
        status: "unsupported",
        destination: null,
        evidence: [{ type: "unknown", metric: null, reason: "Only the lights of a scene are written, not those that a model carries." }],
      });
    const selected: Set<string> | null = parts && new Set(parts);
    let visible: IAutoMovieModelPart[] | undefined = levelled.get(model);
    if (visible === undefined) {
      visible = (appearance.selectedParts ?? model.parts).map(
        (part: IAutoMovieModelPart): IAutoMovieModelPart => {
          const own: IAutoMovieTransform | null = level(part.transform, partAddress(part));
          return own === part.transform ? part : { ...part, transform: own };
        },
      );
      levelled.set(model, visible);
    }
    const partJoints: Set<string> = new Set();
    for (const part of visible) {
      if (selected && !selected.has(part.id)) continue;
      if (part.geometry.type === "mesh" && part.geometry.mesh.skin?.binds)
        for (const joint of part.geometry.mesh.skin.joints)
          partJoints.add(joint);
    }
    // A hidden joint still contributes its transform, never its material or mesh.
    for (const part of partJoints.size ? model.parts : []) {
      if (!partJoints.has(part.id)) continue;
      const parent: number = carrier(part);
      const index: number = asset.nodes.length;
      const t: IAutoMovieTransform | null = level(
        part.transform,
        partAddress(part),
      );
      let matrix: number[] | undefined = t
        ? compose(t.translation, t.rotation, t.scale)
        : undefined;
      if (!fits(matrix)) {
        tell(
          partAddress(part),
          "The joint leaves the range of a binary32 number. It is written at its parent.",
        );
        matrix = undefined;
      }
      (asset.nodes[parent]!.children ??= []).push(index);
      asset.nodes.push({
        name: asset.name("node", scope + part.id),
        ...nodeTransform(t, matrix),
      });
      rig.parts.set(part.id, index);
      preserve(
        [...path, "part", part.id],
        "hierarchy",
        `/nodes/${index}`,
        noted(t),
      );
    }
    if (!matrices.has(model))
      matrices.set(model, modelPartMatrices({ ...model, ...(skin && { rig: skin }), parts: visible }));
    for (const part of visible) {
      if (selected && !selected.has(part.id)) continue;
      const location: string[] = [...path, "part", part.id];
      const address: string = JSON.stringify(location);
      let streams: IGltfGeometry | undefined = geometry.get(part.geometry);
      if (streams === undefined) {
        const { length, views, streams: written, accessors } = asset.buffer;
        const filled: readonly number[] = [
          views.length,
          written.length,
          accessors.length,
        ];
        const prepared: IGltfGeometry | IAutoMovieExportError =
          placeGltfGeometry(
            asset.buffer,
            part.geometry,
            request.target.influences,
            address,
            evaluation.geometry,
            record,
          );
        if ("domain" in prepared) {
          record(prepared);
          if (full) return;
          // Take back the streams that were written before the fault.
          asset.buffer.length = length;
          views.length = filled[0]!;
          written.length = filled[1]!;
          accessors.length = filled[2]!;
          continue;
        }
        streams = prepared;
        geometry.set(part.geometry, streams);
      }
      const form: IGltfGeometry = streams;
      const { skin } = form;
      const own: number[] | undefined = part.transform
        ? compose(
            part.transform.translation,
            part.transform.rotation,
            part.transform.scale,
          )
        : undefined;
      const attached: number[] | undefined = matrices.get(model)!.get(part) ??
        undefined;
      const loose: number[] | undefined = placement && own
        ? multiply(placement, own)
        : (placement ?? own);
      const binding: number | IAutoMovieExportError | null = !skin || !fits(own) || !fits(loose)
        ? null
        : bindGltfSkin(
            asset,
            rig,
            root,
            skin,
            own,
            location,
            file,
            form,
            outcomes,
            studies,
            drawn,
            requireSpatial,
            request.evaluation.type !== "rest",
          );
      const bound: number | null = typeof binding === "number" ? binding : null;
      if (binding !== null && typeof binding !== "number") {
        record(binding);
        if (full) return;
      }
      // A skin places its surface by its joints alone.
      const matrix: number[] | undefined = bound === null ? attached : own;
      const world: number[] | undefined = bound !== null
        ? loose
        : placement && matrix
          ? multiply(placement, matrix)
          : (placement ?? matrix);
      if (!fits(matrix) || !fits(world)) {
        tell(
          address,
          "The part leaves the range of a binary32 number. It is left out.",
        );
        continue;
      }
      const flat: boolean = flattened(world);
      if (flat && !flattened(placement))
        tell(address, "The transform flattens the part, whose shading has no direction there. It is written so.");
      const surface: IGltfSurface = bindMaterial(
        model,
        part.material,
        form.uvs,
        (): boolean => {
          if (form.closed === undefined) {
            form.closed = isClosedGltfVolume(form.source, form.positions);
            if (!form.closed)
              tell(address, "A volume requires a closed, consistently wound manifold after narrowing. The material is written without its volume.");
          }
          return form.closed;
        },
      );
      const material: number = surface.index;
      const rounding: IAutoMovieExportObservation[] = [...streams.evidence];
      const sets: number[] = [];
      for (const binding of surface.coordinates) {
        if (binding.map === null) {
          sets.push(streams.uvs.get(binding.set)!.accessor);
          continue;
        }
        const set: IGltfCoordinates | IAutoMovieExportError = coordinate(
          streams,
          binding.set,
          binding.map,
          address,
        );
        if ("domain" in set) {
          record({
            ...set,
            reason: `${set.reason} The coordinates are written unmapped.`,
          });
          if (full) return;
          sets.push(streams.uvs.get(binding.set)!.accessor);
          continue;
        }
        sets.push(set.accessor);
        rounding.push(...set.evidence);
      }
      // A set that no texture reads yet stays with the mesh behind the ones in use.
      for (const { accessor } of streams.uvs.values())
        if (!sets.includes(accessor)) sets.push(accessor);
      let frame: IGltfTangents | null = null;
      if (surface.frame) {
        const result: IGltfTangents | IAutoMovieExportError = tangent(
          streams,
          surface.frame,
          address,
        );
        if ("domain" in result) return record(result);
        frame = result;
      }
      // Without its skin a surface keeps the rest shape, and glTF then allows no influences.
      const rigid: boolean = bound === null && !!streams.influences;
      const key: number = rigid ? -1 - material : material;
      let mesh: number | undefined = streams.meshes.get(key);
      if (mesh === undefined) {
        const attributes: Record<string, number> = { ...streams.attributes };
        if (rigid)
          for (const name of Object.keys(attributes))
            if (name.startsWith("JOINTS_") || name.startsWith("WEIGHTS_"))
              delete attributes[name];
        for (const [set, accessor] of sets.entries())
          attributes[`TEXCOORD_${set}`] = accessor;
        if (frame && frame.accessor !== null)
          attributes.TANGENT = frame.accessor;
        mesh = asset.meshes.length;
        streams.meshes.set(key, mesh);
        asset.meshNames.push(asset.name("mesh", part.id));
        asset.meshes.push([
          {
            attributes,
            indices: streams.indices,
            material,
            targets: streams.morphs?.attributes,
          },
        ]);
      }
      const stretch: IAutoMovieExportOutcome["evidence"] =
        frame === null
          ? []
          : frame.accessor === null
            ? [
                {
                  type: "unknown",
                  metric: "angle-rad",
                  reason: `No frame is written, and a reader makes its own. ${frame.reason}`,
                },
              ]
            : flat
              ? [
                  {
                    type: "unknown",
                    metric: "angle-rad",
                    reason: "A flattened surface has no tangent frame to compare.",
                  },
                ]
              : world && !(uniform(transform) && uniform(part.transform))
                ? measureGltfFrameStretch(world, streams.normals, frame.values)
                : [];
      if (stretch.length)
        outcomes.push({
          source: location,
          feature: "material",
          status: "approximated",
          destination: { file, pointer: `/materials/${material}` },
          evidence: stretch,
        });
      else preserve(location, "material", `/materials/${material}`);
      for (const outcome of surface.outcomes)
        outcomes.push({ ...outcome, source: [...location, ...outcome.source] });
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

      let index: number;
      if (streams.morphs) {
        const targets: NonNullable<IAutoMovieMesh["targets"]> = streams.source.targets!;
        const fallbackWeights: readonly number[] | undefined =
          appearance.partMorphWeights?.get(part.id);
        if (source.morphWeights || fallbackWeights !== undefined) evaluation.defaults.push((): void => {
          const explicit: ArrayLike<number> | null = source.morphWeights
            ? source.morphWeights(model.id, part.id, path[3] ?? null)
            : null;
          const stopped: IAutoMovieExportError | null = evaluation.interruption();
          if (stopped) return;
          const defaults: ArrayLike<number> | null =
            explicit ?? fallbackWeights ?? null;
          if (!defaults) return;
          if (defaults.length !== targets.length)
            tell(address, "The morph defaults have another length than the targets. A target without one rests at zero.");
          asset.nodes[index]!.weights = targets.map((
            _: unknown,
            slot: number,
          ): number => {
            const value: number = defaults[slot] ?? 0;
            // Detect binary32 conversion overflow of a morph weight.
            const fitting: boolean = Math.abs(Math.fround(value)) < Infinity;
            if (!fitting)
              tell(address, `The default of morph target ${slot} is no binary32 number. The target rests at zero.`);
            return fitting ? value : 0;
          });
        });
        for (const [slot, target] of targets.entries()) {
          // The mesh has told a target that it cannot take.
          if (streams.morphs.lost.has(slot)) continue;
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
          if (target.weight)
            outcomes.push({
              source: sourcePath, feature: "driver", status: "unsupported", destination: null,
              evidence: [{ type: "unknown", metric: "weight", reason: "No live corrective driver in glTF." }],
            });
        }
      }
      if (bound !== null) {
        // A part that is a joint as well has a node already. Its surface gets another
        // one, because glTF ignores the transform of a node with a skin.
        index = asset.nodes.length;
        asset.roots.push(index);
        asset.nodes.push({
          name: asset.name(
            "node",
            scope + part.id + (partJoints.has(part.id) ? ".surface" : ""),
          ),
          mesh,
          skin: bound,
        });
      } else {
        const joint: number | undefined = rig.parts.get(part.id);
        const parent: number = joint ?? carrier(part);
        const local: number[] | undefined = joint === undefined
          ? own
          : undefined;
        index = asset.nodes.length;
        (asset.nodes[parent]!.children ??= []).push(index);
        asset.nodes.push({
          name: asset.name(
            "node",
            scope + part.id + (joint === undefined ? "" : ".surface"),
          ),
          mesh,
          ...nodeTransform(part.transform, local),
        });
        drawn.push({ node: index, geometry: form });
      }
      let maximum: number = 0;
      let witness: number = 0;
      // Translation cancels exactly in a difference. Apply the composed
      // linear map so that each placed copy gets its own world-space error.
      if (!streams.exactPositions) {
        const measured = measurePositionError(positionErrors, streams, world);
        maximum = measured.maximum;
        witness = measured.witness;
      }
      // The position error at a corresponding barycentric point is a convex
      // combination of the three world-space vertex errors. Its norm cannot
      // exceed the greatest vertex norm, and that vertex attains the bound.
      const changed: boolean = maximum > 0 ||
        rounding.some((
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
          ...mergeExportEvidence([...rounding, ...noted(part.transform)]),
        ],
      });
    }

    function partAddress(part: IAutoMovieModelPart): string {
      return JSON.stringify(["model", model.id, "part", part.id]);
    }

    /** The node that a part hangs from, the placement if its link is missing. */
    function carrier(part: IAutoMovieModelPart): number {
      if (part.attachedBone === null) return root;
      const joint: number | undefined = rig.links.get(part.attachedBone)?.index;
      if (joint === undefined)
        tell(JSON.stringify([...path, "part", part.id]),
          `The part is attached to the missing link "${part.attachedBone}". It hangs from the placement.`);
      return joint ?? root;
    }
  }

  /** The mapped coordinates of a mesh, written once for all materials. */
  function coordinate(
    streams: IGltfGeometry,
    number: number,
    map: IGltfUvMap,
    address: string,
  ): IGltfCoordinates | IAutoMovieExportError {
    const key: string = JSON.stringify([number, map]);
    const cached: IGltfCoordinates | undefined = streams.coordinates.get(key);
    if (cached) return cached;
    const evidence: IAutoMovieExportObservation[] = [];
    const accessor: number | IAutoMovieExportError = planGltfAttribute(
      asset.buffer,
      `TEXCOORD_${number}`,
      mapGltfUvs(streams.uvs.get(number)!.source, map),
      streams.positions.length / 3,
      address,
      evidence,
    );
    if (typeof accessor !== "number") return accessor;
    const set: IGltfCoordinates = { accessor, evidence };
    streams.coordinates.set(key, set);
    return set;
  }

  /** The tangents along the mapped picture, written once for all materials. */
  function tangent(
    streams: IGltfGeometry,
    { set, map }: IGltfUvBinding,
    address: string,
  ): IGltfTangents | IAutoMovieExportError {
    const key: string = JSON.stringify([set, map]);
    const { source, packed }: IGltfUvSet = streams.uvs.get(set)!;
    const cached: IGltfTangents | undefined = streams.tangents.get(key);
    if (cached) return cached;
    const vertices: number = streams.positions.length / 3;
    if (vertices > (asset.buffer.limit - asset.buffer.length) / 16)
      return exportError(
        "capacity",
        address,
        vertices,
        "Space for the tangent frame",
        "Tangent vectors exceed the remaining output limit.",
        "Increase the limit or narrow the selection.",
      );
    const result: ReturnType<IAutoMovieCompilerModel["tangents"]> =
      catalog.compiler.model.tangents({
        positions: streams.positions,
        normals: streams.normals,
        uvs: map ? Float32Array.from(mapGltfUvs(source, map)) : packed,
        indices: streams.source.indices,
      });
    let frame: IGltfTangents;
    if (result.success) {
      const accessor: number | IAutoMovieExportError = planGltfAttribute(
        asset.buffer,
        "TANGENT",
        result.value,
        vertices,
        address,
      );
      if (typeof accessor === "number")
        frame = { accessor, values: result.value };
      else if (accessor.kind === "capacity") return accessor;
      else frame = { accessor: null, reason: accessor.reason };
    } else
      frame = {
        accessor: null,
        reason: result.errors.map((finding) => finding.reason).join(" "),
      };
    streams.tangents.set(key, frame);
    return frame;
  }

  function preserve(
    sourcePath: string[],
    feature: "hierarchy" | "material",
    pointer: string,
    extra: readonly IAutoMovieExportObservation[] = [],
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

  /** Brings a rotation to unit length once. One without a direction turns nothing. */
  function level(
    transform: IAutoMovieTransform | null,
    address: string,
  ): IAutoMovieTransform | null {
    if (transform === null) return null;
    let settled: IAutoMovieTransform | undefined = levels.get(transform);
    if (settled === undefined) {
      const result: ReturnType<typeof levelGltfTransform> = levelGltfTransform(
        transform,
      );
      if (result === null)
        tell(address, "The rotation has no direction. The record is written unturned.");
      settled =
        result?.transform ?? { ...transform, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      if (result?.notes.length) notes.set(settled, result.notes);
      levels.set(transform, settled);
    }
    return settled;
  }

  function noted(
    transform: IAutoMovieTransform | null,
  ): readonly IAutoMovieExportObservation[] {
    return transform === null ? [] : (notes.get(transform) ?? []);
  }

  function uniform(transform: IAutoMovieTransform | null): boolean {
    return transform === null ||
      (transform.scale.x === transform.scale.y &&
      transform.scale.y === transform.scale.z);
  }

  /** A collapsed matrix cannot convey its rotation. Keep the authored axes in TRS. */
  function nodeTransform(
    transform: IAutoMovieTransform | null,
    matrix: number[] | undefined,
  ): IGltfNode {
    if (!matrix || !transform) return {};
    const { translation: t, rotation: q, scale: s } = transform;
    if (
      Math.fround(s.x) !== 0 &&
      Math.fround(s.y) !== 0 &&
      Math.fround(s.z) !== 0
    )
      return { matrix };
    return {
      translation: [t.x, t.y, t.z],
      rotation: [q.x, q.y, q.z, q.w],
      scale: [s.x, s.y, s.z],
    };
  }

  /** Whether every element of a matrix is a binary32 number. */
  function fits(matrix: number[] | undefined): boolean {
    return matrix === undefined ||
      matrix.every((value: number): boolean => Math.abs(Math.fround(value)) < Infinity);
  }

  /** Whether a narrowed matrix keeps no volume, so a normal has no image. */
  function flattened(matrix: number[] | undefined): boolean {
    if (matrix === undefined) return false;
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        linear[3 * row + column] = Math.fround(matrix[4 * column + row]!);
    return AutoMovieGeometryMath.determinantMatrix3(linear) === 0;
  }
}

interface IPositionError {
  readonly maximum: number;
  readonly witness: number;
}

interface IGeometryErrorCache {
  base?: IPositionError;
  readonly byMap: Map<string, IPositionError>;
}

/**
 * Measure maximum vertex position rounding error for a shared geometry under
 * an optional world matrix within one asset preparation. Rigid and uniformly
 * scaled placements reuse the geometry's cached local maximum; non-uniform
 * linear maps are cached per map for the lifetime of this asset build.
 */
function measurePositionError(
  positionErrors: Map<IGltfGeometry, IGeometryErrorCache>,
  streams: IGltfGeometry,
  world: readonly number[] | undefined,
): IPositionError {
  let cache: IGeometryErrorCache | undefined = positionErrors.get(streams);
  if (cache === undefined) {
    cache = { byMap: new Map() };
    positionErrors.set(streams, cache);
  }
  const readBase = (): IPositionError => {
    if (cache!.base !== undefined) return cache!.base;
    const points: ArrayLike<number> = streams.source.positions;
    const narrowed: Float32Array = streams.positions;
    let maximum: number = 0;
    let witness: number = 0;
    for (let i: number = 0; i < points.length; i += 3) {
      const x: number = points[i]! - narrowed[i]!;
      const y: number = points[i + 1]! - narrowed[i + 1]!;
      const z: number = points[i + 2]! - narrowed[i + 2]!;
      if (x === 0 && y === 0 && z === 0) continue;
      const distance: number = measureLength3(x, y, z);
      if (distance > maximum) {
        maximum = distance;
        witness = i / 3;
      }
    }
    cache!.base = { maximum, witness };
    return cache!.base;
  };
  if (world === undefined) return readBase();
  const w0: number = world[0]!;
  const w1: number = world[1]!;
  const w2: number = world[2]!;
  const w4: number = world[4]!;
  const w5: number = world[5]!;
  const w6: number = world[6]!;
  const w8: number = world[8]!;
  const w9: number = world[9]!;
  const w10: number = world[10]!;
  const c0: number = w0 * w0 + w1 * w1 + w2 * w2;
  const c1: number = w4 * w4 + w5 * w5 + w6 * w6;
  const c2: number = w8 * w8 + w9 * w9 + w10 * w10;
  const d01: number = w0 * w4 + w1 * w5 + w2 * w6;
  const d02: number = w0 * w8 + w1 * w9 + w2 * w10;
  const d12: number = w4 * w8 + w5 * w9 + w6 * w10;
  const orthoTol: number = 1e-12 * Math.max(1, c0, c1, c2);
  if (
    Math.abs(c0) < Infinity &&
    Math.abs(c0 - c1) <= orthoTol &&
    Math.abs(c0 - c2) <= orthoTol &&
    Math.abs(d01) <= orthoTol &&
    Math.abs(d02) <= orthoTol &&
    Math.abs(d12) <= orthoTol
  ) {
    const base: IPositionError = readBase();
    return {
      maximum: base.maximum === 0 ? 0 : Math.sqrt(c0) * base.maximum,
      witness: base.witness,
    };
  }
  const key: string = `${w0},${w1},${w2},${w4},${w5},${w6},${w8},${w9},${w10}`;
  const cached: IPositionError | undefined = cache.byMap.get(key);
  if (cached !== undefined) return cached;
  const points: ArrayLike<number> = streams.source.positions;
  const narrowed: Float32Array = streams.positions;
  let maximum: number = 0;
  let witness: number = 0;
  for (let i: number = 0; i < points.length; i += 3) {
    const x: number = points[i]! - narrowed[i]!;
    const y: number = points[i + 1]! - narrowed[i + 1]!;
    const z: number = points[i + 2]! - narrowed[i + 2]!;
    if (x === 0 && y === 0 && z === 0) continue;
    const wx: number = w0 * x + w4 * y + w8 * z;
    const wy: number = w1 * x + w5 * y + w9 * z;
    const wz: number = w2 * x + w6 * y + w10 * z;
    const distance: number = measureLength3(wx, wy, wz);
    if (distance > maximum) {
      maximum = distance;
      witness = i / 3;
    }
  }
  const measured: IPositionError = { maximum, witness };
  cache.byMap.set(key, measured);
  return measured;
}
