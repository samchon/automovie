import type { IAutoMovieTrack } from "@automovie/interface";

import { CHANNEL_SHAPES } from "./CHANNEL_SHAPES";
import type { IChannelFault } from "./IChannelFault";
import type { IChannelField } from "./IChannelField";
import type { IChannelTarget } from "./IChannelTarget";
import { splitPointer } from "./splitPointer";

/**
 * Find the value that a track moves in a record, once before it plays.
 *
 * The address is a JSON pointer whose keys are walked through the fields of the record.
 * A member of a list goes by its `id`.
 *
 * @param record The record at rest.
 * @param field What the record is.
 * @see https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_animation_pointer
 */
export function resolveChannel(
  record: object,
  field: IChannelField,
  { channel, interpolation }: Pick<IAutoMovieTrack, "channel" | "interpolation">,
): IChannelTarget | IChannelFault {
  const address: IChannelFault = {
    type: "address",
    reason: "addresses no value of this record",
  };
  const keys: readonly string[] | null = channel.kind === "pointer"
    ? splitPointer(channel.pointer)
    : null;
  if (!keys || channel.kind !== "pointer") return address;
  const path: (string | number)[] = [];
  let member: string | null = null;
  let at: IChannelField = field;
  let node: unknown = record;
  for (const [i, key] of keys.entries()) {
    if (at.type === "members") {
      const members = node as readonly { readonly id: string }[];
      const index: number = members.findIndex(({ id }) => id === key);
      if (index < 0)
        return { type: "missing", member: key, reason: `addresses "${key}", which is missing` };
      member = key;
      path.push(index);
      node = members[index];
      at = at.item;
      continue;
    }
    if (at.type !== "record" && at.type !== "variants") return address;
    let fields: IChannelField.Fields | undefined;
    if (at.type === "record") fields = at.fields;
    else {
      const { type: kind } = node as { readonly type: string };
      fields = Object.hasOwn(at.variants, kind) ? at.variants[kind] : undefined;
      if (
        !(fields && Object.hasOwn(fields, key)) &&
        Object.values(at.variants).some((other) => Object.hasOwn(other, key))
      )
        return { type: "other", member: member ?? "", key, kind, reason: `addresses "${key}", which the kind ${kind} lacks` };
    }
    const next: IChannelField | undefined = fields && Object.hasOwn(fields, key)
      ? fields[key]
      : undefined;
    if (!next) return address;
    if (next.type === "held")
      return { type: "held", key, reason: `addresses "${key}", which is ${next.kind} and stays as it is while it plays` };
    if (next.type === "value") {
      if (i < keys.length - 1) return address;
      const own: readonly string[] = next.at ?? [key];
      if (
        own.slice(0, -1).some((step) => (node = inside(node, step)) === undefined)
      )
        return absent(key);
      const shape = CHANNEL_SHAPES[next.value];
      if (channel.valueType !== shape)
        return { type: "shape", key, reason: `addresses "${key}", whose samples are ${shape} and not ${channel.valueType}` };
      if (next.value === "flag" && interpolation !== "step")
        return { type: "shape", key, reason: `addresses "${key}", which changes in steps` };
      return {
        type: "target",
        key,
        member,
        path: [...path, ...own],
        field: next,
      };
    }
    node = inside(node, key);
    if (node === undefined) return absent(key);
    path.push(key);
    at = next;
  }
  return address;
}

function absent(key: string): IChannelFault {
  return {
    type: "absent",
    key,
    reason: `addresses "${key}", which this record does not state`,
  };
}

/** A field of a record, or `undefined` where nothing is stated. */
function inside(node: unknown, key: string): unknown {
  return (node as Readonly<Record<string, unknown>>)[key] ?? undefined;
}
