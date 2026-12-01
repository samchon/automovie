import {
  AutoMovieEngineSha256DigestPattern,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieExternalModelIngestProfile,
  AutoMovieGltfMotionInterpretationProfile,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieClip,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalModelResource,
  IAutoMovieExternalMotionAdoptionDecision,
  IAutoMovieExternalMotionAdoptionReceipt,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionNativeHandoff,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieExternalMotionRetargetDecision,
  IAutoMovieExternalMotionRetargetHandoff,
  IAutoMovieExternalMotionSource,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import { composeLocalTransform } from "../internal/composeLocalTransform";
import { COMPONENT_BYTES } from "./internal/COMPONENT_BYTES";
import type { IAccessorSource } from "./internal/IAccessorSource";
import type { IHumanoidSlot } from "./internal/IHumanoidSlot";
import type { IParsedContainer } from "./internal/IParsedContainer";
import { SHAPE_COMPONENTS } from "./internal/SHAPE_COMPONENTS";
import { collectExternalResources } from "./internal/collectExternalResources";
import { decodeGlb } from "./internal/decodeGlb";
import { decodeJson } from "./internal/decodeJson";
import { fileExtension } from "./internal/fileExtension";
import { gltfHumanoidBones } from "./internal/gltfHumanoidBones";
import { inspectExternalModelHierarchy } from "./internal/inspectExternalModelHierarchy";
import { inspectExternalMotion } from "./internal/inspectExternalMotion";
import { integerIndex } from "./internal/integerIndex";
import { integerIndices } from "./internal/integerIndices";
import { nonNegativeInteger } from "./internal/nonNegativeInteger";
import { object } from "./internal/object";
import { optionalArray } from "./internal/optionalArray";
import { optionalObject } from "./internal/optionalObject";
import { optionalStringArray } from "./internal/optionalStringArray";
import { positiveInteger } from "./internal/positiveInteger";
import { requiredArray } from "./internal/requiredArray";
import { uniqueStrings } from "./internal/uniqueStrings";
import { validateAccessorRange } from "./internal/validateAccessorRange";
import { validateHumanoidSkinning } from "./internal/validateHumanoidSkinning";
import { validatePayloadClosure } from "./internal/validatePayloadClosure";
import { validateSparseAccessor } from "./internal/validateSparseAccessor";
import { vrmHumanoidBones } from "./internal/vrmHumanoidBones";

/** Admits external glTF, GLB and VRM bytes and validates authored motion use. */
export namespace AutoMovieIngestExternalModel {
  /** Frozen list of the four supported external-model profile literals. */
  export const profiles: readonly AutoMovieExternalModelIngestProfile[] =
    // The complete Record over the closed union supplies exactly four own keys
    // in declaration order, so the list cannot drift from the union.
    Object.freeze(
      Object.keys({
        "gltf-static-v1": true,
        "gltf-humanoid-v1": true,
        "gltf-motion-v1": true,
        "vrm-humanoid-v1": true,
      } satisfies Record<
        AutoMovieExternalModelIngestProfile,
        true
      >) as AutoMovieExternalModelIngestProfile[],
    );

  /**
   * Spatial interpretation for glTF motion: metres, right-handed and Y-up,
   * without implicit conversion. Inspection and adoption share it, and no
   * geometry-validity claim follows from the label.
   */
  export const motionInterpretationProfile: AutoMovieGltfMotionInterpretationProfile =
    "gltf-2.0-meter-right-handed-y-up";

  /**
   * Checks whether a value exactly matches a supported profile literal.
   *
   * @param value Candidate profile value.
   * @returns Whether it exactly matches a supported profile.
   */
  export function isProfile(
    value: unknown,
  ): value is AutoMovieExternalModelIngestProfile {
    /*
     * Whether an untyped selection, such as a command-line or manifest value, names
     * one supported ingest profile exactly.
     *
     * Only an exact element of the frozen profile list passes, so `toString` and
     * other inherited names are refused.
     * Parameter value: Candidate selection of any type.
     * Returns: `true` when `value` is one of the profile literals.
     */
    return (
      typeof value === "string" &&
      profiles.includes(
        value as AutoMovieExternalModelIngestProfile,
      )
    );
  }

  /**
   * Checks resident model bytes against a caller-selected ingest profile.
   *
   * The case-insensitive path suffix selects glTF JSON, GLB or VRM. Supply a
   * resolver when external buffers or images are referenced. This validates the
   * structure and byte ranges consumed by the selected profile. A host still
   * owns full material, texture and image decoding.
   *
   * @param props Inspection options and resident bytes.
   * @returns Detached structural, resource and applicable motion facts.
   * @throws On the first unsupported container, profile or malformed field.
   */
  export function inspectBytes(
    props: IAutoMovieExternalModelInspection.IProps,
  ): IAutoMovieExternalModelInspection {
    /*
     * Parse and validate exact external model bytes before compilation.
     *
     * The container is chosen by the path suffix: `.gltf` is UTF-8 JSON, `.glb` and
     * `.vrm` are GLB 2.0 with one JSON chunk and at most one BIN chunk. JSON that
     * is not strict UTF-8, does not parse, or repeats a member name after escape
     * decoding is refused, because a last-wins duplicate could hide the value
     * another loader reads. The document must declare asset version 2.0 and a
     * forest of nodes; node mesh/skin/child links, scene roots, skin joints,
     * primitive POSITION/indices and buffer/accessor references read here must
     * resolve; buffers, buffer views, accessors, sparse ranges and images must fit
     * their declared and resident bytes; and every non-data buffer sidecar must
     * come back from `resolveResource` with the declared length, while URI images
     * require nonempty bytes. The selected profile then adds its own requirements,
     * as AutoMovieExternalModelIngestProfile lists. This is a fixed-profile
     * admission gate, not a complete glTF validator: material/texture links and
     * unconsumed attributes are left to host loaders, sparse payload contents and
     * image media formats are not decoded here, and the skin/motion owners state
     * their additional restrictions. The inspector never guesses a profile or
     * repairs input: the first violation throws with the JSON path it concerns.
     *
     * Under `vrm-humanoid-v1`, `VRMC_vrm` is read with VRM 1.0 bone names, so a
     * 1.0-beta file that still writes thumbs the VRM 0.x way is read as 1.0.
     * Parameter props.path: Project-relative source path; its suffix selects the
     * container.
     * Parameter props.bytes: Resident container bytes; they are only read.
     * Parameter props.profile: Caller-selected profile, refused unless supported.
     * Parameter props.resolveResource: Returns a sidecar's bytes for a URI, or `null`
     * when unavailable; it is called once per external buffer and image URI
     * entry, with caller-owned cost and effects.
     * Returns: New facts that hold no reference to the input bytes.
     */
    if (AutoMovieIngestExternalModel.isProfile(props.profile) === false)
      throw new Error(
        `Unsupported external-model ingest profile "${props.profile}".`,
      );
    const profile: AutoMovieExternalModelIngestProfile =
      props.profile as AutoMovieExternalModelIngestProfile;
    const extension: string = fileExtension(props.path);
    if (extension !== ".gltf" && extension !== ".glb" && extension !== ".vrm")
      throw new Error(
        `External model "${props.path}" must end in .gltf, .glb, or .vrm.`,
      );
    const parsed: IParsedContainer =
      extension === ".gltf"
        ? { json: decodeJson(props.bytes), format: "gltf", bin: null }
        : decodeGlb(props.bytes, extension === ".vrm");
    const document: Record<string, unknown> = object(parsed.json, "glTF root");
    const asset: Record<string, unknown> = object(document.asset, "glTF asset");
    if (asset.version !== "2.0")
      throw new Error('External models must declare glTF asset.version "2.0".');

    const nodes: unknown[] = optionalArray(document.nodes, "nodes");
    const meshes: unknown[] = optionalArray(document.meshes, "meshes");
    const skins: unknown[] = optionalArray(document.skins, "skins");
    const animations: unknown[] = optionalArray(
      document.animations,
      "animations",
    );
    const scenes: unknown[] = optionalArray(document.scenes, "scenes");
    const buffers: unknown[] = optionalArray(document.buffers, "buffers");
    const bufferViews: unknown[] = optionalArray(
      document.bufferViews,
      "bufferViews",
    );
    const accessors: unknown[] = optionalArray(document.accessors, "accessors");
    const images: unknown[] = optionalArray(document.images, "images");

    nodes.forEach((value: unknown, index: number): void => {
      const node: Record<string, unknown> = object(value, `nodes[${index}]`);
      integerIndex(node.mesh, meshes.length, `nodes[${index}].mesh`);
      integerIndex(node.skin, skins.length, `nodes[${index}].skin`);
      integerIndices(node.children, nodes.length, `nodes[${index}].children`);
    });
    const parentByIndex: Array<number | undefined> =
      inspectExternalModelHierarchy(nodes);
    scenes.forEach((value: unknown, index: number): void => {
      const path: string = `scenes[${index}].nodes`;
      const roots: unknown = object(value, `scenes[${index}]`).nodes;
      integerIndices(roots, nodes.length, path);
      const seen: Set<number> = new Set<number>();
      optionalArray(roots, path).forEach(
        (entry: unknown, rootIndex: number): void => {
          const nodeIndex: number = entry as number;
          if (seen.has(nodeIndex))
            throw new Error(
              `${path}[${rootIndex}] repeats root node ${nodeIndex}.`,
            );
          if (parentByIndex[nodeIndex] !== undefined)
            throw new Error(
              `${path}[${rootIndex}] references non-root node ${nodeIndex}.`,
            );
          seen.add(nodeIndex);
        },
      );
    });
    integerIndex(document.scene, scenes.length, "scene");
    buffers.forEach((value: unknown, index: number): void => {
      const buffer: Record<string, unknown> = object(value, `buffers[${index}]`);
      positiveInteger(buffer.byteLength, `buffers[${index}].byteLength`);
      if (parsed.format === "gltf" && buffer.uri === undefined)
        throw new Error(
          `buffers[${index}].uri is required by a JSON glTF container.`,
        );
    });
    meshes.forEach((value: unknown, meshIndex: number): void => {
      const mesh: Record<string, unknown> = object(value, `meshes[${meshIndex}]`);
      const primitives: unknown[] = requiredArray(
        mesh.primitives,
        `meshes[${meshIndex}].primitives`,
      );
      if (primitives.length === 0)
        throw new Error(`meshes[${meshIndex}] has no render primitive.`);
      primitives.forEach(
        (primitiveValue: unknown, primitiveIndex: number): void => {
          const path: string = `meshes[${meshIndex}].primitives[${primitiveIndex}]`;
          const primitive: Record<string, unknown> = object(primitiveValue, path);
          const attributes: Record<string, unknown> = object(
            primitive.attributes,
            `${path}.attributes`,
          );
          integerIndex(
            attributes.POSITION,
            accessors.length,
            `${path}.attributes.POSITION`,
            true,
          );
          integerIndex(primitive.indices, accessors.length, `${path}.indices`);
        },
      );
    });
    skins.forEach((value: unknown, index: number): void => {
      const skin: Record<string, unknown> = object(value, `skins[${index}]`);
      const joints: unknown[] = requiredArray(
        skin.joints,
        `skins[${index}].joints`,
      );
      if (joints.length === 0) throw new Error(`skins[${index}] has no joints.`);
      integerIndices(joints, nodes.length, `skins[${index}].joints`);
    });
    bufferViews.forEach((value: unknown, index: number): void => {
      const view: Record<string, unknown> = object(
        value,
        `bufferViews[${index}]`,
      );
      integerIndex(
        view.buffer,
        buffers.length,
        `bufferViews[${index}].buffer`,
        true,
      );
      positiveInteger(view.byteLength, `bufferViews[${index}].byteLength`);
      nonNegativeInteger(
        view.byteOffset ?? 0,
        `bufferViews[${index}].byteOffset`,
      );
      if (
        view.byteStride !== undefined &&
        (typeof view.byteStride !== "number" ||
          Number.isSafeInteger(view.byteStride) === false ||
          view.byteStride < 4 ||
          view.byteStride > 252 ||
          view.byteStride % 4 !== 0)
      )
        throw new Error(
          `bufferViews[${index}].byteStride must be a 4-byte-aligned integer from 4 through 252.`,
        );
    });
    accessors.forEach((value: unknown, index: number): void => {
      const accessor: Record<string, unknown> = object(
        value,
        `accessors[${index}]`,
      );
      integerIndex(
        accessor.bufferView,
        bufferViews.length,
        `accessors[${index}].bufferView`,
      );
      positiveInteger(accessor.count, `accessors[${index}].count`);
      nonNegativeInteger(
        accessor.byteOffset ?? 0,
        `accessors[${index}].byteOffset`,
      );
      if (
        typeof accessor.componentType !== "number" ||
        COMPONENT_BYTES.has(accessor.componentType) === false ||
        typeof accessor.type !== "string" ||
        Object.hasOwn(SHAPE_COMPONENTS, accessor.type) === false
      )
        throw new Error(
          `accessors[${index}] has an unsupported componentType or shape.`,
        );
      validateAccessorRange(accessor, index, bufferViews);
      validateSparseAccessor(accessor, index, bufferViews);
    });
    images.forEach((value: unknown, index: number): void => {
      const image: Record<string, unknown> = object(value, `images[${index}]`);
      if (image.uri === undefined)
        integerIndex(
          image.bufferView,
          bufferViews.length,
          `images[${index}].bufferView`,
          true,
        );
    });

    const extensions: string[] = uniqueStrings([
      ...optionalStringArray(document.extensionsUsed, "extensionsUsed"),
      ...Object.keys(optionalObject(document.extensions, "extensions")),
    ]);
    const resources: IAutoMovieExternalModelResource[] = collectExternalResources(
      buffers,
      images,
    );
    const payloads: Uint8Array[] = validatePayloadClosure({
      format: parsed.format,
      bin: parsed.bin,
      buffers,
      bufferViews,
      images,
      resolveResource: props.resolveResource,
    });
    const source: IAccessorSource = { accessors, bufferViews, payloads };
    const motion: IAutoMovieExternalMotionInspection | undefined =
      profile === "gltf-motion-v1"
        ? inspectExternalMotion({
            path: props.path,
            byteLength: props.bytes.byteLength,
            animations,
            nodes,
            parentByIndex,
            source,
          })
        : undefined;
    if (profile === "gltf-motion-v1" && motion === undefined)
      throw new Error(
        'Profile "gltf-motion-v1" requires at least one animation.',
      );
    if (profile !== "gltf-motion-v1" && meshes.length === 0)
      throw new Error("External model has no mesh to render or review.");
    const humanoidMapping: IHumanoidSlot[] =
      profile === "gltf-humanoid-v1"
        ? gltfHumanoidBones(nodes, skins)
        : profile === "vrm-humanoid-v1"
          ? vrmHumanoidBones(document, nodes)
          : [];
    if (
      profile === "gltf-humanoid-v1" &&
      (skins.length === 0 ||
        humanoidMapping.some(
          (slot: IHumanoidSlot): boolean => slot.bone === "hips",
        ) === false)
    )
      throw new Error(
        'Profile "gltf-humanoid-v1" requires a skin and a normalized hips/pelvis joint.',
      );
    const weightedNodes: Set<number> =
      profile === "gltf-static-v1" || profile === "gltf-motion-v1"
        ? new Set<number>()
        : validateHumanoidSkinning({ nodes, meshes, skins, source });
    const vrm: boolean = extensions.some(
      (name: string): boolean => name === "VRM" || name === "VRMC_vrm",
    );
    if (
      profile === "vrm-humanoid-v1" &&
      (parsed.format === "gltf" ||
        vrm === false ||
        skins.length === 0 ||
        humanoidMapping.some(
          (slot: IHumanoidSlot): boolean => slot.bone === "hips",
        ) === false)
    )
      throw new Error(
        'Profile "vrm-humanoid-v1" requires a GLB/VRM container with VRM or VRMC_vrm metadata.',
      );

    return {
      profile,
      format: vrm ? "vrm" : parsed.format,
      version: "2.0",
      counts: {
        nodes: nodes.length,
        meshes: meshes.length,
        skins: skins.length,
        animations: animations.length,
      },
      extensions,
      resources,
      humanoidBones: humanoidMapping.map(
        (
          slot: IHumanoidSlot,
        ): IAutoMovieExternalModelInspection["humanoidBones"][number] => ({
          ...slot,
          weighted: weightedNodes.has(slot.node),
        }),
      ),
      ...(motion === undefined ? {} : { motion }),
    };
  }

  /**
   * Validates an authored motion handoff and returns a detached receipt.
   *
   * Use an unmodified `gltf-motion-v1` inspection and the identity of those
   * same bytes. The caller binds the SHA-256 digest to the bytes. Adoption
   * checks its spelling, path and byte length. Supply the source rig and
   * explicit mapping for each animated node. Mapped parents and rests must
   * match the inspected hierarchy by exact comparison.
   *
   * Native use omits target identity and translation scale. Retarget use
   * supplies a non-blank target and finite positive dimensionless scale.
   *
   * @param props Inspection, source identity, and adoption decision.
   * @returns An owned copy of the source identity, take and admitted handoff.
   * @throws On inconsistent provenance, an invalid map or rest, an unsupported
   *   track, or options outside the selected mode.
   */
  export function adoptMotion(
    props: IAutoMovieExternalMotionAdoptionReceipt.IProps,
  ): IAutoMovieExternalMotionAdoptionReceipt {
    if (props.inspection.profile !== "gltf-motion-v1")
      throw new Error(
        'External motion adoption requires the "gltf-motion-v1" inspection profile.',
      );
    const motion: IAutoMovieExternalMotionInspection | undefined =
      props.inspection.motion;
    if (motion === undefined)
      throw new Error("External source has no inspected motion takes.");
    if (motion.interpretation !== motionInterpretationProfile)
      throw new Error(
        `External motion interpretation "${String(motion.interpretation)}" is unsupported.`,
      );
    if (props.source.path.trim().length === 0)
      throw new Error("External motion source path must be non-blank.");
    if (props.source.path !== motion.path)
      throw new Error(
        `External motion source path "${props.source.path}" does not match inspected path "${motion.path}".`,
      );
    if (
      props.source.byteLength <= 0 ||
      props.source.byteLength !== motion.byteLength
    )
      throw new Error(
        `External motion source byteLength ${props.source.byteLength} does not match inspected byteLength ${motion.byteLength}.`,
      );
    if (AutoMovieEngineSha256DigestPattern.test(props.source.digest) === false)
      throw new Error(
        `External motion source digest "${props.source.digest}" must be a lowercase SHA-256 digest.`,
      );
    const decision: IAutoMovieExternalMotionAdoptionDecision = props.decision;
    if (decision.mode !== "native" && decision.mode !== "retarget")
      throw new Error(
        `Unsupported external motion adoption mode "${String((decision as { mode: unknown }).mode)}".`,
      );
    const selected: IAutoMovieClip | undefined = motion.takes.find(
      (take: IAutoMovieClip): boolean => take.id === decision.take,
    );
    if (selected === undefined)
      throw new Error(
        `External motion take "${decision.take}" is not present in the inspected source.`,
      );
    const binding: Pick<
      IAutoMovieExternalMotionNativeHandoff,
      "sourceRig" | "mapping"
    > = validateMotionBinding({
      decision,
      take: selected,
      nodes: motion.nodes,
    });
    const source: IAutoMovieExternalMotionSource = { ...props.source };
    const take: IAutoMovieClip = cloneClip(selected);
    if (decision.mode === "native")
      return {
        source,
        mode: "native",
        take,
        handoff: { mode: "native", ...binding },
      };
    return {
      source,
      mode: "retarget",
      take,
      handoff: {
        mode: "retarget",
        ...binding,
        ...validateRetargetDecision(decision),
      },
    };
  }
}

function validateMotionBinding(
  props: IValidateMotionBindingProps,
): Pick<IAutoMovieExternalMotionNativeHandoff, "sourceRig" | "mapping"> {
  const sourceRig: IAutoMovieSkeleton = props.decision.sourceRig;
  if (sourceRig.id.trim().length === 0)
    throw new Error("External motion source rig id must be non-blank.");
  if (sourceRig.bones.length === 0)
    throw new Error("External motion source rig has no bones.");

  const sourceBones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map<
    AutoMovieHumanoidBone,
    IAutoMovieBone
  >();
  for (const bone of sourceRig.bones) {
    if (sourceBones.has(bone.bone))
      throw new Error(
        `External motion source rig duplicates bone "${bone.bone}".`,
      );
    sourceBones.set(bone.bone, bone);
  }
  if (sourceBones.has("hips") === false)
    throw new Error(
      'External motion source rig is missing required bone "hips".',
    );

  const mapping: IAutoMovieImportedNodeBoneMapping[] = props.decision.mapping;
  if (mapping.length === 0)
    throw new Error("External motion semantic mapping must not be empty.");
  const availableNodes: Map<string, IAutoMovieExternalMotionNodeInspection> =
    new Map<string, IAutoMovieExternalMotionNodeInspection>(
      props.nodes.map(
        (
          node: IAutoMovieExternalMotionNodeInspection,
        ): [string, IAutoMovieExternalMotionNodeInspection] => [node.id, node],
      ),
    );
  const nodeToBone: Map<string, AutoMovieHumanoidBone> = new Map<
    string,
    AutoMovieHumanoidBone
  >();
  const mappedBones: Set<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>();
  for (const entry of mapping) {
    if (availableNodes.has(entry.node) === false)
      throw new Error(
        `External motion mapping node "${entry.node}" is not present in the inspected source.`,
      );
    if (sourceBones.has(entry.bone) === false)
      throw new Error(
        `External motion mapping bone "${entry.bone}" is absent from source rig "${sourceRig.id}".`,
      );
    if (nodeToBone.has(entry.node))
      throw new Error(
        `External motion mapping duplicates node "${entry.node}".`,
      );
    if (mappedBones.has(entry.bone))
      throw new Error(
        `External motion mapping duplicates bone "${entry.bone}".`,
      );
    nodeToBone.set(entry.node, entry.bone);
    mappedBones.add(entry.bone);
  }
  for (const track of props.take.tracks) {
    if (track.channel.kind !== "node")
      throw new Error(
        "External motion semantic conversion supports only node tracks.",
      );
    const bone: AutoMovieHumanoidBone | undefined = nodeToBone.get(
      track.channel.node,
    );
    if (bone === undefined)
      throw new Error(
        `External motion track node "${track.channel.node}" has no explicit semantic mapping.`,
      );
    if (track.channel.path === "translation" && bone !== "hips")
      throw new Error(
        `External motion translation for node "${track.channel.node}" must map to hips.`,
      );
    if (track.channel.path === "scale" || track.channel.path === "weights")
      throw new Error(
        `External motion ${track.channel.path} channel for node "${track.channel.node}" is unsupported by humanoid motion conversion.`,
      );
  }
  for (const entry of mapping) {
    const bone: IAutoMovieBone = sourceBones.get(entry.bone)!;
    const expected: IValidateMotionBindingExpected = inspectedBoneBasis(
      availableNodes.get(entry.node)!,
      availableNodes,
      nodeToBone,
    );
    if (bone.parent !== expected.parent)
      throw new Error(
        `External motion source rig bone "${entry.bone}" parent ${JSON.stringify(bone.parent)} does not match inspected parent ${JSON.stringify(expected.parent)}.`,
      );
    assertTransformMatches(entry.bone, bone.rest, expected.rest);
  }
  return {
    sourceRig: cloneSkeleton(sourceRig),
    mapping: mapping
      .map(
        (
          entry: IAutoMovieImportedNodeBoneMapping,
        ): IAutoMovieImportedNodeBoneMapping => ({ ...entry }),
      )
      .sort(
        (
          left: IAutoMovieImportedNodeBoneMapping,
          right: IAutoMovieImportedNodeBoneMapping,
        ): number =>
          AutoMovieEngineText.compareCodeUnits(left.node, right.node),
      ),
  };
}

/*
 * The parent and rest a mapped node implies: walk to the nearest mapped
 * ancestor, then fold every unmapped helper's TRS into the node's own, nearest
 * helper first. A node without a mapped ancestor keeps its local TRS.
 */
function inspectedBoneBasis(
  node: IAutoMovieExternalMotionNodeInspection,
  nodes: Map<string, IAutoMovieExternalMotionNodeInspection>,
  nodeToBone: Map<string, AutoMovieHumanoidBone>,
): IInspectedBoneBasisResult {
  const helpers: IAutoMovieExternalMotionNodeInspection[] = [];

  // An inspector's hierarchy is an acyclic forest, so the walk meets each
  // ancestor once and ends after at most every node; an inspection whose
  // parents loop through unmapped helpers is refused instead of circled.
  const walked: Set<string> = new Set<string>([node.id]);
  let parentId: string | null = node.parent;
  while (parentId !== null) {
    if (walked.has(parentId))
      throw new Error(
        `External motion node "${node.id}" has a parent cycle through "${parentId}".`,
      );
    walked.add(parentId);
    const mappedParent: AutoMovieHumanoidBone | undefined =
      nodeToBone.get(parentId);
    if (mappedParent !== undefined) {
      let rest: IAutoMovieTransform = node.transform;
      for (const helper of helpers)
        rest = composeLocalTransform(helper.transform, rest);
      return { parent: mappedParent, rest };
    }
    const parent: IAutoMovieExternalMotionNodeInspection = nodes.get(parentId)!;
    helpers.push(parent);
    parentId = parent.parent;
  }
  return { parent: null, rest: node.transform };
}

function assertTransformMatches(
  bone: AutoMovieHumanoidBone,
  actual: IAutoMovieTransform,
  expected: IAutoMovieTransform,
): void {
  const components: Array<[string, number, number]> = [
    ["translation.x", actual.translation.x, expected.translation.x],
    ["translation.y", actual.translation.y, expected.translation.y],
    ["translation.z", actual.translation.z, expected.translation.z],
    ["rotation.x", actual.rotation.x, expected.rotation.x],
    ["rotation.y", actual.rotation.y, expected.rotation.y],
    ["rotation.z", actual.rotation.z, expected.rotation.z],
    ["rotation.w", actual.rotation.w, expected.rotation.w],
    ["scale.x", actual.scale.x, expected.scale.x],
    ["scale.y", actual.scale.y, expected.scale.y],
    ["scale.z", actual.scale.z, expected.scale.z],
  ];
  for (const [path, value, inspected] of components)
    if (value !== inspected)
      throw new Error(
        `External motion source rig bone "${bone}" rest ${path} ${value} does not match inspected value ${inspected}.`,
      );
}

function validateRetargetDecision(
  decision: IAutoMovieExternalMotionRetargetDecision,
): Pick<
  IAutoMovieExternalMotionRetargetHandoff,
  "target" | "translationScale"
> {
  if (decision.target.trim().length === 0)
    throw new Error("External motion target identity must be non-blank.");
  if (decision.translationScale <= 0)
    throw new Error(
      `External motion translationScale must be positive, but was ${decision.translationScale}.`,
    );
  return {
    target: decision.target,
    translationScale: decision.translationScale,
  };
}

function cloneClip(clip: IAutoMovieClip): IAutoMovieClip {
  return {
    ...clip,
    tracks: clip.tracks.map(
      (track: IAutoMovieTrack): IAutoMovieTrack => ({
        ...track,
        channel: { ...track.channel },
        times: [...track.times],
        values: [...track.values],
      }),
    ),
  };
}

function cloneSkeleton(skeleton: IAutoMovieSkeleton): IAutoMovieSkeleton {
  return {
    id: skeleton.id,
    bones: skeleton.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone => ({
        ...bone,
        ...(bone.axes === undefined
          ? {}
          : {
              axes: {
                ...bone.axes,
                flexion: { ...bone.axes.flexion },
                abduction: { ...bone.axes.abduction },
                twist: { ...bone.axes.twist },
              },
            }),
        rest: {
          translation: { ...bone.rest.translation },
          rotation: { ...bone.rest.rotation },
          scale: { ...bone.rest.scale },
        },
        constraint:
          bone.constraint === null
            ? null
            : {
                ...bone.constraint,
                ...(bone.constraint.swingTwist === undefined ||
                bone.constraint.swingTwist === null
                  ? {}
                  : {
                      swingTwist: {
                        ...bone.constraint.swingTwist,
                        twist: { ...bone.constraint.swingTwist.twist },
                      },
                    }),
                flexion:
                  bone.constraint.flexion === null
                    ? null
                    : { ...bone.constraint.flexion },
                abduction:
                  bone.constraint.abduction === null
                    ? null
                    : { ...bone.constraint.abduction },
                twist:
                  bone.constraint.twist === null
                    ? null
                    : { ...bone.constraint.twist },
              },
      }),
    ),
  };
}

interface IValidateMotionBindingProps {
  decision: IAutoMovieExternalMotionAdoptionDecision;
  take: IAutoMovieClip;
  nodes: IAutoMovieExternalMotionNodeInspection[];
}

interface IValidateMotionBindingExpected {
  parent: AutoMovieHumanoidBone | null;
  rest: IAutoMovieTransform;
}

interface IInspectedBoneBasisResult {
  parent: AutoMovieHumanoidBone | null;
  rest: IAutoMovieTransform;
}
