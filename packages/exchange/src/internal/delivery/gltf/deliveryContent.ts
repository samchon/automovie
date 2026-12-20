import type { IAutoMovieExportFile, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IAccessorSource } from "../../gltf/accessor/IAccessorSource";
import { readMotionAccessor } from "../../gltf/accessor/readMotionAccessor";
import { object } from "../../gltf/properties/object";
import { optionalArray } from "../../gltf/properties/optionalArray";
import { readGltfMotionContainer } from "../../motion-import/gltf/readGltfMotionContainer";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import type { IGltfAsset } from "./IGltfAsset";
import { writeGltfStreams } from "./writeGltfStreams";

type Resource = IAutoMovieFilmDeliveryPlan.IResource;
type Binding = IAutoMovieFilmDeliveryPlan.IBinding;
type Channel = IAutoMovieFilmDeliveryPlan.IChannel;

/** Capture the destination graph and its static streams before adding animation. */
export function staticResources(asset: IGltfAsset, document: IDeliveryDocument): Resource[] {
  const bytes: Uint8Array = new Uint8Array(asset.buffer.length);
  writeGltfStreams(bytes, asset.buffer.streams);
  return resources(document, {
    scenes: [{ nodes: asset.roots.length ? asset.roots : undefined }],
    nodes: asset.nodes, skins: asset.skins, cameras: asset.cameras,
    meshes: asset.meshes.map((primitives) => ({ primitives })),
    materials: asset.materials, samplers: asset.samplers, textures: asset.textures,
    extensions: { KHR_lights_punctual: { lights: asset.lights } },
    accessors: asset.buffer.accessors, bufferViews: asset.buffer.views,
    images: asset.images,
  }, bytes);
}

/** Reopen the actual container and resident sidecars without querying the producer. */
export function deliveryContent(
  files: readonly IAutoMovieExportFile[],
  document: IDeliveryDocument,
): IAutoMovieFilmDeliveryPlan.IContent {
  const parsed: ReturnType<typeof readGltfMotionContainer> = readGltfMotionContainer(files[0]!.bytes);
  const json: Record<string, unknown> = object(parsed.json, "scene");
  const binary: Uint8Array = parsed.bin ?? files.find((file) => file.name === "scene.bin")?.bytes ?? new Uint8Array();
  const source: IAccessorSource = {
    accessors: optionalArray(json.accessors, "accessors"),
    bufferViews: optionalArray(json.bufferViews, "bufferViews"),
    payloads: [binary],
  };
  const animations: unknown[] = optionalArray(json.animations, "animations");
  const channels: Channel[] = [];
  let index: number = 0;
  for (const clip of document.clips) {
    const animation = clip.snapshot ? undefined : object(animations[index++], "animation");
    if (animation && animation.name !== clip.name) throw new Error("Unexpected animation name.");
    const encoded: unknown[] = optionalArray(animation?.channels, "channels");
    const samplers: unknown[] = optionalArray(animation?.samplers, "samplers");
    let slot: number = 0;
    for (const binding of clip.bindings) {
      read(binding);
      if (binding.type === "pointer" && binding.pointer.endsWith("/spot/outerConeAngle"))
        read({ ...binding, pointer: pointer(binding.pointer.replace(/outerConeAngle$/, "innerConeAngle")) });
    }
    if (slot !== encoded.length) throw new Error("Unexpected animation channel.");

    function read(binding: Binding): void {
      const { entryId, path } = binding;
      if (clip.snapshot) {
        const address: string = binding.type === "node"
          ? `/nodes/${binding.node}/${binding.property}` : binding.pointer;
        const value: unknown = at(json, address);
        const row: unknown[] = Array.isArray(value) ? value : [value];
        if (!row.every((v): v is number => typeof v === "number" && Number.isFinite(v)))
          throw new Error("Missing snapshot target " + address);
        channels.push({ ...binding, times: [0], values: [row], interpolation: "STEP" });
        return;
      }
      const item = object(encoded[slot++], "channel");
      const target = object(item.target, "target");
      const sampler = object(samplers[integer(item.sampler)], "sampler");
      const { interpolation } = sampler;
      if (interpolation !== "STEP" && interpolation !== "LINEAR" && interpolation !== "CUBICSPLINE")
        throw new Error("Unknown glTF interpolation.");
      const times: number[] = readMotionAccessor(source, integer(sampler.input), "SCALAR", "input");
      const property: unknown = target.path;
      const address: string | undefined = property === "pointer"
        ? pointer(object(object(target.extensions, "extensions").KHR_animation_pointer, "pointer").pointer)
        : undefined;
      const type = property === "rotation" ? "VEC4" :
        property === "translation" || property === "scale" || address?.endsWith("/color") ? "VEC3" : "SCALAR";
      const data: number[] = readMotionAccessor(source, integer(sampler.output), type, "output");
      const width: number = data.length / times.length;
      if (!Number.isSafeInteger(width) || width <= 0) throw new Error("Invalid output width.");
      const values: number[][] = times.map((_, i) => data.slice(i * width, (i + 1) * width));
      const stream = { entryId, path, times, values };
      if (address !== undefined && target.node === undefined)
        channels.push({ ...stream, interpolation, type: "pointer", pointer: pointer(address) });
      else if (property === "weights" || property === "scale" || property === "rotation" || property === "translation")
        channels.push({ ...stream, interpolation, type: "node", node: integer(target.node), property });
      else throw new Error("Invalid glTF animation destination.");
    }
  }
  if (index !== animations.length) throw new Error("Unexpected animation.");
  return { channels, resources: resources(document, json, binary, files) };
}

