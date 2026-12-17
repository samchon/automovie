import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

/** Prepare an archive in this process and report it after the write succeeds. */
export async function runHumanSkinChild(
  entry: IPrepareHumanSkinArchiveEntry,
  reportSentinel: string,
): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const input: { spec: unknown; output: string } = JSON.parse(
    Buffer.concat(chunks).toString("utf8"),
  );
  if (typeof entry !== "function")
    throw new Error(
      "the preparation entry exports no prepareHumanSkinArchive function",
    );

  const prepared: { identity: string; archive: Uint8Array } = await entry(
    input.spec,
    {
      digest: (payload: Uint8Array): Uint8Array =>
        createHash("sha256").update(payload).digest(),
    },
  );
  writeFileSync(input.output, prepared.archive);
  process.stdout.write(
    `${reportSentinel} ${JSON.stringify({
      identity: prepared.identity,
      bytes: prepared.archive.byteLength,
    })}\n`,
  );
}

interface IPrepareHumanSkinArchiveEntry {
  (
    spec: unknown,
    host: { readonly digest: (payload: Uint8Array) => Uint8Array },
  ):
    | { identity: string; archive: Uint8Array }
    | Promise<{ identity: string; archive: Uint8Array }>;
}
