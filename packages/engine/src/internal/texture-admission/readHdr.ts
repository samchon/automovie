import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

import { ascii } from "./ascii";

/**
 * Inspect the capped ASCII header for the accepted Radiance signature and -Y/+X
 * resolution line.
 *
 * A bounded header regex avoids scanning or decoding radiance pixels.
 *
 * Only the supported axis spelling is recognized, and FORMAT/pixel payload
 * completeness is not certified.
 *
 * Null means no accepted dimension header, not proof of an invalid complete
 * container.
 *
 * At most512 bytes are converted/searched, with bounded temporary text.
 *
 * Ascii provides the shared byte-to-header conversion; current bytes are probed
 * anew.
 *
 * Only width/height facts escape; temporary header text releases without a
 * decoder.
 */
export function readHdr(bytes: Uint8Array): IAutoMovieTextureImageFacts | null {
  const head: string = ascii(bytes, 0, Math.min(bytes.length, 512));
  if (!head.startsWith("#?RADIANCE\n") && !head.startsWith("#?RGBE\n"))
    return null;
  const lines: string[] = head.split("\n");
  const blank: number = lines.indexOf("", 1);
  if (blank < 0) return null;
  const resolution: string = lines[blank + 1];
  if (resolution === undefined) return null;
  const parsed: RegExpExecArray | null = /^-Y (\d+) \+X (\d+)$/.exec(
    resolution,
  );
  if (parsed === null) return null;
  return {
    mediaType: "image/vnd.radiance",
    width: Number.parseInt(parsed[2]!, 10),
    height: Number.parseInt(parsed[1]!, 10),
  };
}
