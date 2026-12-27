import type {
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import type { IOtioClip } from "./IOtioClip";
import type { IOtioTrack } from "./IOtioTrack";
import { lowerOtio } from "./lowerOtio";
import { otioRange } from "./otioRange";
import { otioSchema } from "./otioSchema";
import { otioTime } from "./otioTime";
import { planOtioClips } from "./planOtioClips";
import { settleExportTimeline } from "./settleExportTimeline";
import { settleOtioSchemas } from "./settleOtioSchemas";

/**
 * Write a finished cut as OpenTimelineIO JSON.
 *
 * The delivered film becomes a video and an audio track over the one file.
 * Per-shot takes become one video track whose clips keep their media, blends
 * and retimes. Each layer of the cut becomes a video track above.
 * `options.schemas` states older versions; the release that `props.schema` names
 * decides nothing.
 *
 * What does not agree is told in the warnings and written as `settleExportTimeline` and
 * `settleOtioSchemas` settle it. It fails when the cut has no row or no frame rate.
 *
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * the schema names, versions and fields of a timeline
 */
export function writeExportTimeline(
  props: IAutoMovieExportTimeline,
  options: AutoMovieExport.ITimelineOptions = {},
): IAutoMovieResult<
  IAutoMovieExportTimeline.IDelivery,
  IAutoMovieExportError,
  null
> {
  const errors: IAutoMovieExportError[] = [];
  const schemas: Readonly<Record<string, number>> = settleOtioSchemas(
    options.schemas ?? {},
    errors,
  );
  const settled: IAutoMovieExportTimeline | null = settleExportTimeline(
    props,
    errors,
  );
  if (settled === null) return { success: false, value: null, errors };
  const { frameRate, media }: IAutoMovieExportTimeline = settled;
  const { tracks, losses }: ReturnType<typeof planOtioClips> =
    planOtioClips(settled);
  const clips: readonly IOtioClip[] = tracks.flatMap(
    (track: IOtioTrack): IOtioClip[] => track.clips,
  );

  const marked = new Map<number, { clip: IOtioClip; markers: object[] }>();
  for (const clip of clips)
    if (clip.kind === "clip" && !marked.has(clip.entry))
      marked.set(clip.entry, { clip, markers: [] });
  for (const [index, marker] of props.markers.entries()) {
    const clip: IOtioClip | undefined = marked.get(marker.entry)?.clip;
    const [first, end]: [number, number] = [
      frameOf(marker.outputStartSeconds, frameRate),
      frameOf(marker.outputEndSeconds, frameRate),
    ];
    if (clip === undefined || first < clip.first || first >= clip.end) {
      losses.push({
        kind: "marker",
        path: `markers[${index}]`,
        reason: `Marker "${marker.id}" starts at output frame ${first}, outside its entry's clip.`,
      });
      continue;
    }
    const spans: boolean = end >= first && end < Infinity;
    if (!spans)
      losses.push({
        kind: "marker",
        path: `markers[${index}]`,
        reason: `Marker "${marker.id}" has no end after its start, so it marks one moment.`,
      });
    const rate: IAutoMovieProductionFrameRate = clip.range.startRate;
    marked.get(clip.entry)!.markers.push(markerOf(marker, { ...marker, ...options.marker?.(marker) }, {
      start:
        clip.range.start +
        Math.round(
          ((first - clip.first) * rate.numerator * frameRate.denominator) /
            (rate.denominator * frameRate.numerator),
        ),
      startRate: rate,
      duration: spans ? end - first : 0,
      durationRate: frameRate,
    }));
  }

  function track(kind: "Video" | "Audio", level: IOtioTrack): object {
    return {
      OTIO_SCHEMA: otioSchema("Track"),
      metadata: {},
      name: level.layer ?? kind,
      source_range: null,
      effects: [],
      markers: [],
      enabled: true,
      children: level.clips.flatMap((clip: IOtioClip): object[] => [
        ...(clip.transition === null
          ? []
          : [transitionOf(clip.transition, frameRate)]),
        clip.kind === "gap"
          ? gapOf(clip)
          : clipOf(clip, kind === "Video" ? marked.get(clip.entry)!.markers : []),
      ]),
      kind,
    };
  }
  const document: object = {
    OTIO_SCHEMA: otioSchema("Timeline"),
    metadata: {
      automovie: {
        frameRate: {
          numerator: frameRate.numerator,
          denominator: frameRate.denominator,
        },
      },
    },
    name: props.name,
    global_start_time: null,
    tracks: {
      OTIO_SCHEMA: otioSchema("Stack"),
      metadata: {},
      name: "tracks",
      source_range: null,
      effects: [],
      markers: [],
      enabled: true,
      // A layer is a picture only, so the sound follows the entries.
      children: [
        ...tracks.map((level: IOtioTrack): object => track("Video", level)),
        ...(media.type === "delivered" ? [track("Audio", tracks[0])] : []),
      ],
    },
  };
  return {
    success: true,
    value: {
      file: {
        name: "timeline.otio",
        mimeType: "application/json",
        bytes: new TextEncoder().encode(
          JSON.stringify(lowerOtio(document, schemas), null, 2),
        ),
      },
      losses,
    },
    ...(errors.length === 0 ? {} : { warnings: errors }),
  };
}

/** The frame an output second falls on. */
function frameOf(seconds: number, rate: IAutoMovieProductionFrameRate): number {
  return Math.round((seconds * rate.numerator) / rate.denominator);
}

/**
 * Write a retained marker play on its clip's clock. A reader gives a marker without a
 * color its own default.
 *
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * marker fields and optional color
 */
function markerOf(
  marker: IAutoMoviePlaybackEditorialMarker,
  { color, comment }: AutoMovieExport.ITimelineMarker,
  range: IOtioClip["range"],
): object {
  return {
    OTIO_SCHEMA: otioSchema("Marker"),
    metadata: { automovie: { marker: marker.id, shot: marker.shot } },
    name: marker.label,
    ...(color === undefined ? {} : { color }),
    ...(comment === undefined ? {} : { comment }),
    marked_range: otioRange(range),
  };
}

/** Write a blend around the cut before its clip. */
function transitionOf(
  { kind, inFrames, outFrames }: IOtioClip.ITransition,
  rate: IAutoMovieProductionFrameRate,
): object {
  return {
    OTIO_SCHEMA: otioSchema("Transition"),
    metadata: { automovie: { kind } },
    name: kind,
    in_offset: otioTime(inFrames, rate),
    out_offset: otioTime(outFrames, rate),
    transition_type:
      kind === "crossDissolve" ? "SMPTE_Dissolve" : "Custom_Transition",
  };
}

/** Write one gap of whole output frames. */
function gapOf(clip: IOtioClip): object {
  return {
    OTIO_SCHEMA: otioSchema("Gap"),
    metadata: {},
    name: clip.name,
    source_range: otioRange(clip.range),
    effects: [],
    markers: [],
    enabled: true,
  };
}

/** Write one clip with its media, retime and markers. */
function clipOf(clip: IOtioClip, markers: object[]): object {
  return {
    OTIO_SCHEMA: otioSchema("Clip"),
    metadata: clip.weights === undefined
      ? {}
      : { automovie: { weights: clip.weights } },
    name: clip.name,
    source_range: otioRange(clip.range),
    effects:
      clip.scalar === 1
        ? []
        : [
            {
              OTIO_SCHEMA: otioSchema("LinearTimeWarp"),
              metadata: {},
              name: "",
              effect_name: "LinearTimeWarp",
              enabled: true,
              time_scalar: clip.scalar,
            },
          ],
    markers,
    enabled: true,
    media_references: {
      DEFAULT_MEDIA:
        clip.path === null
          ? {
              OTIO_SCHEMA: otioSchema("MissingReference"),
              metadata: {},
              name: "",
              available_range: null,
              available_image_bounds: null,
            }
          : {
              OTIO_SCHEMA: otioSchema("ExternalReference"),
              metadata: {},
              name: "",
              available_range: clip.available === null ? null : otioRange(clip.available),
              available_image_bounds: null,
              // The marks of a query and a fragment belong to the name of the file.
              target_url: encodeURI(clip.path)
                .replaceAll("#", "%23")
                .replaceAll("?", "%3F"),
            },
    },
    active_media_reference_key: "DEFAULT_MEDIA",
  };
}
