import { object } from "../../gltf/properties/object";
import { integer } from "./integer";

export function at(root: unknown, path: string): unknown {
  let value: unknown = root;
  for (const part of path.slice(1).split("/"))
    value =
      Array.isArray(value) ? value[integer(Number(part))] : object(value, path)[part];
  return value;
}
