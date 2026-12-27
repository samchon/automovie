import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";

import type { IAutoMovieHostDeliveryProbe } from "../../../delivery/IAutoMovieHostDeliveryProbe";
import type { IMp4File } from "./IMp4File";
import { probeMovie } from "./probeMovie";
import { readMp4Movie } from "./readMp4Movie";

/**
 * Read the picture and sound facts a delivery profile is checked against from
 * an MP4 file's own boxes.
 *
 * Every track is listed with its language, codec and presented length. The
 * video facts describe the first video track and the audio facts every audio
 * track; how many tracks and which codecs a delivery may hold is for the check
 * that reads them.
 *
 * A sample table with more than one sample duration is reported with duration
 * 0, which the profile refuses as not constant. The first and last composition
 * times are their minimum and maximum. `color.resolved` is `srgb` only when the
 * `nclx` code points equal `srgb`, the sRGB identity the caller passes from
 * `render`, so the probe and the profile read one definition. An audio entry
 * other than `mp4a` is reported by its type with a zero AudioSpecificConfig,
 * which the profile refuses.
 *
 * @param file The file's `ftyp` and `moov` payloads; only these headers are
 *   read.
 * @param srgb The H.273 code points that spell sRGB
 *   (`AutoMovieRenderMp4SrgbColour`).
 * @throws Naming the box, when the file has no movie box or a malformed one.
 */
export function readMp4DeliveryProbe(
  file: IMp4File,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): IAutoMovieHostDeliveryProbe {
  if (file.readings) return file.readings.probe(srgb);
  return probeMovie(readMp4Movie(file), srgb);
}
