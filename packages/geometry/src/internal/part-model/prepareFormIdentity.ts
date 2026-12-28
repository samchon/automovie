/**
 * Give bound shapes and drawing forms equal keys by content for one assembly.
 * Each node names only its immediate children. A shared outline therefore
 * costs one traversal, regardless of the number of rows that mention it.
 *
 * Field order has no meaning for these records. Array order, buffer kind,
 * signed zero and absent fields do. Names are length-delimited by JSON and
 * each child is a scalar or a local integer, so no digest decides equality.
 */
export function prepareFormIdentity(): (form: object) => number {
  const objects = new Map<object, number>();
  const keys = new Map<string, number>();
  return identify;

  function identify(form: object): number {
    const known = objects.get(form);
    if (known !== undefined) return known;
    let key: string;
    if (Array.isArray(form)) {
      const children = new Array<string>(form.length);
      for (let i = 0; i < form.length; ++i) children[i] = token(form[i]);
      key = "[" + children.join(",");
    } else if (ArrayBuffer.isView(form)) {
      const bytes = new Uint8Array(form.buffer, form.byteOffset, form.byteLength);
      key = form.constructor.name + ":" + bytes.join(",");
    } else {
      const record = form as Readonly<Record<string, unknown>>;
      key = "{" + Object.keys(record).sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map((name) =>
        JSON.stringify(name) + ":" + token(record[name])).join(",");
    }
    let id = keys.get(key);
    if (id === undefined) {
      id = keys.size;
      keys.set(key, id);
    }
    objects.set(form, id);
    return id;
  }

  function token(value: unknown): string {
    if (value !== null && typeof value === "object") return "#" + identify(value);
    if (typeof value === "string") return JSON.stringify(value);
    if (Object.is(value, -0)) return "-0";
    return String(value);
  }
}
