import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../internal/skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { PREPARED_SKIN_PRODUCER } from "../../internal/skin-rig/archive/PREPARED_SKIN_PRODUCER";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";
import { tellHumanSkinStage } from "./tellHumanSkinStage";

/**
 * Load a prepared human skin archive from the local CLI host for capture and
 * inspection pages.
 *
 * The lookup keys the archive by the pre-realization spec content, so a warm
 * hit runs no construction, realization or preparation at all. On a miss or
 * invalid stored payload the host's preparation child rebuilds and publishes
 * the archive outside Chromium. Missing or failed preparation reports an error
 * without building a fallback skin in the page.
 *
 * The host hears each stage, and at last whether the archive was a `hit` or
 * `prepared: host`.
 */
export async function loadHumanCaptureSkin(
  spec: AutoMovieHumanPreparedSkin.IPrepareSpec,
  { entry }: {
    /** Preparation entry module path, relative to the production root. */
    entry: string;
  },
  host: IHumanCaptureSkinHost = globalThis,
): Promise<IAutoMovieHumanPreparedSkin> {
  // Capture the host's JSON representation before any await so the archive key
  // and preparation request carry identical values.
  const wire: AutoMovieHumanPreparedSkin.IPrepareSpec = JSON.parse(
    JSON.stringify(spec),
  ) as AutoMovieHumanPreparedSkin.IPrepareSpec;
  if (host.location?.hostname !== "127.0.0.1")
    throw new Error("Prepared human skin requires the local capture host (127.0.0.1).");
  // The last phase remains visible if a page times out before the final report.
  function phase(name: string): void {
    tellHumanSkinStage(wire.revision, name, undefined, host);
  }
  phase("hash");
  const identity: string = AutoMovieHumanPreparedSkin.specIdentity(wire);
  const store: string = `/__automovie/archive/${PREPARED_SKIN_PRODUCER}`;
  const url: string = `${store}/${identity.slice(7)}`;
  let status: string = "unavailable";
  /** Read the archive when the store holds it; "absent" when it never can. */
  async function download(expected?: number): Promise<Uint8Array | "absent"> {
    const response: Response = await host.fetch(url, { cache: "no-store" });
    if (response.status === 204) {
      if (response.headers.get("X-AutoMovie-Archive-Refusal") === "size")
        status = "invalid stored size";
      return "absent";
    }
    if (
      !response.ok ||
      response.headers.get("Content-Type") !== "application/octet-stream"
    ) {
      await response.body?.cancel();
      throw new Error(`Invalid prepared skin download response: HTTP ${response.status}`);
    }
    const length: number = Number(response.headers.get("Content-Length"));
    if (!Number.isSafeInteger(length) || length <= 0 || length > HUMAN_SKIN_ARCHIVE_LIMIT ||
        (expected !== undefined && expected !== length)) {
      await response.body?.cancel();
      throw new Error("Invalid prepared skin download size");
    }
    if (!response.body) throw new Error("Missing prepared skin download");
    const bytes = new Uint8Array(length);
    const reader = response.body.getReader();
    let offset = 0;
    try {
      for (;;) {
        const part = await reader.read();
        if (part.done) break;
        if (part.value.length > length - offset)
          throw new Error("Prepared skin download exceeds its stated size");
        bytes.set(part.value, offset);
        offset += part.value.length;
      }
      if (offset !== length) throw new Error("Prepared skin download is incomplete");
      return bytes;
    } catch (error) {
      await reader.cancel().catch((): void => undefined);
      throw error;
    } finally {
      reader.releaseLock();
    }
  }
  let replaceCorrupt: boolean = false;
  phase("lookup");
  const existing = await download();
  if (existing !== "absent") {
    phase("decode");
    let restored: IAutoMovieHumanPreparedSkin | undefined;
    try {
      restored = AutoMovieHumanPreparedSkin.decode(existing, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
    } catch (error) {
      replaceCorrupt = true;
      status = `read failed: ${String(error)}`;
    }
    if (restored) {
      phase("hit");
      return restored;
    }
  }
  // A miss asks the host to prepare outside Chromium. The child rebuilds the
  // realized inputs from the spec, verifies its own identity and publishes
  // the archive before the response; failure is reported without in-page build.
  try {
    phase("prepare-host");
    const asked: Response = await host.fetch(
      `${store}/prepare`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: host.__automovieMotionProgress ? "application/json-seq" : "application/json",
        },
        body: JSON.stringify({
          identity,
          subject: wire.revision,
          entry,
          spec: wire,
          ...(replaceCorrupt ? { replace: true } : {}),
        }),
      },
    );
    if (asked.ok) {
      const type = asked.headers.get("Content-Type")?.split(";")[0]?.trim();
      if (type !== "application/json-seq" && type !== "application/json") {
        await asked.body?.cancel();
        throw new Error("Invalid preparation response type.");
      }
      const report = type === "application/json-seq"
        ? await readPreparationStages(asked, identity, phase)
        : readResult(await asked.json(), identity);
      const found = await download(report.bytes);
      if (found !== "absent") {
        phase("decode");
        const restored = AutoMovieHumanPreparedSkin.decode(found, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
        phase(report.source === "hit" ? "hit" : "prepared: host");
        return restored;
      }
      status = "host prepared nothing readable";
    } else status = await readRefusal(asked);
  } catch (error) {
    status = `host prepare failed: ${String(error)}`;
  }
  throw new Error(
    `Prepared human skin unavailable for ${wire.revision} (${identity}): ${status}`,
  );
}

