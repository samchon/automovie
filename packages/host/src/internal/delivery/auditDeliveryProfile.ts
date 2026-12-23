import type {
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProbe,
} from "@automovie/interface";

import type { IAutoMovieHostDeliveryProbe } from "../../delivery/IAutoMovieHostDeliveryProbe";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IDeliveryProfileFinding } from "./IDeliveryProfileFinding";
import { readMp4DeliveryProbe } from "./mp4/readMp4DeliveryProbe";
import { readMp4File } from "./mp4/readMp4File";

/**
 * Check an encoded delivery file against the profiles it must carry, before it
 * is published.
 *
 * The file's boxes are read with `readMp4DeliveryProbe`. The video track is
 * asserted against `AutoMovieRenderDelivery.resolveVideoProfile` of the
 * subject's raster and the planned exact frame rate. With a soundtrack, the
 * audio track is asserted against the AAC profile; without one, the file must
 * hold no audio track, as the encoder's `-an` intends. The encoder writes one
 * track of each kind, so another number of them is a finding that lists their
 * codecs and languages. Each asserter stops at its first difference, so the
 * result holds at most one finding per kind; a file whose boxes cannot be read
 * gives one `probe` finding. The asserters and
 * the sRGB code points come from the production's own `render`, so the check
 * is the one the production's package defines.
 *
 * @param props.render The production's render package.
 * @param props.path The encoded candidate.
 * @param props.width The subject's raster width, pixels.
 * @param props.height The subject's raster height, pixels.
 * @param props.frameRate The planned exact frame rate, `[numerator,
 *   denominator]` frames per second.
 * @param props.audio Whether the encoder muxed a soundtrack.
 * @returns The findings, empty when the file conforms.
 */
export async function auditDeliveryProfile(
  props: IAuditDeliveryProfileInput,
): Promise<IDeliveryProfileFinding[]> {
  let probe: IAutoMovieHostDeliveryProbe;
  try {
    probe = readMp4DeliveryProbe(
      await readMp4File(props.path),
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
  function check(media: "video" | "audio", task: () => void): void {
    try {
      task();
    } catch (error) {
      const message: string =
        error instanceof Error ? error.message : String(error);
      const parts: RegExpExecArray | null = REFUSAL.exec(message);
      findings.push(
        parts === null
          ? { media, field: "probe", expected: "a check", observed: message }
          : {
              media,
              field: parts[2]!,
              expected: parts[3]!,
              observed: parts[4]!,
            },
      );
    }
  }
  const pictures: IAutoMovieHostDeliveryProbe.ITrack[] = byHandler("vide");
  const sounds: IAutoMovieHostDeliveryProbe.ITrack[] = byHandler("soun");
  function byHandler(handler: string): IAutoMovieHostDeliveryProbe.ITrack[] {
    return probe.tracks.filter(
      (track: IAutoMovieHostDeliveryProbe.ITrack): boolean =>
        track.handler === handler,
    );
  }
  const video: IAutoMovieProductionVideoProbe | null = probe.video;
  if (pictures.length !== 1)
    findings.push({
      media: "video",
      field: "track",
      expected: "one video track",
      observed: listTracks(pictures),
    });
  else if (video === null)
    findings.push({
      media: "video",
      field: "codec",
      expected: "h264",
      observed: pictures[0]!.codec,
    });
  else
    check("video", (): void =>
      props.render.AutoMovieRenderDelivery.assertVideoProfile({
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
  const audio: IAutoMovieProductionAudioProbe | null = probe.audio;
  if (props.audio && sounds.length !== 1)
    findings.push({
      media: "audio",
      field: "track",
      expected: "one audio track",
      observed: listTracks(sounds),
    });
  else if (!props.audio && audio !== null)
    findings.push({
      media: "audio",
      field: "track",
      expected: "no audio track",
      observed: sounds.length === 1 ? audio.codec : listTracks(sounds),
    });
  else if (audio !== null)
    check("audio", (): void =>
      props.render.AutoMovieRenderDelivery.assertAacProfile(audio),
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
  audio: boolean;
}

/**
 * The documented refusal form of both profile asserters.
 *
 * @todo `assertVideoProfile` and `assertAacProfile` of `render` only throw a
 *   sentence. Once they return their findings as `media`, `field`, `expected`
 *   and `observed`, the list is taken as it is and this expression goes.
 */
const REFUSAL: RegExp =
  /^unsupported-(video|audio)-profile\.([^:]+): expected ([\s\S]*), observed ([\s\S]*)\.$/u;
