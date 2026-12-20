import assert from "node:assert/strict";
import type {
  IAutoMovieDeliveredCutEntry,
  IAutoMovieExportTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../export/AutoMovieExport";

const FPS: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };

/** One entry of a cut in output frames of 24 per second. */
interface IPlay {
  shot: string;
  frames: number;
  offset?: number;
  rate?: number;
  transition?: NonNullable<IAutoMovieSequenceDisplay.IEntry["transition"]>;
}

/** Lay `plays` end to end, each transition pulling its entry forward. */
function cutOf(plays: readonly IPlay[]): {
  cut: IAutoMovieDeliveredCutEntry[];
  shots: IAutoMovieSequenceDisplay["shots"];
} {
  const starts: number[] = [];
  let end: number = 0;
  for (const play of plays) {
    const start: number = end - 24 * (play.transition?.duration ?? 0);
    starts.push(start);
    end = start + play.frames;
  }
  return {
    cut: plays.map((play: IPlay, index: number): IAutoMovieDeliveredCutEntry => ({
      entry: index,
      shot: play.shot,
      start: starts[index]! / 24,
      played: play.frames / 24,
      offset: play.offset ?? 0,
      ...(play.rate === undefined ? {} : { playbackRate: play.rate }),
      liveFrames: [starts[index]!, starts[index + 1] ?? end],
    })),
    shots: plays.map((play: IPlay): IAutoMovieSequenceDisplay.IEntry => ({
      shot: play.shot,
      trim: null,
      transition: play.transition ?? null,
      ...(play.rate === undefined ? {} : { playbackRate: play.rate }),
    })),
  };
}

function propsOf(
  plays: readonly IPlay[],
  media: IAutoMovieExportTimeline["media"],
  change: Partial<IAutoMovieExportTimeline> = {},
): IAutoMovieExportTimeline {
  const { cut, shots } = cutOf(plays);
  return {
    name: "Cut",
    schema: "0.18.1",
    frameRate: FPS,
    cut,
    sequence: { id: "cut", name: null, fps: 24, shots },
    markers: [],
    media,
    ...change,
  };
}

/** A take of `frames` frames at 24 per second from shot second zero. */
function take(frames: number): IAutoMovieExportTimeline.IShot {
  return {
    path: "takes/one.mp4",
    start: 0,
    duration: frames / 24,
    frameRate: FPS,
  };
}

// The document is read back as plain JSON, as a recipient reads it.
function write(props: IAutoMovieExportTimeline): {
  losses: IAutoMovieExportTimeline.ILoss[];
  timeline: any;
  video: any[];
} {
  const result: ReturnType<typeof AutoMovieExport.timeline> =
    AutoMovieExport.timeline(props);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const timeline: any = JSON.parse(
    new TextDecoder().decode(result.value.file.bytes),
  );
  return {
    losses: result.value.losses,
    timeline,
    video: timeline.tracks.children[0].children,
  };
}

function rangeOf(range: any): number[] {
  return [
    range.start_time.value,
    range.start_time.rate,
    range.duration.value,
    range.duration.rate,
  ];
}

