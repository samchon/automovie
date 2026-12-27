import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
  IAutoMovieProductionFrameRate,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { IDeliveryProfileFinding } from "./IDeliveryProfileFinding";
import type { IMp4File } from "./mp4/IMp4File";
import { readDeliveryPresentation } from "./readDeliveryPresentation";

/**
 * Check an encoded file of a stated delivery format before it is published:
 * its streams, their codec, raster, rate, pixel format, colour and sound, and
 * its exact duration.
 *
 * The production's own `render` states what the format orders and compares the
 * file with it. A file that cannot be read gives one `probe` finding. A missing
 * or additional stream is a finding of the field `track`, and a stream beside
 * the first picture and the first sound is named whole, such as `data[0]`.
 *
 * @returns The findings, empty when the file holds what was ordered.
 */
export async function auditDeliveryFormat({
  render,
  ffmpeg,
  path,
  spec,
  frameCount,
  frameRate,
  audio,
  listing,
  run = runFfmpeg,
  boxes,
}: IAuditDeliveryFormatInput): Promise<IDeliveryProfileFinding[]> {
  let probe: IAutoMovieAuditEncodedPresentationProbe;
  try {
    probe = await readDeliveryPresentation(ffmpeg, path, listing, run, boxes);
  } catch (error) {
    return [
      {
        media: "video",
        field: "probe",
        expected: "a readable MP4 or QuickTime file",
        observed: error instanceof Error ? error.message : String(error),
      },
    ];
  }
  return render
    .compareEncodedPresentation(
      probe,
      render.orderPresentation(spec, { frameCount, frameRate }, audio),
    )
    .map(
      ({
        path: place,
        expected,
        observed,
      }: IAutoMovieAuditEncodedPresentationExpected.IDifference): IDeliveryProfileFinding => {
        const own: RegExpExecArray | null =
          /^(video|audio)\[0\](?:\.(.+))?$/u.exec(place);
        return {
          media: place.startsWith("audio") ? "audio" : "video",
          field: own === null ? place : (own[2] ?? "track"),
          expected,
          observed,
        };
      },
    );
}

interface IAuditDeliveryFormatInput {
  /** The delivery operations of the production's render package. */
  render: Pick<
    AutoMovieHostRender.IRenderVideoDelivery,
    "orderPresentation" | "compareEncodedPresentation"
  >;

  /** FFmpeg executable. */
  ffmpeg: string;

  /** The encoded candidate. */
  path: string;

  /** The spec the file was encoded with. */
  spec: IAutoMovieRenderSpec;

  /** Frames encoded. */
  frameCount: number;

  /** The planned exact frame rate. */
  frameRate: IAutoMovieProductionFrameRate;

  /** How many sound tracks the encoder muxed. */
  audio: number;

  /** The log of an earlier decode of the file, or undefined when there is none. */
  listing: string | undefined;

  /** The FFmpeg process owner. */
  run?: typeof runFfmpeg;

  /** Gives the boxes of the file, which its other checks share. */
  boxes?: () => Promise<IMp4File>;
}
