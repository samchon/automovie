import type {
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieProductionVideoProfile,
  IAutoMovieResolveProductionVideoProfileProps,
} from "@automovie/interface";
import {
  AutoMovieRenderDelivery,
  AutoMovieRenderMp4SrgbColour,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IDeliveryProfileFinding } from "./IDeliveryProfileFinding";
import { auditDeliveryProfile } from "./auditDeliveryProfile";

const SRGB: IAutoMovieProductionVideoProfile["color"] = {
  primaries: 1,
  transfer: 13,
  matrix: 1,
  fullRange: true,
};

const VIDEO = {
  timescale: 24,
  frames: 48,
  delta: 1,
  movieDuration: 48,
  width: 64,
  height: 48,
  colour: SRGB,
};

const SOUND = {
  timescale: 48_000,
  samples: [[94, 1024]] as const,
  aac: { objectType: 2, sampleRate: 48_000, channels: 2 },
};

describe("auditDeliveryProfile", () => {
  test("resolves the expected video profile from the subject raster and exact rate", async () => {
    const host: IHost = createHost();
    await withFile(
      writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO }),
      async (file) => {
        const findings: IDeliveryProfileFinding[] = await auditDeliveryProfile({
          render: host.render,
          path: file,
          width: 64,
          height: 48,
          frameRate: [24_000, 1001],
          audio: 0,
        });
        assert.deepEqual(findings, []);
      },
    );
    // The planned [numerator, denominator] pair becomes the profile's rational rate.
    assert.deepEqual(host.resolved, [
      {
        width: 64,
        height: 48,
        frameRate: { numerator: 24_000, denominator: 1001 },
      },
    ]);
  });

  test("takes the findings of both comparisons as they are", async () => {
    const host: IHost = createHost({
      video: { field: "frameRate", expected: "24000/1001", observed: "24/1" },
      audio: { field: "channels", expected: "2", observed: "1, mono" },
    });
    const bytes: Buffer = writeDeliveryMp4Header({
      movieTimescale: 24,
      video: VIDEO,
      ...SOUND,
    });
    await withFile(bytes, async (file) => {
      assert.deepEqual(await audit(host, file, 1), [
        {
          media: "video",
          field: "frameRate",
          expected: "24000/1001",
          observed: "24/1",
        },
        {
          media: "audio",
          field: "channels",
          expected: "2",
          observed: "1, mono",
        },
      ]);
    });
  });

  test("requires an audio track exactly when a soundtrack was muxed", async () => {
    const silent: Buffer = writeDeliveryMp4Header({
      movieTimescale: 24,
      video: VIDEO,
    });
    const sounding: Buffer = writeDeliveryMp4Header({
      movieTimescale: 24,
      video: VIDEO,
      ...SOUND,
    });
    await withFile(silent, async (file) => {
      assert.deepEqual(await audit(createHost(), file, 1), [
        {
          media: "audio",
          field: "track",
          expected: "one audio track",
          observed: "none",
        },
      ]);
    });
    await withFile(sounding, async (file) => {
      assert.deepEqual(await audit(createHost(), file, 0), [
        {
          media: "audio",
          field: "track",
          expected: "no audio track",
          observed: "mp4a.40.2",
        },
      ]);
    });
  });

  test("lists the tracks of a file that holds more than the encoder writes", async () => {
    // Two languages of sound, and a picture track of another codec.
    const picture: Buffer = writeMp4Track({
      handler: "vide",
      timescale: 24,
      times: [[48, 1]],
      entry: writeMp4Box("hvc1", Buffer.alloc(78)),
    });
    const [english, korean]: Buffer[] = ["eng", "kor"].map(
      (language: string): Buffer =>
        writeMp4Track({
          handler: "soun",
          timescale: 48_000,
          language,
          times: [[94, 1024]],
          entry: writeMp4Box("Opus", Buffer.alloc(28)),
        }),
    );
    const file: Buffer = writeMp4Box(
      "moov",
      writeMp4Movie(24, picture, english!, korean!),
    );
    await withFile(file, async (path) => {
      const codec: IDeliveryProfileFinding = {
        media: "video",
        field: "codec",
        expected: "h264",
        observed: "hvc1",
      };
      // The profile's own check judges the codec, as every other fact.
      const refusing: IHost = createHost();
      const policy = refusing.render.AutoMovieRenderDelivery;
      policy.compareVideoProfile = (props) =>
        AutoMovieRenderDelivery.compareVideoProfile(props).slice(0, 1);
      for (const [audio, expected] of [
        [1, "one audio track"],
        [0, "no audio track"],
        [3, "3 audio tracks"],
      ] as const)
        assert.deepEqual(await audit(refusing, path, audio), [
          codec,
          {
            media: "audio",
            field: "track",
            expected,
            observed: "Opus (eng), Opus (kor)",
          },
        ]);
      // As many tracks as were muxed: each is compared with the sound profile.
      const channels: IDifference = { field: "channels", expected: "2", observed: "1" };
      const judging: IHost = createHost({ audio: channels });
      assert.deepEqual(
        (await audit(judging, path, 2)).filter(
          ({ media }: IDeliveryProfileFinding): boolean => media === "audio",
        ),
        [
          { media: "audio", ...channels },
          { media: "audio", ...channels },
        ],
      );
    });
    await withFile(
      writeMp4Box("moov", writeMp4Movie(24, picture, picture)),
      async (path) => {
        assert.deepEqual(await audit(createHost(), path, 0), [
          {
            media: "video",
            field: "track",
            expected: "one video track",
            observed: "hvc1 (und), hvc1 (und)",
          },
        ]);
      },
    );
  });

  test("refuses each nonconforming header Render's own policy judges at its own field", async () => {
    // 241 frames at 24 fps: one header per refusal, each differing from the conforming one in one box.
    const video = { ...VIDEO, frames: 241, movieDuration: 241 };
    const render: AutoMovieHostRender.IRenderVideoProfileHost = {
      AutoMovieRenderMp4SrgbColour,
      AutoMovieRenderDelivery,
    };
    async function fields(
      header: typeof video & Record<string, unknown>,
    ): Promise<string[]> {
      return withFile(
        writeDeliveryMp4Header({ movieTimescale: 24, video: header }),
        async (file) =>
          (
            await auditDeliveryProfile({
              render,
              path: file,
              width: 64,
              height: 48,
              frameRate: [24, 1],
              audio: 0,
            })
          ).map(
            (finding: IDeliveryProfileFinding): string =>
              `${finding.media}.${finding.field}`,
          ),
      );
    }
    assert.deepEqual(
      [
        await fields(video),
        await fields({ ...video, colour: undefined as never }),
        await fields({
          ...video,
          matrix: [0, 65_536, 0, -65_536, 0, 0, 0, 0, 1_073_741_824],
        }),
        await fields({ ...video, edit: { segment: 241, mediaTime: 1024 } }),
        await fields({
          ...video,
          aspect: [1, 1],
          offsets: Array.from({ length: 241 }, (): number => 1),
        }),
      ],
      [
        [],
        ["video.color.container.kind", "video.color.resolved.kind"],
        ["video.trackMatrix"],
        ["video.presentation.edits"],
        ["video.samples.firstCts", "video.samples.lastCts"],
      ],
    );
  });

  test("reports an unreadable file as one probe finding", async () => {
    // Refusing policies would add findings if any profile were checked.
    const host: IHost = createHost({
      video: { field: "width", expected: "64", observed: "0" },
    });
    await withFile(Buffer.from("not an mp4 file"), async (file) => {
      const [finding, ...rest]: IDeliveryProfileFinding[] = await audit(
        host,
        file,
        1,
      );
      assert.deepEqual(rest, []);
      assert.equal(finding?.field, "probe");
      assert.equal(finding.expected, "a readable MP4 file");
    });
  });
});

