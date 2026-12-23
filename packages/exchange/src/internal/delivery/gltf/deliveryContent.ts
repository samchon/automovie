import type { IAutoMovieExportFile, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IAccessorSource } from "../../gltf/accessor/IAccessorSource";
import { readAccessor } from "../../gltf/accessor/readAccessor";
import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { object } from "../../gltf/properties/object";
import { optionalArray } from "../../gltf/properties/optionalArray";
import type { IDeliveryDocument } from "./IDeliveryDocument";

import { at } from "./at";
import { integer } from "./integer";
import { resources } from "./resources";

type Binding = IAutoMovieFilmDeliveryPlan.IBinding;
type Channel = IAutoMovieFilmDeliveryPlan.IChannel;

/** Reopen the actual container and resident sidecars without querying the producer. */
export function deliveryContent(
  files: readonly IAutoMovieExportFile[],
  document: IDeliveryDocument,
): IAutoMovieFilmDeliveryPlan.IContent {
  const parsed: IParsedContainer = readGltfContainer(files[0]!.bytes);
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
        if (!row.every((v): v is number => typeof v === "number"))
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
      const times: number[] = samples(source, integer(sampler.input), "SCALAR");
      const property: unknown = target.path;
      const address: string | undefined = property === "pointer"
        ? pointer(object(object(target.extensions, "extensions").KHR_animation_pointer, "pointer").pointer)
        : undefined;
      const type = property === "rotation" ? "VEC4" :
        property === "translation" || property === "scale" || address?.endsWith("/color") ? "VEC3" : "SCALAR";
      const flat: number[] = samples(source, integer(sampler.output), type);
      const width: number = flat.length / times.length;
      if (!Number.isSafeInteger(width) || width <= 0) throw new Error("Invalid output width.");
      const values: number[][] = times.map((_: number, row: number): number[] => flat.slice(row * width, (row + 1) * width));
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

/** Reads what the producer must have stored, a float accessor of one shape. */
function samples(source: IAccessorSource, index: number, type: string): number[] {
  const accessor: Record<string, unknown> = object(source.accessors[index], "accessor");
  if (accessor.componentType !== 5126 || accessor.type !== type || accessor.bufferView === undefined)
    throw new Error(`Animation accessor ${index} must be a stored float ${type} accessor.`);
  return Array.from(readAccessor(source, index));
}

function pointer(value: unknown): `/${string}` {
  if (typeof value !== "string" || !value.startsWith("/")) throw new Error("Invalid animation pointer.");
  return `/${value.slice(1)}`;
}
