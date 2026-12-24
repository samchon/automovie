import type {
  IAutoMovieExportFile,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { object } from "../../gltf/properties/object";
import { optionalArray } from "../../gltf/properties/optionalArray";
import type { IDeliveryDocument } from "./IDeliveryDocument";
import { at } from "./at";
import { integer } from "./integer";

export function resources(
  document: IDeliveryDocument,
  json: Record<string, unknown>,
  bytes: Uint8Array,
  files?: readonly IAutoMovieExportFile[],
): Resource[] {
  const result: Resource[] = [];
  const path: string[] = [document.entryId];
  const lights = object(
    object(json.extensions ?? {}, "extensions").KHR_lights_punctual ?? {},
    "lights",
  );
  const dynamic: Set<string> = new Set();
  for (const clip of document.clips) if (clip.snapshot)
    for (const { outputs } of clip.tracks)
      for (const { address } of outputs) dynamic.add(address);
  function table(
    type: Resource["type"],
    property: string,
    rows: unknown,
    limit?: number,
  ): void {
    const list: unknown[] = optionalArray(rows, property);
    if (limit !== undefined && list.length < limit)
      throw new Error("Missing static " + property);
    for (let i: number = 0; i < (limit ?? list.length); ++i) {
      const address: string = `/${property}/${i}`;
      const value: Record<string, unknown> = structuredClone(
        object(list[i], address),
      );
      for (const key of dynamic) {
        if (!key.startsWith(address + "/")) continue;
        const tail: string = key.slice(address.length);
        const split: number = tail.lastIndexOf("/");
        const parent = split === 0
          ? value
          : object(at(value, tail.slice(0, split)), address);
        delete parent[tail.slice(split + 1)];
      }
      result.push({
        type,
        path: [...path, property, String(i)],
        property: "record",
        value: JSON.stringify(value),
      });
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
    result.push({
      type: "geometry",
      path: [...path, "bufferViews", String(i)],
      property: "bytes",
      value: bytes.subarray(begin, end),
    });
  }
  table("skin", "skins", json.skins);
  table("camera", "cameras", json.cameras);
  table("light", "extensions/KHR_lights_punctual/lights", lights.lights);
  table("material", "materials", json.materials);
  table("texture", "textures", json.textures);
  table("texture", "samplers", json.samplers);
  for (const [i, item] of optionalArray(json.images, "images").entries()) {
    const image = object(item, "image");
    if (typeof image.mimeType !== "string")
      throw new Error("Missing image type.");
    let payload: Uint8Array | undefined;
    if (!files && image.bytes instanceof Uint8Array) payload = image.bytes;
    else if (typeof image.uri === "string")
      payload = files?.find((file) => file.name === image.uri)?.bytes;
    else {
      const view = object(views[integer(image.bufferView)], "image view");
      const begin = integer(view.byteOffset);
      const end = begin + integer(view.byteLength);
      if (end > bytes.length) throw new Error("Truncated image.");
      payload = bytes.subarray(begin, end);
    }
    if (!payload?.byteLength) throw new Error("Missing image bytes.");
    result.push({
      type: "image",
      path: [...path, "images", String(i)],
      property: "bytes",
      value: payload,
    });
    result.push({
      type: "image",
      path: [...path, "images", String(i)],
      property: "mimeType",
      value: image.mimeType,
    });
  }
  return result;
}

type Resource = IAutoMovieFilmDeliveryPlan.IResource;