interface IHost {
  render: AutoMovieHostRender.IRenderVideoProfileHost;
  resolved: IAutoMovieResolveProductionVideoProfileProps[];
}

type IDifference = Omit<IDeliveryProfileFinding, "media">;

/** A policy that records the profiles it resolves and finds the given differences. */
function createHost(refuse: { video?: IDifference; audio?: IDifference } = {}): IHost {
  const host: IHost = {
    resolved: [],
    render: {
      AutoMovieRenderMp4SrgbColour: SRGB,
      AutoMovieRenderDelivery: {
        resolveVideoProfile: (
          props: IAutoMovieResolveProductionVideoProfileProps,
        ): IAutoMovieProductionVideoProfile => {
          host.resolved.push(props);
          return PROFILE;
        },
        compareVideoProfile: (
          props: IAutoMovieAssertProductionVideoProfileProps,
        ): IDeliveryProfileFinding[] => {
          assert.equal(props.expected, PROFILE);
          return refuse.video === undefined ? [] : [{ media: "video", ...refuse.video }];
        },
        compareAacProfile: (): IDeliveryProfileFinding[] =>
          refuse.audio === undefined ? [] : [{ media: "audio", ...refuse.audio }],
      },
    },
  };
  return host;
}

/** A real profile, compared by identity to prove the resolved one is compared. */
const PROFILE: IAutoMovieProductionVideoProfile =
  AutoMovieRenderDelivery.resolveVideoProfile({
    width: 64,
    height: 48,
    frameRate: { numerator: 24, denominator: 1 },
  });

function audit(
  host: IHost,
  file: string,
  audio: number,
): Promise<IDeliveryProfileFinding[]> {
  return auditDeliveryProfile({
    render: host.render,
    path: file,
    width: 64,
    height: 48,
    frameRate: [24, 1],
    audio,
  });
}

async function withFile<T>(
  bytes: Buffer,
  run: (file: string) => Promise<T>,
): Promise<T> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-profile-"),
  );
  try {
    const file: string = path.join(root, "film.mp4");
    await fs.writeFile(file, bytes);
    return await run(file);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
