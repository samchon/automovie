import { createHash } from "node:crypto";

/**
 * The synthetic preparation entry every host-side test bundles and executes.
 *
 * Stands in for the human package's Node preparation entry until
 * `packages/human/src/executable/` ships one: same contract —
 * `prepareHumanSkinArchive(spec)` resolving to the archive's content identity
 * and complete bytes — with deterministic output and no dependencies, so two
 * independent preparations of one spec produce bit-identical archives. The
 * spec selects the behavior:
 *
 * - absent or `{ mode: "prepare" }`: prepare, printing one noise line on each
 *   stream so runner parsing and stderr forwarding are exercised;
 * - `{ mode: "fail" }`: fail the preparation;
 * - `{ mode: "stall" }`: never settle, exercising the child's budget.
 */
export function prepareHumanSkinArchive(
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
  const identity: string = `sha256:${createHash("sha256")
    .update(JSON.stringify(spec ?? null))
    .digest("hex")}`;
  const archive: Uint8Array = Buffer.concat([
    Buffer.from(identity, "utf8"),
    host.digest(Buffer.from(identity, "utf8")),
  ]);
  console.log("fixture prepare stdout noise");
  console.error("human.skin.stage fixture prepare");
  return { identity, archive };
}
