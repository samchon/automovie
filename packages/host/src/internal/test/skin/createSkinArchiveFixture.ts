import { createHash } from "node:crypto";

/**
 * Minimal archive envelope with one distinguishable payload block.
 *
 * @param fields Metadata of the producer beside version and identity.
 */
export function createSkinArchiveFixture(
  identity: string,
  fill: number = 7,
  version: string = "1",
  digest: (bytes: Uint8Array) => Uint8Array = (bytes: Uint8Array): Uint8Array =>
    createHash("sha256").update(bytes).digest(),
  fields: Readonly<Record<string, string>> = { skin: "{}" },
): Buffer {
  const header: string = JSON.stringify({
    __metadata__: { version, identity, ...fields },
  });
  const length: number = Math.ceil(header.length / 8) * 8;
  const payload: Buffer = Buffer.alloc(8 + length + 8, fill);
  payload.writeBigUInt64LE(BigInt(length));
  payload.write(header.padEnd(length), 8);
  return Buffer.concat([payload, digest(payload)]);
}