describe("AutoMovieExport.timeline", (): void => {
  test("tiles the delivered film with one video and one audio clip per live entry", (): void => {
    const { timeline, losses, video } = write(
      propsOf(
        [
          { shot: "drive", frames: 420 },
          { shot: "bench", frames: 360 },
          { shot: "drive", frames: 1200 },
        ],
        { type: "delivered", path: "videos/film one.mp4" },
      ),
    );
    assert.deepEqual(losses, []);
    assert.deepEqual(
      timeline.tracks.children.map((track: any): string => track.kind),
      ["Video", "Audio"],
    );
    assert.deepEqual(
      timeline.tracks.children[1].children.map((clip: any): unknown =>
        rangeOf(clip.source_range),
      ),
      video.map((clip: any): unknown => rangeOf(clip.source_range)),
    );
    assert.deepEqual(
      video.map((clip: any): unknown => [
        clip.name,
        ...rangeOf(clip.source_range),
        clip.media_references.DEFAULT_MEDIA.target_url,
      ]),
      [
        ["0:drive", 0, 24, 420, 24, "videos/film%20one.mp4"],
        ["1:bench", 420, 24, 360, 24, "videos/film%20one.mp4"],
        ["2:drive", 780, 24, 1200, 24, "videos/film%20one.mp4"],
      ],
    );
  });

  test("leaves the baked blends, retimes and covered entries out of the delivered film", (): void => {
    const { video } = write(
      propsOf(
        [
          { shot: "a", frames: 24, rate: 2 },
          { shot: "b", frames: 12, transition: { kind: "fade", duration: 0.5 } },
          { shot: "c", frames: 24, transition: { kind: "crossDissolve", duration: 0.5 } },
        ],
        { type: "delivered", path: "film.mp4" },
      ),
    );
    assert.deepEqual(
      video.map((clip: any): unknown => [clip.OTIO_SCHEMA, clip.name, clip.effects]),
      [
        ["Clip.2", "0:a", []],
        ["Clip.2", "2:c", []],
      ],
    );
  });

  test("writes a dissolve that reads the outgoing take past its clip, and reports one frame too few", (): void => {
    const plays: IPlay[] = [
      { shot: "a", frames: 48, offset: 1 },
      { shot: "b", frames: 36, transition: { kind: "crossDissolve", duration: 0.5 } },
    ];
    function media(frames: number): IAutoMovieExportTimeline.IShots {
      return { type: "shots", shots: { a: take(frames), b: take(36) } };
    }
    const { video, losses } = write(propsOf(plays, media(72)));
    assert.deepEqual(losses, []);
    const [outgoing, blend, incoming] = video;
    assert.deepEqual(rangeOf(outgoing.source_range), [24, 24, 36, 24]);
    assert.deepEqual(rangeOf(incoming.source_range), [0, 24, 36, 24]);
    assert.deepEqual(
      [
        blend.OTIO_SCHEMA,
        blend.transition_type,
        blend.in_offset.value,
        blend.out_offset.value,
      ],
      ["Transition.1", "SMPTE_Dissolve", 0, 12],
    );
    assert.deepEqual(
      write(propsOf(plays, media(71))).losses.map(({ kind, path }) => [kind, path]),
      [["handle", "cut[0]"]],
    );
  });

  test("states a fade and a missing take as losses", (): void => {
    const { video, losses } = write(
      propsOf(
        [
          { shot: "a", frames: 48 },
          { shot: "b", frames: 48, transition: { kind: "fade", duration: 1 } },
        ],
        { type: "shots", shots: { a: take(48) } },
      ),
    );
    assert.deepEqual(losses.map(({ kind, path }) => [kind, path]), [
      ["media", "cut[1]"],
      ["transition", "sequence.shots[1].transition"],
    ]);
    assert.equal(video[1].transition_type, "Custom_Transition");
    assert.equal(video[1].metadata.automovie.kind, "fade");
    assert.equal(
      video[2].media_references.DEFAULT_MEDIA.OTIO_SCHEMA,
      "MissingReference.1",
    );
  });

  test("retimes only what the take has not already played", (): void => {
    const plays: IPlay[] = [{ shot: "a", frames: 24, offset: 2, rate: 2 }];
    const raw = write(
      propsOf(plays, { type: "shots", shots: { a: take(96) } }),
    ).video[0];
    // Two shot seconds per output second from shot second 2, media frame 48.
    assert.deepEqual(rangeOf(raw.source_range), [48, 24, 24, 24]);
    assert.deepEqual(
      [raw.effects[0].OTIO_SCHEMA, raw.effects[0].time_scalar],
      ["LinearTimeWarp.1", 2],
    );
    const baked = write(
      propsOf(plays, {
        type: "shots",
        shots: { a: { ...take(48), playbackRate: 2 } },
      }),
    ).video[0];
    assert.deepEqual(rangeOf(baked.source_range), [24, 24, 24, 24]);
    assert.deepEqual(baked.effects, []);
  });

  test("reads a take on its own clock and reports a boundary between its frames", (): void => {
    const shot: IAutoMovieExportTimeline.IShot = {
      path: "a.mov",
      start: 0.5,
      duration: 4,
      frameRate: { numerator: 30, denominator: 1 },
    };
    const props = propsOf([{ shot: "a", frames: 24, offset: 1 }], {
      type: "shots",
      shots: { a: shot },
    });
    const exact = write(props);
    assert.deepEqual(exact.losses, []);
    assert.deepEqual(rangeOf(exact.video[0].source_range), [15, 30, 24, 24]);
    const between = write(
      propsOf([{ shot: "a", frames: 24, offset: 1.01 }], {
        type: "shots",
        shots: { a: shot },
      }),
    );
    assert.deepEqual(between.losses.map(({ kind, path }) => [kind, path]), [
      ["frame", "cut[0].offset"],
    ]);
    assert.equal(between.video[0].source_range.start_time.value, 15);
  });

  test("marks each retained play on its clip's clock and reports one outside every clip", (): void => {
    const plays: IPlay[] = [
      { shot: "a", frames: 24 },
      { shot: "b", frames: 48, offset: 1 },
    ];
    function marker(entry: number, first: number, end: number) {
      return {
        id: "tip",
        label: "Tip-off",
        startSeconds: 0,
        endSeconds: 0,
        entry,
        shot: plays[entry]!.shot,
        retainedStartSeconds: 0,
        retainedEndSeconds: 0,
        outputStartSeconds: first / 24,
        outputEndSeconds: end / 24,
      };
    }
    const { video, losses } = write(
      propsOf(
        plays,
        { type: "shots", shots: { a: take(24), b: take(72) } },
        { markers: [marker(1, 30, 36), marker(0, 40, 40)] },
      ),
    );
    const [mark] = video[1].markers;
    // Six frames into a clip that starts at media frame 24.
    assert.deepEqual(rangeOf(mark.marked_range), [30, 24, 6, 24]);
    assert.deepEqual(
      [mark.OTIO_SCHEMA, mark.name, mark.metadata.automovie.marker],
      ["Marker.2", "Tip-off", "tip"],
    );
    assert.deepEqual(losses.map(({ kind, path }) => [kind, path]), [
      ["marker", "markers[1]"],
    ]);
  });

  test("keeps a 24000/1001 rate exact in metadata and equal inputs byte-equal", (): void => {
    const props = propsOf(
      [{ shot: "a", frames: 24 }],
      { type: "delivered", path: "film.mp4" },
      { frameRate: { numerator: 24_000, denominator: 1001 } },
    );
    const { timeline, video } = write(props);
    assert.deepEqual(timeline.metadata.automovie.frameRate, {
      numerator: 24_000,
      denominator: 1001,
    });
    assert.equal(video[0].source_range.duration.rate, 24_000 / 1001);
    assert.deepEqual(AutoMovieExport.timeline(props), AutoMovieExport.timeline(props));
  });

  test("nests the reference implementation's schemas at the 0.18.1 versions", (): void => {
    const { timeline } = write(
      propsOf(
        [
          { shot: "a", frames: 24 },
          { shot: "b", frames: 24, transition: { kind: "crossDissolve", duration: 0.25 } },
        ],
        { type: "shots", shots: { a: take(24), b: take(24) } },
      ),
    );
    function schemas(value: unknown): unknown {
      if (Array.isArray(value)) return value.map(schemas);
      if (value === null || typeof value !== "object") return undefined;
      return Object.fromEntries(
        Object.entries(value).flatMap(([key, child]): [string, unknown][] => {
          if (key === "OTIO_SCHEMA") return [[key, child]];
          const nested: unknown = schemas(child);
          return nested === undefined ||
            (Array.isArray(nested)
              ? nested.length === 0
              : Object.keys(nested as object).length === 0)
            ? []
            : [[key, nested]];
        }),
      );
    }
    const range = {
      OTIO_SCHEMA: "TimeRange.1",
      duration: { OTIO_SCHEMA: "RationalTime.1" },
      start_time: { OTIO_SCHEMA: "RationalTime.1" },
    };
    const clip = {
      OTIO_SCHEMA: "Clip.2",
      source_range: range,
      media_references: {
        DEFAULT_MEDIA: {
          OTIO_SCHEMA: "ExternalReference.1",
          available_range: range,
        },
      },
    };
    // OpenTimelineIO tests/sample_data/transition.otio, its Clip.1 raised to
    // the Clip.2 of CORE_VERSION_MAP's 0.18.1 row.
    assert.deepEqual(schemas(timeline), {
      OTIO_SCHEMA: "Timeline.1",
      tracks: {
        OTIO_SCHEMA: "Stack.1",
        children: [
          {
            OTIO_SCHEMA: "Track.1",
            children: [
              clip,
              {
                OTIO_SCHEMA: "Transition.1",
                in_offset: { OTIO_SCHEMA: "RationalTime.1" },
                out_offset: { OTIO_SCHEMA: "RationalTime.1" },
              },
              clip,
            ],
          },
        ],
      },
    });
  });

  test("refuses another schema family, a foreign sequence, rows that miss a frame and a path that escapes", (): void => {
    const good = propsOf([{ shot: "a", frames: 24 }, { shot: "b", frames: 24 }], {
      type: "delivered",
      path: "film.mp4",
    });
    function refuse(change: object): string[] {
      const result = AutoMovieExport.timeline({ ...good, ...change });
      assert.equal(result.success, false);
      return result.success ? [] : result.errors.map(({ path }) => path);
    }
    assert.deepEqual(refuse({ schema: "0.19.0" }), ["schema"]);
    assert.deepEqual(
      refuse({ cut: [good.cut[0]!, { ...good.cut[1]!, liveFrames: [25, 48] }] }),
      ["cut[1].liveFrames"],
    );
    assert.deepEqual(
      refuse({
        sequence: {
          ...good.sequence,
          shots: [
            good.sequence.shots[0]!,
            {
              ...good.sequence.shots[1]!,
              transition: { kind: "crossDissolve", duration: 0.25 },
            },
          ],
        },
      }),
      ["cut[1]"],
    );
    assert.deepEqual(refuse({ cut: [], sequence: { ...good.sequence, shots: [] } }), ["cut"]);
    for (const path of ["/film.mp4", "C:/film.mp4", "../film.mp4", "a\\film.mp4", ""])
      assert.deepEqual(refuse({ media: { type: "delivered", path } }), ["media.path"], path);
  });
});