function integer(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw new Error("Invalid glTF index or range.");
  return value;
}

function pointer(value: unknown): `/${string}` {
  if (typeof value !== "string" || !value.startsWith("/")) throw new Error("Invalid animation pointer.");
  return `/${value.slice(1)}`;
}

function at(root: unknown, path: string): unknown {
  let value: unknown = root;
  for (const part of path.slice(1).split("/"))
    value = Array.isArray(value) ? value[integer(Number(part))] : object(value, path)[part];
  return value;
}

function resources(document: IDeliveryDocument, json: Record<string, unknown>, bytes: Uint8Array, files?: readonly IAutoMovieExportFile[]): Resource[] {
  const result: Resource[] = [];
  const path: string[] = [document.entryId];
  const lights = object(object(json.extensions ?? {}, "extensions").KHR_lights_punctual ?? {}, "lights");
  const dynamic: Set<string> = new Set();
  for (const clip of document.clips) if (clip.snapshot)
    for (const binding of clip.bindings) {
      const address: string = binding.type === "node" ? `/nodes/${binding.node}/${binding.property}` : binding.pointer;
      dynamic.add(address);
      if (address.endsWith("/spot/outerConeAngle")) dynamic.add(address.replace(/outerConeAngle$/, "innerConeAngle"));
    }
  function table(type: Resource["type"], property: string, rows: unknown, limit?: number): void {
    const list: unknown[] = optionalArray(rows, property);
    if (limit !== undefined && list.length < limit) throw new Error("Missing static " + property);
    for (let i: number = 0; i < (limit ?? list.length); ++i) {
      const address: string = `/${property}/${i}`;
      const value: Record<string, unknown> = structuredClone(object(list[i], address));
      for (const key of dynamic) {
        if (!key.startsWith(address + "/")) continue;
        const tail: string = key.slice(address.length);
        const split: number = tail.lastIndexOf("/");
        const parent = split === 0 ? value : object(at(value, tail.slice(0, split)), address);
        delete parent[tail.slice(split + 1)];
      }
      result.push({ type, path: [...path, property, String(i)], property: "record", value: JSON.stringify(value) });
    }
  }
  table("node", "scenes", json.scenes);
  table("node", "nodes", json.nodes);
  table("geometry", "meshes", json.meshes);
  table("geometry", "accessors", json.accessors, document.accessors);
  table("geometry", "bufferViews", json.bufferViews, document.views);
  const views: unknown[] = optionalArray(json.bufferViews, "bufferViews");
  for (let i: number = 0; i < document.views; ++i) {
    const view = object(views[i], "view");
    const begin = integer(view.byteOffset);
    const end = begin + integer(view.byteLength);
    if (end > bytes.length) throw new Error("Truncated static buffer view.");
    result.push({ type: "geometry", path: [...path, "bufferViews", String(i)], property: "bytes", value: bytes.subarray(begin, end) });
  }
  table("skin", "skins", json.skins);
  table("camera", "cameras", json.cameras);
  table("light", "extensions/KHR_lights_punctual/lights", lights.lights);
  table("material", "materials", json.materials);
  table("texture", "textures", json.textures);
  table("texture", "samplers", json.samplers);
  for (const [i, item] of optionalArray(json.images, "images").entries()) {
    const image = object(item, "image");
    if (typeof image.mimeType !== "string") throw new Error("Missing image type.");
    let payload: Uint8Array | undefined;
    if (!files && image.bytes instanceof Uint8Array) payload = image.bytes;
    else if (typeof image.uri === "string") payload = files?.find((file) => file.name === image.uri)?.bytes;
    else {
      const view = object(views[integer(image.bufferView)], "image view");
      const begin = integer(view.byteOffset);
      const end = begin + integer(view.byteLength);
      if (end > bytes.length) throw new Error("Truncated image.");
      payload = bytes.subarray(begin, end);
    }
    if (!payload?.byteLength) throw new Error("Missing image bytes.");
    result.push({ type: "image", path: [...path, "images", String(i)], property: "bytes", value: payload });
    result.push({ type: "image", path: [...path, "images", String(i)], property: "mimeType", value: image.mimeType });
  }
  return result;
}
