import * as fs from "node:fs/promises";

/** Buffer size threshold for flushing streamed JSON chunks to disk. */
const FLUSH_BYTES: number = 65_536;

/**
 * Write a JSON document with two-space indentation, falling back to compact
 * JSON and then buffered UTF-8 streaming if the serialized text exceeds V8's
 * string length limit.
 */
export async function writeRenderReportJson(
  file: string,
  value: unknown,
): Promise<void> {
  try {
    await fs.writeFile(file, JSON.stringify(value, null, 2) + "\n");
    return;
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error;
  }
  try {
    await fs.writeFile(file, JSON.stringify(value) + "\n");
    return;
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error;
  }
  await streamCompactJson(file, value);
}

/**
 * Stream compact JSON directly to a file handle without constructing a
 * monolithic string or byte buffer in memory.
 */
async function streamCompactJson(file: string, value: unknown): Promise<void> {
  const handle: fs.FileHandle = await fs.open(file, "w");
  const buffer: string[] = [];
  let pendingBytes: number = 0;

  async function flush(): Promise<void> {
    if (buffer.length === 0) return;
    await handle.write(buffer.join(""), undefined, "utf8");
    buffer.length = 0;
    pendingBytes = 0;
  }

  async function push(text: string): Promise<void> {
    buffer.push(text);
    pendingBytes += text.length;
    if (pendingBytes >= FLUSH_BYTES) await flush();
  }

  async function write(current: unknown): Promise<void> {
    const resolved: unknown =
      current !== null &&
      typeof current === "object" &&
      "toJSON" in current &&
      typeof (current as { toJSON?: unknown }).toJSON === "function"
        ? (current as { toJSON: () => unknown }).toJSON()
        : current;
    if (resolved === null) {
      await push("null");
      return;
    }
    if (typeof resolved !== "object") {
      const encoded: string | undefined = JSON.stringify(resolved);
      await push(encoded === undefined ? "null" : encoded);
      return;
    }
    if (Array.isArray(resolved)) {
      await push("[");
      for (let index: number = 0; index < resolved.length; ++index) {
        if (index > 0) await push(",");
        await write(resolved[index]);
      }
      await push("]");
      return;
    }
    await push("{");
    let first: boolean = true;
    for (const [key, entry] of Object.entries(
      resolved as Record<string, unknown>,
    )) {
      if (
        entry === undefined ||
        typeof entry === "function" ||
        typeof entry === "symbol"
      )
        continue;
      if (!first) await push(",");
      first = false;
      await push(`${JSON.stringify(key)}:`);
      await write(entry);
    }
    await push("}");
  }

  try {
    await write(value);
    await push("\n");
    await flush();
  } finally {
    await handle.close();
  }
}
