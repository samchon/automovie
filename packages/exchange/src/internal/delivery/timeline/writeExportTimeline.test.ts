import assert from "node:assert/strict";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportTimeline,
  IAutoMovieExportTimelineShots,
  IAutoMovieProductionFrameRate,
  IAutoMovieSequenceClipKey,
  IAutoMovieSequenceDisplay,
  IAutoMovieTransition,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../export/AutoMovieExport";

const FPS: IAutoMovieProductionFrameRate = { numerator: 24, denominator: 1 };

/** One play or gap entry of a cut in output frames of 24 per second. */
type IEntry = IPlay | IGap;

interface IPlay {
  shot: string;
  frames: number;
  offset?: number;
  rate?: number;
  transition?: Omit<IAutoMovieTransition, "location">;
}

interface IGap {
  gap: string;
  frames: number;
}

/** Lay `items` end to end with central spans and adjacent transition handles. */
function cutOf(items: readonly IEntry[]): {
  cut: IAutoMovieCompilerFilm.ICutEntry[];
  entries: IAutoMovieSequenceDisplay.IEntry[];
  duration: number;
} {
  const entries: IAutoMovieSequenceDisplay.IEntry[] = [];
  const cut: IAutoMovieCompilerFilm.ICutEntry[] = [];
  let cursorFrames: number = 0;
  let firstLive: number = 0;
  for (const [index, item] of items.entries()) {
    const startFrame: number = cursorFrames;
    const endFrame: number = startFrame + item.frames;
    cursorFrames = endFrame;
    const start: number = startFrame / 24;
    const end: number = endFrame / 24;
    const endLive: number = Math.ceil(endFrame - 1e-9);
    const liveFrames: readonly [number, number] = [firstLive, endLive];
    firstLive = endLive;
    if ("gap" in item) {
      const entry: IAutoMovieSequenceDisplay.IEntry = {
        type: "gap",
        entryId: item.gap,
        start,
        end,
        activeStart: start,
        activeEnd: end,
        play: null,
        filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
        frames: item.frames,
      };
      entries.push(entry);
      cut.push({ ...entry, liveFrames });
      continue;
    }
    const previous: IEntry | undefined = items[index - 1];
    const incoming: Omit<IAutoMovieTransition, "location"> | null =
      previous !== undefined && "shot" in previous
        ? (previous.transition ?? null)
        : null;
    const outgoing: Omit<IAutoMovieTransition, "location"> | null =
      item.transition ?? null;
    const playbackRate: number = item.rate ?? 1;
    const activeStart: number = start - (incoming?.inOffset ?? 0);
    const activeEnd: number = end + (outgoing?.outOffset ?? 0);
    const centralStart: number = item.offset ?? 0;
    const centralDuration: number = (end - start) * playbackRate;
    const centralEnd: number = centralStart + centralDuration;
    const trimStart: number =
      centralStart - (incoming?.inOffset ?? 0) * playbackRate;
    const trimEnd: number =
      centralEnd + (outgoing?.outOffset ?? 0) * playbackRate;
    const entry: IAutoMovieSequenceDisplay.IEntry = {
      type: "play",
      entryId: `play-${index}`,
      start,
      end,
      activeStart,
      activeEnd,
      filler: null,
      play: {
        shotId: item.shot,
        playbackRate,
        central: {
          start: centralStart,
          end: centralEnd,
          duration: centralDuration,
        },
        trim: {
          start: trimStart,
          end: trimEnd,
          duration: trimEnd - trimStart,
        },
        played: activeEnd - activeStart,
        transition: outgoing,
      },
    };
    entries.push(entry);
    cut.push({ ...entry, liveFrames });
  }
  return { cut, entries, duration: cursorFrames / 24 };
}

