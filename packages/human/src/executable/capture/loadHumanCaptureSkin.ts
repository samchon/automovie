import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieConstructionRealization as Realization,
} from "@automovie/interface";

import { prepareHumanSkinInspection } from "../../internal/anatomical-source/prepareHumanSkinInspection";
import type { IHumanContactSource } from "../../internal/self-contact/IHumanContactSource";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanCaptureSkinFallback } from "./IHumanCaptureSkinFallback";
import type { IHumanCaptureSkinHost } from "./IHumanCaptureSkinHost";

/**
 * Reuse the local CLI host's preparation across capture and inspection pages.
 * A cache failure cannot change the figure.
 *
 * The lookup keys the archive by the pre-realization spec content, so a warm
 * hit runs no construction, realization or preparation in the page at all.
 * On a miss the host's preparation child rebuilds the derived inputs outside
 * Chromium and publishes the archive before answering; only when the host
 * cannot prepare does the page fall back to constructing and preparing
 * in-page, uploading the result as before.
 */
export async function loadHumanCaptureSkin(
  spec: AutoMovieHumanPreparedSkin.IPrepareSpec,
  { entry, fallback, inspect }: {
    /** Preparation entry module path, relative to the production root. */
    entry: string;
    /** Construct the realized inputs when only the page itself can prepare. */
    fallback: (
      captured: AutoMovieHumanPreparedSkin.IPrepareSpec,
      onMesh?: Realization.IProps["onMesh"],
    ) => IHumanCaptureSkinFallback;
    /** Receive live provenance only if this page realizes the observed body. */
    inspect?: (source: IHumanContactSource) => void;
  },
  host: IHumanCaptureSkinHost = globalThis,
): Promise<IAutoMovieHumanPreparedSkin> {
  const start: number = performance.now();
  // Capture the host's JSON representation before any callback or await.
  // Both preparation paths must see the same values as the archive key.
  const wire: AutoMovieHumanPreparedSkin.IPrepareSpec = JSON.parse(
    JSON.stringify(spec),
  ) as AutoMovieHumanPreparedSkin.IPrepareSpec;
  let observed: Realization.IMesh | undefined;
  let reader: Realization.ITriangleReader | undefined;
  function observe(
    mesh: Realization.IMesh,
    triangle: Realization.ITriangleReader,
  ): void {
    observed = mesh;
    reader = triangle;
  }
  function realize(): IHumanCaptureSkinFallback {
    return fallback(wire, inspect === undefined ? undefined : observe);
  }
  function prepare(
    inputs: IHumanCaptureSkinFallback,
  ): IAutoMovieHumanPreparedSkin {
    const { mesh, frames, options } = inputs;
    if (inspect === undefined || observed !== mesh || reader === undefined)
      return AutoMovieHumanPreparedSkin.prepare(mesh, frames, options);
    const source: IHumanContactSource = prepareHumanSkinInspection(
      mesh,
      reader,
      frames,
      options,
    );
    inspect(source);
    return source.prepared;
  }
  if (host.location?.hostname !== "127.0.0.1") return prepare(realize());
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
  let prepareCalls: number = 0;
  let prepareMs: number = 0;
  let realizeCalls: number = 0;
  let bytes: number = 0;
  let writable: boolean = false;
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
  function report(
    result: IAutoMovieHumanPreparedSkin,
  ): IAutoMovieHumanPreparedSkin {
    host.console.info("human.skin.cache " + JSON.stringify({
      identity, status, hashMs, realizeCalls, prepareCalls, prepareMs, bytes,
      version: AutoMovieHumanPreparedSkin.version, payloadDigest,
      totalMs: performance.now() - start,
    }));
    return result;
  }
  /** Read the archive when the store holds it; "absent" when it never can. */
  async function download(): Promise<Uint8Array | "absent" | null> {
    const response: Response = await host.fetch(url, { cache: "no-store" });
    if (response.status === 204) {
      writable = true;
      if (response.headers.get("X-AutoMovie-Skin-Refusal") === "size")
        status = "invalid stored size";
      return "absent";
    }
    if (
      !response.ok ||
      response.headers.get("Content-Type") !== "application/octet-stream"
    )
      return null;
    writable = true;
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
    return report(restored);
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
  // the archive before the response; any failure falls through to the page.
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
  phase("prepare");
  const inputs: IHumanCaptureSkinFallback = realize();
  ++realizeCalls;
  const begin: number = performance.now();
  ++prepareCalls;
  const prepared: IAutoMovieHumanPreparedSkin = prepare(inputs);
  prepareMs = performance.now() - begin;
  if (writable) {
    try {
      phase("encode");
      // Chromium 148.0.7778.96, inspector_network_agent.cc, FormDataToString
      // copies raw bytes into both text and binary DevTools messages. A Blob
      // keeps the archive out of those messages while preserving its length.
      const encoded: Uint8Array<ArrayBuffer> =
        AutoMovieHumanPreparedSkin.encode(
          prepared,
          identity,
          maximumBytes,
          wire.includeCoordinates === undefined
            ? undefined
            : { includeCoordinates: wire.includeCoordinates },
        );
      const archive: Blob = new Blob([encoded]);
      payloadDigest = payloadHash(encoded);
      bytes = archive.size;
      phase("upload");
      const saved: Response = await host.fetch(url, {
        method: "PUT",
        body: archive,
      });
      if (!saved.ok) throw new Error(`HTTP ${saved.status}`);
      status = status === "unavailable" ? "stored" : `stored after ${status}`;
    } catch (error) {
      status = `write failed: ${String(error)}`;
    }
  }
  return report(prepared);
}
