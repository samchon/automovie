import type {
  IAutoMovieExportError,
  IAutoMovieExportTimeline,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMovieProductionFrameRate,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IOtioClip } from "./IOtioClip";
import { checkExportTimeline } from "./checkExportTimeline";
import { otioRange } from "./otioRange";
import { otioTime } from "./otioTime";
import { planOtioClips } from "./planOtioClips";

/**
 * Write a finished cut as OpenTimelineIO 0.18.1 JSON.
 *
 * The delivered film becomes a video and an audio track over the one file.
 * Per-shot takes become one video track whose clips keep their media, blends
 * and retimes. Schema names, versions and fields follow the writers of
 * AcademySoftwareFoundation/OpenTimelineIO 363d71e8a9 (Apache-2.0).
 */
export function writeExportTimeline(
  props: IAutoMovieExportTimeline,
): IAutoMovieResult<
  IAutoMovieExportTimeline.IDelivery,
  IAutoMovieExportError,
  null
> {
  const errors: IAutoMovieExportError[] = checkExportTimeline(props);
  if (errors.length !== 0) return { success: false, value: null, errors };
  const { frameRate, media }: IAutoMovieExportTimeline = props;
  const { clips, losses }: ReturnType<typeof planOtioClips> =
    planOtioClips(props);

  const marked: Map<number, object[]> = new Map(
    clips
      .filter(({ kind }: IOtioClip): boolean => kind === "clip")
      .map(({ entry }: IOtioClip): [number, object[]] => [entry, []]),
  );
  for (const [index, marker] of props.markers.entries()) {
    const clip: IOtioClip | undefined = clips.find(
      ({ kind, entry }: IOtioClip): boolean =>
        kind === "clip" && entry === marker.entry,
    );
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
    const rate: IAutoMovieProductionFrameRate = clip.range.startRate;
    marked.get(clip.entry)!.push(markerOf(marker, {
      start:
        clip.range.start +
        Math.round(
          ((first - clip.first) * rate.numerator * frameRate.denominator) /
            (rate.denominator * frameRate.numerator),
        ),
      startRate: rate,
      duration: end - first,
      durationRate: frameRate,
    }));
  }

  function track(kind: "Video" | "Audio"): object {
    return {
      OTIO_SCHEMA: "Track.1",
      metadata: {},
      name: kind,
      source_range: null,
      effects: [],
      markers: [],
      enabled: true,
      children: clips.flatMap((clip: IOtioClip): object[] => [
        ...(clip.transition === null
          ? []
          : [transitionOf(clip.transition, frameRate)]),
        clip.kind === "gap"
          ? gapOf(clip)
          : clipOf(clip, kind === "Video" ? marked.get(clip.entry)! : []),
      ]),
      kind,
    };
  }
  const document: object = {
    OTIO_SCHEMA: "Timeline.1",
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
      OTIO_SCHEMA: "Stack.1",
      metadata: {},
      name: "tracks",
      source_range: null,
      effects: [],
      markers: [],
      enabled: true,
      children:
        media.type === "delivered"
          ? [track("Video"), track("Audio")]
          : [track("Video")],
    },
  };
  return {
    success: true,
    value: {
      file: {
        name: "timeline.otio",
        mimeType: "application/json",
        bytes: new TextEncoder().encode(JSON.stringify(document, null, 2)),
      },
      losses,
    },
  };
}

/** The frame an output second falls on. */
function frameOf(seconds: number, rate: IAutoMovieProductionFrameRate): number {
  return Math.round((seconds * rate.numerator) / rate.denominator);
}

/** Write a retained marker play on its clip's clock. */
function markerOf(
  marker: IAutoMoviePlaybackEditorialMarker,
  range: IOtioClip["range"],
): object {
  return {
    OTIO_SCHEMA: "Marker.2",
    metadata: { automovie: { marker: marker.id, shot: marker.shot } },
    name: marker.label,
    color: "GREEN",
    marked_range: otioRange(range),
  };
}

/** Write a blend around the cut before its clip. */
function transitionOf(
  { kind, inFrames, outFrames }: IOtioClip.ITransition,
  rate: IAutoMovieProductionFrameRate,
): object {
  return {
    OTIO_SCHEMA: "Transition.1",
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
    OTIO_SCHEMA: "Gap.1",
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
    OTIO_SCHEMA: "Clip.2",
    metadata: {},
    name: clip.name,
    source_range: otioRange(clip.range),
    effects:
      clip.scalar === 1
        ? []
        : [
            {
              OTIO_SCHEMA: "LinearTimeWarp.1",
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
              OTIO_SCHEMA: "MissingReference.1",
              metadata: {},
              name: "",
              available_range: null,
              available_image_bounds: null,
            }
          : {
              OTIO_SCHEMA: "ExternalReference.1",
              metadata: {},
              name: "",
              available_range: otioRange(clip.available!),
              available_image_bounds: null,
              target_url: encodeURI(clip.path),
            },
    },
    active_media_reference_key: "DEFAULT_MEDIA",
  };
}
