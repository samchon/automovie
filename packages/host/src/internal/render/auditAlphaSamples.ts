import * as fs from "node:fs/promises";

import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import type { IMp4File } from "../delivery/mp4/IMp4File";
import type { IMp4Movie } from "../delivery/mp4/IMp4Movie";
import type { IMp4Track } from "../delivery/mp4/IMp4Track";
import { readMp4File } from "../delivery/mp4/readMp4File";
import { readMp4Movie } from "../delivery/mp4/readMp4Movie";
import { readMp4Range } from "../delivery/mp4/readMp4Range";
import { hashBytes } from "../file/hashBytes";

/**
 * Check that a transparent render's `.mov` holds the drawn frames
 * themselves: one video sample per frame, each sample's bytes hashing to the
 * SHA-256 of the PNG that was streamed for it, and no audio track.
 *
 * The samples are located through the video track's sample table. Each is read
 * from the file and hashed, unless `digestAlphaFile` did that already, and
 * compared with the digest at the same index.
 *
 * It returns the findings in the profile-finding form the render report keeps,
 * empty when the file conforms: `track` for an audio track, `sampleCount` for a
 * count other than the frames', `sample[<i>].sha256` for the first sample whose
 * bytes differ, or `probe` when the boxes cannot be read.
 */
export async function auditAlphaSamples(
  props: IAuditAlphaSamplesProps,
): Promise<IDeliveryProfileFinding[]> {
  let samples: IMp4Track["samples"];
  let audio: boolean;
  try {
    const { tracks }: IMp4Movie = readMp4Movie(
      await (props.boxes?.() ?? readMp4File(props.path)),
    );
    audio = tracks.some(
      ({ handler }: IMp4Track): boolean => handler === "soun",
    );
    const videos: IMp4Track[] = tracks.filter(
      ({ handler }: IMp4Track): boolean => handler === "vide",
    );
    if (videos.length !== 1)
      throw new Error(`${videos.length} video tracks where one is required`);
    samples = videos[0]!.samples;
  } catch (error) {
    return [
      {
        media: "video",
        field: "probe",
        expected: "a readable sample table",
        observed: error instanceof Error ? error.message : String(error),
      },
    ];
  }

  const findings: IDeliveryProfileFinding[] = [];
  if (audio)
    findings.push({
      media: "audio",
      field: "track",
      expected: "absent",
      observed: "present",
    });
  const frameCount: number = props.digests.length;
  if (samples.count !== frameCount) {
    findings.push({
      media: "video",
      field: "sampleCount",
      expected: String(frameCount),
      observed: String(samples.count),
    });
    return findings;
  }

  // Each sample against its frame's digest, stopping at the first difference.
  function refuse(index: number, observed: string): void {
    findings.push({
      media: "video",
      field: `sample[${index}].sha256`,
      expected: props.digests[index]!,
      observed,
    });
  }
  if (props.samples) {
    const other: number = props.samples.findIndex(
      (digest: string, index: number): boolean =>
        digest !== props.digests[index],
    );
    if (other !== -1) refuse(other, props.samples[other]!);
    return findings;
  }
  let maxSize: number = 0;
  for (const sample of samples)
    if (sample.size > maxSize) maxSize = sample.size;
  const bytes: Buffer = Buffer.allocUnsafe(maxSize);
  const handle: fs.FileHandle = await fs.open(props.path, "r");
  try {
    let index: number = 0;
    for (const sample of samples) {
      const bytesRead: number = await readMp4Range(
        handle,
        bytes,
        sample.size,
        sample.offset,
      );
      if (bytesRead !== sample.size) {
        refuse(
          index,
          `The file ended after ${bytesRead} of ${sample.size} sample bytes`,
        );
        break;
      }
      const observed: string = hashBytes(bytes.subarray(0, bytesRead));
      if (observed !== props.digests[index]) {
        refuse(index, observed);
        break;
      }
      index += 1;
    }
  } finally {
    await handle.close();
  }
  return findings;
}

interface IAuditAlphaSamplesProps {
  /**
   * The wrapped `.mov` file.
   */
  path: string;

  /**
   * The SHA-256 hex digest of each streamed PNG frame, in frame order.
   */
  digests: readonly string[];

  /** Gives the boxes of the file, which its other checks share. */
  boxes?: () => Promise<IMp4File>;

  /** The digests that `digestAlphaFile` found in the file, absent or null to read them here. */
  samples?: readonly string[] | null;
}