function propsOf(
  items: readonly IEntry[],
  media: IAutoMovieExportTimeline["media"],
  change: Partial<IAutoMovieExportTimeline> = {},
): IAutoMovieExportTimeline {
  const { cut, entries, duration } = cutOf(items);
  return {
    name: "Cut",
    frameRate: FPS,
    cut,
    sequence: {
      id: "cut",
      name: null,
      rate: change.frameRate ?? FPS,
      duration,
      entries,
    },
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
function write(
  props: IAutoMovieExportTimeline,
  options?: AutoMovieExport.ITimelineOptions,
): {
  losses: IAutoMovieExportTimeline.ILoss[];
  timeline: any;
  video: any[];
} {
  const result: ReturnType<typeof AutoMovieExport.timeline> =
    AutoMovieExport.timeline(props, options);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.equal(result.warnings, undefined);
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

  test("addresses a file whose name holds the marks of a query, a fragment and an escape", (): void => {
    const { video } = write(
      propsOf([{ shot: "a", frames: 24 }], { type: "delivered", path: "takes/shot #1? 50%.mp4" }),
    );
    assert.equal(
      video[0].media_references.DEFAULT_MEDIA.target_url,
      "takes/shot%20%231%3F%2050%25.mp4",
    );
  });

  test("leaves the baked blends, retimes and covered entries out of the delivered film", (): void => {
    const { video } = write(
      propsOf(
        [
          {
            shot: "a",
            frames: 24.25,
            rate: 2,
            transition: { kind: "fade", inOffset: 0, outOffset: 0.25 },
          },
          {
            shot: "b",
            frames: 0.25,
            transition: { kind: "crossDissolve", inOffset: 0, outOffset: 0.25 },
          },
          { shot: "c", frames: 23.5 },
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

  test("writes a dissolve that reads adjacent takes past their clips, and reports one frame too few", (): void => {
    const plays: IPlay[] = [
      {
        shot: "a",
        frames: 36,
        offset: 1,
        transition: { kind: "crossDissolve", inOffset: 0, outOffset: 0.5 },
      },
      { shot: "b", frames: 36 },
    ];
    function media(frames: number): IAutoMovieExportTimelineShots {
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

    // Symmetrical handles also check the incoming take's head handle.
    const symmetric: IPlay[] = [
      {
        shot: "a",
        frames: 36,
        offset: 1,
        transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.5 },
      },
      { shot: "b", frames: 36, offset: 0.25 },
    ];
    const headOk = write(
      propsOf(symmetric, { type: "shots", shots: { a: take(72), b: take(42) } }),
    );
    assert.deepEqual(headOk.losses, []);
    assert.deepEqual(
      [headOk.video[1].in_offset.value, headOk.video[1].out_offset.value],
      [6, 12],
    );
    assert.deepEqual(
      write(
        propsOf(symmetric, {
          type: "shots",
          shots: { a: take(72), b: { ...take(42), start: 0.125 } },
        }),
      ).losses.map(({ kind, path }) => [kind, path]),
      [["handle", "cut[1]"]],
    );
  });

  test("writes a gap as an OpenTimelineIO gap over per-shot takes", (): void => {
    const { video, losses } = write(
      propsOf(
        [{ shot: "a", frames: 24 }, { gap: "black", frames: 12 }, { shot: "b", frames: 24 }],
        { type: "shots", shots: { a: take(24), b: take(24) } },
      ),
    );
    assert.deepEqual(losses, []);
    assert.deepEqual(
      video.map((item: any): unknown => [item.OTIO_SCHEMA, item.name, ...rangeOf(item.source_range)]),
      [
        ["Clip.2", "0:a", 0, 24, 24, 24],
        ["Gap.1", "1:black", 0, 24, 12, 24],
        ["Clip.2", "2:b", 0, 24, 24, 24],
      ],
    );
  });

  test("lays each layer on a video track of its own above the entries", (): void => {
    function layer(id: string, laid: readonly [string, number, number, object?][]): IAutoMovieSequenceDisplay.ILayer {
      return {
        id,
        clips: laid.map(([shotId, first, end, more], index): IAutoMovieSequenceDisplay.IClip => {
          const [start, close]: readonly [number, number] = [first / 24, end / 24];
          const range = { start: 1, end: 1 + close - start, duration: close - start };
          return {
            type: "play", entryId: `${id}-${index}`, filler: null, start, end: close, activeStart: start, activeEnd: close,
            play: { shotId, playbackRate: 1, central: range, trim: range, played: close - start, transition: null },
            ...more,
          };
        }),
      };
    }
    const weights: readonly IAutoMovieSequenceClipKey[] = [{ at: 0, weight: 0.5 }];
    function written(media: IAutoMovieExportTimeline["media"], layers: IAutoMovieSequenceDisplay.ILayer[]) {
      const plain = propsOf([{ shot: "a", frames: 48 }], media);
      const { timeline, losses } = write({ ...plain, sequence: { ...plain.sequence, layers } });
      return {
        losses: losses.map(({ kind, path }) => [kind, path]),
        tracks: timeline.tracks.children.map((track: any): unknown => [
          track.kind, track.name,
          track.children.map((item: any): unknown => [item.OTIO_SCHEMA, item.name, ...rangeOf(item.source_range), item.metadata]),
        ]),
      };
    }
    const shots: IAutoMovieExportTimelineShots = { type: "shots", shots: { a: take(48), b: take(72) } };
    const layers = [
      layer("title", [["b", 6, 18], ["b", 24, 48, { weights: [{ at: 0, weight: 1 }] }]]),
      layer("inset", [["b", 0, 12, { weights }]]),
    ];
    assert.deepEqual(written(shots, layers), {
      losses: [["layer", "sequence.layers[1].clips[0]"]],
      tracks: [
        ["Video", "Video", [["Clip.2", "0:a", 0, 24, 48, 24, {}]]],
        ["Video", "title", [
          ["Gap.1", "", 0, 24, 6, 24, {}], ["Clip.2", "1:b", 24, 24, 12, 24, {}],
          ["Gap.1", "", 0, 24, 6, 24, {}], ["Clip.2", "2:b", 24, 24, 24, 24, {}],
        ]],
        ["Video", "inset", [["Clip.2", "3:b", 24, 24, 12, 24, { automovie: { weights } }]]],
      ],
    });
    // The film shows the layers already, so their clips read its own frames without a loss.
    const film = written({ type: "delivered", path: "film.mp4" }, layers);
    assert.deepEqual(film.losses, []);
    assert.deepEqual(film.tracks.map(([kind, name]: string[]) => [kind, name]),
      [["Video", "Video"], ["Video", "title"], ["Video", "inset"], ["Audio", "Audio"]]);
    assert.deepEqual(film.tracks[2][2], [["Clip.2", "3:b", 0, 24, 12, 24, {}]]);
    // A clip is seen from where its layer is free, further into its shot, and one that is hidden whole is left out.
    const crossing = written(shots, [layer("title", [["b", 0, 12], ["b", 6, 24], ["b", 6, 12]])]);
    assert.deepEqual(crossing.losses, [
      ["layer", "sequence.layers[0].clips[1]"], ["layer", "sequence.layers[0].clips[2]"],
    ]);
    assert.deepEqual(crossing.tracks[1][2].map((item: unknown[]) => item.slice(1, 5)), [["1:b", 24, 24, 12], ["2:b", 30, 24, 12]]);
  });

  test("states a fade and a missing take as losses", (): void => {
    const { video, losses } = write(
      propsOf(
        [
          {
            shot: "a",
            frames: 24,
            transition: { kind: "fade", inOffset: 0, outOffset: 1 },
          },
          { shot: "b", frames: 48 },
        ],
        { type: "shots", shots: { a: take(48) } },
      ),
    );
    assert.deepEqual(losses.map(({ kind, path }) => [kind, path]), [
      ["media", "cut[1]"],
      ["transition", "sequence.entries[0].play.transition"],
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
      ["frame", "cut[0].play.central.start"],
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
    for (const count of [8, 16]) {
      let reads = 0;
      const markers = Array.from({ length: count }, (_, i) => ({
        ...marker(1, 30, 36), id: String(i), get entry() { ++reads; return 1; },
      }));
      const many = write(propsOf(plays, { type: "shots", shots: { a: take(24), b: take(72) } }, { markers }));
      assert.deepEqual(many.video[1].markers.map((m: { metadata: { automovie: { marker: string } } }) =>
        m.metadata.automovie.marker), markers.map(({ id }) => id));
      assert.ok(reads <= 2 * count);
    }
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

  test("nests the reference implementation's schemas at their newest versions", (): void => {
    const { timeline } = write(
      propsOf(
        [
          {
            shot: "a",
            frames: 18,
            transition: { kind: "crossDissolve", inOffset: 0, outOffset: 0.25 },
          },
          { shot: "b", frames: 24 },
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

  test("writes the older clip that a recipient names, with its one media reference", (): void => {
    const props = propsOf([{ shot: "a", frames: 24 }], {
      type: "delivered",
      path: "film.mp4",
    });
    const [clip] = write(props, { schemas: { Clip: 1 } }).video;
    assert.equal(clip.OTIO_SCHEMA, "Clip.1");
    assert.deepEqual(
      [clip.media_reference.OTIO_SCHEMA, clip.media_reference.target_url],
      ["ExternalReference.1", "film.mp4"],
    );
    assert.equal("media_references" in clip, false);
    assert.equal("active_media_reference_key" in clip, false);
    const newest = write(props, { schemas: { Clip: 2 } });
    assert.deepEqual(newest.timeline, write(props).timeline);
    const unknown: readonly Record<string, number>[] = [
      { Clip: 7 }, { Clip: 1.5 }, { Title: 1 }, { toString: 1 },
    ];
    for (const schemas of unknown) {
      const result = AutoMovieExport.timeline(props, { schemas });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      assert.deepEqual(
        result.warnings?.map(({ kind, path }): string[] => [kind, path]),
        [["policy", `schemas["${Object.keys(schemas)[0]}"]`]],
      );
      assert.deepEqual(
        JSON.parse(new TextDecoder().decode(result.value.file.bytes)),
        newest.timeline,
      );
    }
  });

  test("writes the color and the comment that a marker is given, and none by itself", (): void => {
    const mark = {
      id: "tip",
      label: "Tip-off",
      startSeconds: 0,
      endSeconds: 0,
      entry: 0,
      shot: "a",
      retainedStartSeconds: 0,
      retainedEndSeconds: 0,
      outputStartSeconds: 0,
      outputEndSeconds: 0,
    };
    const props = propsOf(
      [{ shot: "a", frames: 24 }],
      { type: "delivered", path: "film.mp4" },
      { markers: [mark, { ...mark, id: "end" }] },
    );
    const plain = write(props).video[0].markers;
    assert.deepEqual(
      plain.map((marker: any): boolean => "color" in marker || "comment" in marker),
      [false, false],
    );
    const given = write(props, {
      marker: ({ id }) => (id === "tip" ? { color: "RED", comment: "Too early" } : {}),
    }).video[0].markers;
    assert.deepEqual(
      given.map((marker: any): unknown => [marker.color, marker.comment]),
      [["RED", "Too early"], [undefined, undefined]],
    );
    // The edit's own color stands where the caller states none.
    const own = write({ ...props, markers: [{ ...mark, color: "CYAN", comment: "Keep" }] }, {
      marker: () => ({ comment: "Cut" }),
    }).video[0].markers;
    assert.deepEqual([own[0].color, own[0].comment], ["CYAN", "Cut"]);
  });

  test("tells a foreign sequence, rows that miss a frame and a path that escapes, and follows the rows", (): void => {
    const good = propsOf([{ shot: "a", frames: 24 }, { shot: "b", frames: 24 }], {
      type: "delivered",
      path: "film.mp4",
    });
    const expected = write(good).timeline;
    function told(change: object): { paths: string[] | undefined; timeline: any } {
      const result = AutoMovieExport.timeline({ ...good, ...change });
      if (!result.success) assert.fail(JSON.stringify(result.errors));
      return {
        paths: result.warnings?.map(({ path }): string => path),
        timeline: JSON.parse(new TextDecoder().decode(result.value.file.bytes)),
      };
    }
    // The second row starts where the first one ends, at frame 24 and not 25.
    assert.deepEqual(
      told({ cut: [good.cut[0]!, { ...good.cut[1]!, liveFrames: [25, 48] }] }),
      { paths: ["cut[1].liveFrames"], timeline: expected },
    );
    const first = good.sequence.entries[0]!;
    assert.equal(first.type, "play");
    assert.deepEqual(
      told({
        sequence: {
          ...good.sequence,
          entries: [
            {
              ...first,
              play: {
                ...first.play,
                transition: { kind: "crossDissolve", inOffset: 0, outOffset: 0.25 },
              },
            },
            good.sequence.entries[1]!,
          ],
        },
      }),
      { paths: ["cut[0]"], timeline: expected },
    );
    for (const [path, url] of [
      ["/film.mp4", "/film.mp4"], ["C:/film.mp4", "C:/film.mp4"], ["../film.mp4", "../film.mp4"],
      ["a\\film.mp4", "a/film.mp4"], ["", undefined],
    ]) {
      const { paths, timeline } = told({ media: { type: "delivered", path } });
      assert.deepEqual(paths, ["media.path"], path);
      const media: any = timeline.tracks.children[0].children[0].media_references.DEFAULT_MEDIA;
      assert.deepEqual(
        [media.OTIO_SCHEMA, media.target_url],
        [url === undefined ? "MissingReference.1" : "ExternalReference.1", url],
      );
    }
    // Without a row there is nothing to write.
    const empty = AutoMovieExport.timeline({ ...good, cut: [], sequence: { ...good.sequence, entries: [] } });
    assert.ok(!empty.success);
    assert.deepEqual(empty.errors.map(({ path }): string => path), ["cut"]);
  });
});