/**
 * Read complete stage records before requesting the next chunk. A failed
 * preparation must never admit a previous archive for the same identity.
 *
 * @reference [RFC 7464](https://www.rfc-editor.org/rfc/rfc7464#section-2.2) frames each compact JSON text with RS and LF.
 */
async function readPreparationStages(
  response: Response,
  identity: string,
  phase: (name: string) => void,
): Promise<ReturnType<typeof readResult>> {
  const invocation: string | null = response.headers.get("X-AutoMovie-Invocation");
  if (!invocation || response.body === null) {
    await response.body?.cancel();
    throw new Error("Missing preparation invocation.");
  }
  const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
  const decoder: TextDecoder = new TextDecoder("utf-8", { fatal: true });
  const pending: string[] = [];
  let length = 0;
  let complete: ReturnType<typeof readResult> | undefined;
  try {
    for (;;) {
      const next: ReadableStreamReadResult<Uint8Array> = await reader.read();
      if (next.done) break;
      let start = 0;
      while (start < next.value.length) {
        const end = next.value.indexOf(10, start);
        const bytes = next.value.subarray(start, end < 0 ? next.value.length : end);
        length += bytes.length;
        if (length > HUMAN_SKIN_ARCHIVE_LIMIT) throw new Error("Preparation record exceeds the archive budget.");
        pending.push(decoder.decode(bytes, { stream: end < 0 }));
        if (end < 0) break;
        const line = pending.join("");
        pending.length = 0;
        length = 0;
        start = end + 1;
        if (complete) throw new Error("Preparation reported after the result.");
        if (!line.startsWith("\x1e")) throw new Error("Invalid preparation record.");
        const event: unknown = JSON.parse(line.slice(1));
        if (typeof event !== "object" || event === null ||
            !("invocation" in event) || event.invocation !== invocation)
          throw new Error("Mismatched preparation invocation.");
        if (!("type" in event)) throw new Error("Missing preparation record type.");
        if (event.type === "stage" && "stage" in event && typeof event.stage === "string" && event.stage) {
          phase(event.stage);
          continue;
        }
        if (event.type !== "result" || !("success" in event))
          throw new Error("Invalid preparation record.");
        if (event.success === false && "status" in event && typeof event.status === "number" &&
            "stage" in event && typeof event.stage === "string" &&
            "error" in event && typeof event.error === "string")
          throw new Error(`host refused: HTTP ${event.status}, its ${event.stage} failed: ${event.error}`);
        complete = readResult(event, identity);
        if (complete.source !== "prepared")
          throw new Error("Invalid preparation result.");
      }
    }
    if (length || !complete) throw new Error("Preparation report is incomplete.");
    return complete;
  } catch (error) {
    await reader.cancel().catch((): void => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

/** Both transports identify the archive before another lookup can read it. */
function readResult(value: unknown, identity: string): { source: "hit" | "prepared"; bytes?: number } {
  if (typeof value !== "object" || value === null ||
      ("success" in value && value.success !== true) ||
      !("identity" in value) || value.identity !== identity ||
      !("source" in value) || (value.source !== "hit" && value.source !== "prepared"))
    throw new Error("Invalid preparation result.");
  if (!("bytes" in value)) return { source: value.source };
  if (typeof value.bytes !== "number" || !Number.isSafeInteger(value.bytes) ||
      value.bytes <= 0 || value.bytes > HUMAN_SKIN_ARCHIVE_LIMIT)
    throw new Error("Invalid prepared skin download size");
  return { source: value.source, bytes: value.bytes };
}

/** What the host says of a failed preparation: its stage and its message. */
async function readRefusal(response: Response): Promise<string> {
  const refused: string = `host refused: HTTP ${response.status}`;
  try {
    const { error, stage }: { error?: unknown; stage?: unknown } =
      (await response.json()) as { error?: unknown; stage?: unknown };
    if (typeof error !== "string") return refused;
    return typeof stage === "string"
      ? `${refused}, its ${stage} failed: ${error}`
      : `${refused}: ${error}`;
  } catch {
    // A refusal of the write guards has no body.
    return refused;
  }
}
