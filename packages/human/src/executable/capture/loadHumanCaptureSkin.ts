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
  async function download(): Promise<Uint8Array | "absent" | null> {
    const response: Response = await host.fetch(url, { cache: "no-store" });
    if (response.status === 204) {
      if (response.headers.get("X-AutoMovie-Archive-Refusal") === "size")
        status = "invalid stored size";
      return "absent";
    }
    if (
      !response.ok ||
      response.headers.get("Content-Type") !== "application/octet-stream"
    )
      return null;
    const length: number = Number(response.headers.get("Content-Length"));
    if (!Number.isSafeInteger(length) || length <= 0 || length > HUMAN_SKIN_ARCHIVE_LIMIT) {
      await response.body?.cancel();
      throw new Error("Invalid prepared skin download size");
    }
    return new Uint8Array(await response.arrayBuffer());
  }
  /** Decode a downloaded archive, and tell where it came from. */
  function restore(
    archive: Uint8Array,
    hit: string,
  ): IAutoMovieHumanPreparedSkin {
    phase("decode");
    const restored: IAutoMovieHumanPreparedSkin =
      AutoMovieHumanPreparedSkin.decode(archive, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
    phase(hit);
    return restored;
  }
  let replaceCorrupt: boolean = false;
  try {
    phase("lookup");
    const found: Uint8Array | "absent" | null = await download();
    if (found !== null && found !== "absent") return restore(found, "hit");
  } catch (error) {
    replaceCorrupt = true;
    status = `read failed: ${String(error)}`;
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
      const streamed: boolean = asked.headers.get("Content-Type") === "application/json-seq";
      if (streamed) await readPreparationStages(asked, identity, phase);
      const hit: boolean = !streamed && ((await asked.json()) as { source?: unknown }).source === "hit";
      const found: Uint8Array | "absent" | null = await download();
      if (found !== null && found !== "absent")
        return restore(found, hit ? "hit" : "prepared: host");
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
): Promise<void> {
  const invocation: string | null = response.headers.get("X-AutoMovie-Invocation");
  if (!invocation || response.body === null) throw new Error("Missing preparation invocation.");
  const reader: ReadableStreamDefaultReader<Uint8Array> = response.body.getReader();
  const decoder: TextDecoder = new TextDecoder("utf-8", { fatal: true });
  let pending: string = "";
  let complete: boolean = false;
  try {
    for (;;) {
      const next: ReadableStreamReadResult<Uint8Array> = await reader.read();
      pending += decoder.decode(next.value, { stream: !next.done });
      let end: number;
      while ((end = pending.indexOf("\n")) >= 0) {
        if (complete) throw new Error("Preparation reported after the result.");
        if (!pending.startsWith("\x1e")) throw new Error("Invalid preparation record.");
        const event: unknown = JSON.parse(pending.slice(1, end));
        pending = pending.slice(end + 1);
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
        if (event.success !== true || !("identity" in event) || event.identity !== identity ||
            !("source" in event) || event.source !== "prepared")
          throw new Error("Invalid preparation result.");
        complete = true;
      }
      if (next.done) break;
    }
    if (pending || !complete) throw new Error("Preparation report is incomplete.");
  } catch (error) {
    await reader.cancel().catch((): void => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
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
