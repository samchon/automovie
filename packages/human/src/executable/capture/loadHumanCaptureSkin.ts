import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";

/**
 * Load a prepared human skin archive from the local CLI host for capture and
 * inspection pages.
 *
 * The lookup keys the archive by the pre-realization spec content, so a warm
 * hit runs no construction, realization or preparation at all. On a miss or
 * invalid stored payload the host's preparation child rebuilds and publishes
 * the archive outside Chromium. Missing or failed preparation reports an error
 * without building a fallback skin in the page.
 */
export async function loadHumanCaptureSkin(
  spec: AutoMovieHumanPreparedSkin.IPrepareSpec,
  { entry }: {
    /** Preparation entry module path, relative to the production root. */
    entry: string;
  },
  host: IHumanCaptureSkinHost = globalThis,
): Promise<IAutoMovieHumanPreparedSkin> {
  const start: number = performance.now();
  // Capture the host's JSON representation before any await so the archive key
  // and preparation request carry identical values.
  const wire: AutoMovieHumanPreparedSkin.IPrepareSpec = JSON.parse(
    JSON.stringify(spec),
  ) as AutoMovieHumanPreparedSkin.IPrepareSpec;
  if (host.location?.hostname !== "127.0.0.1")
    throw new Error("Prepared human skin requires the local capture host (127.0.0.1).");
  // The local capture host accepts up to one GiB per archive.
  const maximumBytes: number = AutoMovieGeometryMath.pow(1024, 3);
  // The last phase remains visible if a page times out before the final report.
  function phase(name: string): void {
    host.console.info("human.skin.stage " + JSON.stringify({
      phase: name,
      elapsedMs: performance.now() - start,
    }));
  }
  phase("hash");
  const hashStart: number = performance.now();
  const identity: string = AutoMovieHumanPreparedSkin.specIdentity(wire);
  const hashMs: number = performance.now() - hashStart;
  const url: string = `/__automovie/human-skin/v${AutoMovieHumanPreparedSkin.version}/${identity.slice(7)}`;
  let bytes: number = 0;
  let status: string = "unavailable";
  // Both the encoder and the verified decoder already hash the whole
  // payload. Record its trailer without hashing the archive again.
  function payloadHash(archive: Uint8Array): string {
    return "sha256:" + Array.from(
      archive.subarray(-32),
      (byte: number): string => byte.toString(16).padStart(2, "0"),
    ).join("");
  }
  let payloadDigest: string | undefined;
  function logReport(): void {
    host.console.info("human.skin.cache " + JSON.stringify({
      identity, status, hashMs, realizeCalls: 0, prepareCalls: 0, prepareMs: 0, bytes,
      version: AutoMovieHumanPreparedSkin.version, payloadDigest,
      totalMs: performance.now() - start,
    }));
  }
  /** Read the archive when the store holds it; "absent" when it never can. */
  async function download(): Promise<Uint8Array | "absent" | null> {
    const response: Response = await host.fetch(url, { cache: "no-store" });
    if (response.status === 204) {
      if (response.headers.get("X-AutoMovie-Skin-Refusal") === "size")
        status = "invalid stored size";
      return "absent";
    }
    if (
      !response.ok ||
      response.headers.get("Content-Type") !== "application/octet-stream"
    )
      return null;
    const length: number = Number(response.headers.get("Content-Length"));
    if (!Number.isSafeInteger(length) || length <= 0 || length > maximumBytes) {
      await response.body?.cancel();
      throw new Error("Invalid prepared skin download size");
    }
    return new Uint8Array(await response.arrayBuffer());
  }
  /** Decode a downloaded archive into the reported hit. */
  function restore(
    archive: Uint8Array,
    hit: string,
  ): IAutoMovieHumanPreparedSkin {
    bytes = archive.byteLength;
    phase("decode");
    const restored: IAutoMovieHumanPreparedSkin =
      AutoMovieHumanPreparedSkin.decode(archive, identity, maximumBytes);
    status = hit;
    payloadDigest = payloadHash(archive);
    logReport();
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
      "/__automovie/human-skin/prepare",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: `v${AutoMovieHumanPreparedSkin.version}`,
          identity,
          entry,
          spec: wire,
          ...(replaceCorrupt ? { replace: true } : {}),
        }),
      },
    );
    if (asked.ok) {
      const outcome: { source?: unknown } = (await asked.json()) as { source?: unknown };
      const found: Uint8Array | "absent" | null = await download();
      if (found !== null && found !== "absent")
        return restore(found, outcome.source === "hit" ? "hit" : "prepared: host");
      status = "host prepared nothing readable";
    } else status = `host refused: HTTP ${asked.status}`;
  } catch (error) {
    status = `host prepare failed: ${String(error)}`;
  }
  logReport();
  throw new Error(`Prepared human skin unavailable (${identity}): ${status}`);
}
