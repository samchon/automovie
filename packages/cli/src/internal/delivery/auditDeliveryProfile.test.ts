import type {
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProfile,
  IAutoMovieResolveProductionVideoProfileProps,
} from "@automovie/interface";
import { AutoMovieRenderDelivery } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { writeDeliveryMp4Header } from "../../../../../test/src/support/cli/writeDeliveryMp4Header";
import type { AutoMovieCliRender } from "../../render/AutoMovieCliRender";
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
    await withFile(writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO }), async (file) => {
      const findings: IDeliveryProfileFinding[] = await auditDeliveryProfile({
        render: host.render,
        path: file,
        width: 64,
        height: 48,
        frameRate: [24_000, 1001],
        audio: false,
      });
      assert.deepEqual(findings, []);
    });
    assert.deepEqual(host.resolved, [
      { width: 64, height: 48, frameRate: { numerator: 24_000, denominator: 1001 } },
    ]);
    assert.equal(host.videoChecks.length, 1);
    assert.equal(host.videoChecks[0]!.width, 64);
    assert.equal(host.audioChecks.length, 0);
  });

  test("decomposes a documented refusal into its field, expectation and observation", async () => {
    const host: IHost = createHost({
      video: "unsupported-video-profile.frameRate: expected 24000/1001, observed 24/1.",
      audio: "unsupported-audio-profile.channels: expected 2, observed 1, mono.",
    });
    const bytes: Buffer = writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO, ...SOUND });
    await withFile(bytes, async (file) => {
      assert.deepEqual(await audit(host, file, true), [
        { media: "video", field: "frameRate", expected: "24000/1001", observed: "24/1" },
        { media: "audio", field: "channels", expected: "2", observed: "1, mono" },
      ]);
    });
    assert.equal(host.audioChecks[0]!.channels, 2);
  });

  test("keeps an undocumented refusal whole as a probe finding of its track", async () => {
    const host: IHost = createHost({ video: "the profile table is unavailable" });
    await withFile(writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO }), async (file) => {
      assert.deepEqual(await audit(host, file, false), [
        { media: "video", field: "probe", expected: "a check", observed: "the profile table is unavailable" },
      ]);
    });
  });

  test("requires an audio track exactly when a soundtrack was muxed", async () => {
    const silent: Buffer = writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO });
    const sounding: Buffer = writeDeliveryMp4Header({ movieTimescale: 24, video: VIDEO, ...SOUND });
    await withFile(silent, async (file) => {
      assert.deepEqual(await audit(createHost(), file, true), [
        { media: "audio", field: "track", expected: "one audio track", observed: "none" },
      ]);
    });
    const host: IHost = createHost();
    await withFile(sounding, async (file) => {
      assert.deepEqual(await audit(host, file, false), [
        { media: "audio", field: "track", expected: "no audio track", observed: "mp4a.40.2" },
      ]);
    });
    assert.equal(host.audioChecks.length, 0);
  });

  test("reports an unreadable file as one probe finding without checking a profile", async () => {
    const host: IHost = createHost();
    await withFile(Buffer.from("not an mp4 file"), async (file) => {
      const [finding, ...rest]: IDeliveryProfileFinding[] = await audit(host, file, true);
      assert.deepEqual(rest, []);
      assert.equal(finding?.field, "probe");
      assert.equal(finding.expected, "a readable MP4 file");
    });
    assert.equal(host.videoChecks.length + host.audioChecks.length, 0);
  });
});

interface IHost {
  render: AutoMovieCliRender.IRenderVideoProfileHost;
  resolved: IAutoMovieResolveProductionVideoProfileProps[];
  videoChecks: IAutoMovieAssertProductionVideoProfileProps["actual"][];
  audioChecks: IAutoMovieProductionAudioProbe[];
}

/** A policy that records its inputs and refuses with the given messages. */
function createHost(refuse: { video?: string; audio?: string } = {}): IHost {
  const host: IHost = {
    resolved: [],
    videoChecks: [],
    audioChecks: [],
    render: {
      AutoMovieRenderMp4SrgbColour: SRGB,
      AutoMovieRenderDelivery: {
        resolveVideoProfile: (
          props: IAutoMovieResolveProductionVideoProfileProps,
        ): IAutoMovieProductionVideoProfile => {
          host.resolved.push(props);
          return PROFILE;
        },
        assertVideoProfile: (props: IAutoMovieAssertProductionVideoProfileProps): void => {
          assert.equal(props.expected, PROFILE);
          host.videoChecks.push(props.actual);
          if (refuse.video !== undefined) throw new Error(refuse.video);
        },
        assertAacProfile: (actual: IAutoMovieProductionAudioProbe): void => {
          host.audioChecks.push(actual);
          if (refuse.audio !== undefined) throw new Error(refuse.audio);
        },
      },
    },
  };
  return host;
}

/** A real profile, compared by identity to prove the resolved one is asserted. */
const PROFILE: IAutoMovieProductionVideoProfile = AutoMovieRenderDelivery.resolveVideoProfile({
  width: 64,
  height: 48,
  frameRate: { numerator: 24, denominator: 1 },
});

function audit(
  host: IHost,
  file: string,
  audio: boolean,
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

async function withFile(bytes: Buffer, run: (file: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-profile-"));
  try {
    const file: string = path.join(root, "film.mp4");
    await fs.writeFile(file, bytes);
    await run(file);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
