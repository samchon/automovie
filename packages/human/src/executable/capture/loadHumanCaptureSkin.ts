import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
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
  // The local capture host accepts up to one GiB per archive.
  const maximumBytes: number = AutoMovieGeometryMath.pow(1024, 3);
  // The last phase remains visible if a page times out before the final report.
  function phase(name: string): void {
    tellHumanSkinStage(wire.revision, name, undefined, host);
  }
  phase("hash");
  const identity: string = AutoMovieHumanPreparedSkin.specIdentity(wire);
  const store: string = `/__automovie/archive/${PREPARED_SKIN_PRODUCER}`;
  const url: string = `${store}/v${AutoMovieHumanPreparedSkin.version}/${identity.slice(7)}`;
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
    if (!Number.isSafeInteger(length) || length <= 0 || length > maximumBytes) {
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
      AutoMovieHumanPreparedSkin.decode(archive, identity, maximumBytes);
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: `v${AutoMovieHumanPreparedSkin.version}`,
          identity,
          subject: wire.revision,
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
    } else status = await readRefusal(asked);
  } catch (error) {
    status = `host prepare failed: ${String(error)}`;
  }
  throw new Error(
    `Prepared human skin unavailable for ${wire.revision} (${identity}): ${status}`,
  );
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
