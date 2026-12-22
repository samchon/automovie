import { createHash } from "node:crypto";

/**
 * Digest plain data by its values alone, as the compiler's content digest does.
 *
 * `v8.serialize` does not serve: its bytes tell an integer the engine holds as
 * a small integer from the same one held as a double, and optimization of the
 * code that made the value changes which of the two it holds.
 */
export function digestTestContent(value: unknown): string {
  const tokens: string[] = [];
  function write(item: unknown): void {
    if (item === null || typeof item !== "object") {
      const text: string = Object.is(item, -0) ? "-0" : String(item);
      tokens.push(typeof item, String(text.length), text);
    } else if (ArrayBuffer.isView(item)) {
      const bytes: Buffer = Buffer.from(item.buffer, item.byteOffset, item.byteLength);
      tokens.push(item.constructor.name, String(bytes.length), bytes.toString("base64"));
    } else if (Array.isArray(item)) {
      tokens.push("Array", String(item.length));
      for (const entry of item) write(entry);
    } else if (item instanceof Map) {
      tokens.push("Map", String(item.size));
      for (const [key, entry] of item) {
        write(key);
        write(entry);
      }
    } else {
      const entries: [string, unknown][] = Object.entries(item);
      tokens.push("Object", String(entries.length));
      for (const [key, entry] of entries) {
        write(key);
        write(entry);
      }
    }
  }
  write(value);
  return "sha256:" + createHash("sha256").update(tokens.join(" ")).digest("hex");
}
