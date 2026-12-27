import type { IAutoMovieProductionVideoProbe } from "@automovie/interface";

import type { IAutoMovieHostDeliveryProbe } from "../../delivery/IAutoMovieHostDeliveryProbe";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IDeliveryProfileFinding } from "./IDeliveryProfileFinding";
import type { IMp4File } from "./mp4/IMp4File";
import { readMp4DeliveryProbe } from "./mp4/readMp4DeliveryProbe";
import { readMp4File } from "./mp4/readMp4File";

/**
 * Check an encoded delivery file against the profiles it must carry, before it
 * is published.
 *
 * The file's boxes are read with `readMp4DeliveryProbe`. The video track is
 * compared with `AutoMovieRenderDelivery.resolveVideoProfile` of the
 * subject's raster and the planned exact frame rate, and each audio track with
 * the AAC profile. The file must hold one video track and as many audio tracks
 * as the encoder was given; another number of them is a finding that lists
 * their codecs and languages. Every differing field is a finding; a file whose boxes
 * cannot be read gives one `probe` finding. The comparisons and the sRGB code
 * points come from the production's own `render`, so the check
 * is the one the production's package defines.
 *
 * @param props.render The production's render package.
 * @param props.path The encoded candidate.
 * @param props.width The subject's raster width, pixels.
 * @param props.height The subject's raster height, pixels.
 * @param props.frameRate The planned exact frame rate, `[numerator,
 *   denominator]` frames per second.
 * @param props.audio How many sound tracks the encoder muxed.
 * @param props.boxes Gives the boxes of the file, which its other checks share.
 * @returns The findings, empty when the file conforms.
 */
export async function auditDeliveryProfile(
  props: IAuditDeliveryProfileInput,
): Promise<IDeliveryProfileFinding[]> {
  let probe: IAutoMovieHostDeliveryProbe;
  try {
    probe = readMp4DeliveryProbe(
      await (props.boxes?.() ?? readMp4File(props.path)),
      props.render.AutoMovieRenderMp4SrgbColour,
    );
  } catch (error) {
    return [
      {
        media: "video",
        field: "probe",
        expected: "a readable MP4 file",
        observed: error instanceof Error ? error.message : String(error),
      },
    ];
  }

  const findings: IDeliveryProfileFinding[] = [];
  const pictures: IAutoMovieHostDeliveryProbe.ITrack[] = byHandler("vide");
  const sounds: IAutoMovieHostDeliveryProbe.ITrack[] = byHandler("soun");
  function byHandler(handler: string): IAutoMovieHostDeliveryProbe.ITrack[] {
    return probe.tracks.filter(
      (track: IAutoMovieHostDeliveryProbe.ITrack): boolean =>
        track.handler === handler,
    );
  }
  const video: IAutoMovieProductionVideoProbe | null = probe.video;
  if (pictures.length !== 1 || video === null)
    findings.push({
      media: "video",
      field: "track",
      expected: "one video track",
      observed: listTracks(pictures),
    });
  else
    findings.push(
      ...props.render.AutoMovieRenderDelivery.compareVideoProfile({
        expected: props.render.AutoMovieRenderDelivery.resolveVideoProfile({
          width: props.width,
          height: props.height,
          frameRate: {
            numerator: props.frameRate[0],
            denominator: props.frameRate[1],
          },
        }),
        actual: video,
      }),
    );
  if (sounds.length !== props.audio)
    findings.push({
      media: "audio",
      field: "track",
      expected:
        props.audio === 0
          ? "no audio track"
          : props.audio === 1
            ? "one audio track"
            : `${props.audio} audio tracks`,
      observed:
        props.audio === 0 && sounds.length === 1
          ? probe.audio[0]!.codec
          : listTracks(sounds),
    });
  else
    for (const audio of probe.audio)
      findings.push(
        ...props.render.AutoMovieRenderDelivery.compareAacProfile(audio),
      );
  return findings;
}

/** Name tracks by codec and language, such as `mp4a (eng), mp4a (kor)`. */
function listTracks(
  tracks: readonly IAutoMovieHostDeliveryProbe.ITrack[],
): string {
  return tracks.length === 0
    ? "none"
    : tracks
        .map(
          ({ codec, language }: IAutoMovieHostDeliveryProbe.ITrack): string =>
            `${codec} (${language})`,
        )
        .join(", ");
}

interface IAuditDeliveryProfileInput {
  render: AutoMovieHostRender.IRenderVideoProfileHost;
  path: string;
  width: number;
  height: number;
  frameRate: readonly [number, number];
  audio: number;
  boxes?: () => Promise<IMp4File>;
}
