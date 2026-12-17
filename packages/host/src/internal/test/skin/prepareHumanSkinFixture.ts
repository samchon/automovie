import { createHash } from "node:crypto";

import { createSkinArchiveFixture } from "./createSkinArchiveFixture";

/**
 * Prepare deterministic bytes, fail, or stall to exercise the host's budget.
 *
 * - absent or `{ mode: "prepare" }`: prepare, printing one noise line on each
 *   stream so runner parsing and stderr forwarding are exercised;
 * - `{ mode: "fail" }`: fail the preparation;
 * - `{ mode: "stall" }`: never settle, exercising the child's budget.
 */
function prepare(
  spec: unknown,
  host: { readonly digest: (payload: Uint8Array) => Uint8Array },
):
  | { identity: string; archive: Uint8Array }
  | Promise<{ identity: string; archive: Uint8Array }> {
  const mode: unknown =
    typeof spec === "object" && spec !== null && !Array.isArray(spec)
      ? (spec as Record<string, unknown>).mode
      : undefined;
  if (mode === "fail") throw new Error("fixture preparation failed");
  if (mode === "stall") {
    // A pending promise alone does not hold the event loop; the timer does.
    setInterval((): void => undefined, 60_000);
    return new Promise<{ identity: string; archive: Uint8Array }>(
      (): void => undefined,
    );
  }
  // Exercise two codec versions with the same underlying skin identity.
  const skin = (spec as { skinSpec?: unknown } | null)?.skinSpec ?? spec;
  const identity: string = `sha256:${createHash("sha256")
    .update(JSON.stringify(skin ?? null))
    .digest("hex")}`;
  const archive: Uint8Array = createSkinArchiveFixture(
    identity,
    7,
    (spec as { version?: string } | null)?.version,
    host.digest,
  );
  console.log("fixture prepare stdout noise");
  console.error("human.skin.stage fixture prepare");
  return { identity, archive };
}

/** The host may call the entry without inspecting its private properties. */
export const prepareHumanSkinArchive: typeof prepare = new Proxy(prepare, {
  get(): never {
    throw new Error("The host inspected the preparation entry.");
  },
});
