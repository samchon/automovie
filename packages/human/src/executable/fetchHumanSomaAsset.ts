import { createHash } from "node:crypto";

import { HUMAN_SOMA_REVISION } from "./HUMAN_SOMA_REVISION";

/** Fetch an asset of SOMA-X into memory and check it against its pin. */
export async function fetchHumanSomaAsset(
  name: string,
  sha256: string,
): Promise<Buffer> {
  const response: Response = await fetch(
    `https://media.githubusercontent.com/media/NVlabs/SOMA-X/${HUMAN_SOMA_REVISION}/assets/${name}`,
  );
  if (!response.ok)
    throw new Error(`SOMA-X's ${name} returned ${response.status}.`);
  const bytes: Buffer = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw new Error(`Unexpected bytes of SOMA-X's ${name}.`);
  return bytes;
}
