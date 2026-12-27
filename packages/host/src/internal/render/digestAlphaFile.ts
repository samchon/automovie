import { createHash, type Hash } from "node:crypto";
import { createReadStream } from "node:fs";

import type { IMp4File } from "../delivery/mp4/IMp4File";
import type { IMp4Sample } from "../delivery/mp4/IMp4Sample";
import type { IMp4Track } from "../delivery/mp4/IMp4Track";
import { readMp4Movie } from "../delivery/mp4/readMp4Movie";

/**
 * Digest a finished transparent layer and each of its picture samples in one
 * reading of the file.
 *
 * @param boxes Gives the boxes of the file, which its other checks share.
 * @returns The SHA-256 of the file and of its samples in order. The samples are
 *   null where the file does not locate them one after the other.
 */
export async function digestAlphaFile(
  path: string,
  boxes: () => Promise<IMp4File>,
): Promise<{ sha256: string; samples: readonly string[] | null }> {
  const located: readonly IMp4Sample[] | null = await locateSamples(boxes);
  const samples: readonly IMp4Sample[] = located ?? [];
  const digests: string[] = [];
  const whole: Hash = createHash("sha256");
  let own: Hash = createHash("sha256");
  function finishSample(): void {
    digests.push(own.digest("hex"));
    own = createHash("sha256");
  }
  let from: number = 0;
  for await (const chunk of createReadStream(path) as AsyncIterable<Buffer>) {
    whole.update(chunk);
    const to: number = from + chunk.length;
    while (digests.length < samples.length) {
      const { offset, size }: IMp4Sample = samples[digests.length]!;
      if (offset >= to) break;
      const end: number = offset + size;
      own.update(chunk.subarray(Math.max(0, offset - from), end - from));
      if (end > to) break;
      finishSample();
    }
    from = to;
  }
  // A file that ends too early holds only a part of the rest.
  while (digests.length < samples.length) finishSample();
  return {
    sha256: whole.digest("hex"),
    samples: located === null ? null : digests,
  };
}

/** The samples of the picture track, or null when they do not follow each other. */
async function locateSamples(
  boxes: () => Promise<IMp4File>,
): Promise<readonly IMp4Sample[] | null> {
  let samples: readonly IMp4Sample[];
  try {
    samples = [
      ...(readMp4Movie(await boxes()).tracks.find(
        ({ handler }: IMp4Track): boolean => handler === "vide",
      )?.samples ?? []),
    ];
  } catch {
    // The audit of the samples reports what is wrong with the table.
    return null;
  }
  let end: number = 0;
  for (const { offset, size } of samples) {
    if (offset < end) return null;
    end = offset + size;
  }
  return samples;
}
