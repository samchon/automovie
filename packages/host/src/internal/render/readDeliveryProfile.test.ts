import { AutoMovieRenderVideo } from "@automovie/render";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";
import { readDeliveryProfile } from "./readDeliveryProfile";

describe("readDeliveryProfile", () => {
  /** Read one delivery of a production that declares the given ones. */
  function read(
    deliveries: unknown,
    name: string,
  ): AutoMovieHostRender.IDeliveryProfile {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-delivery-"),
    );
    try {
      fs.writeFileSync(
        path.join(root, "package.json"),
        JSON.stringify({ automovie: { deliveries } }),
      );
      return readDeliveryProfile(root, name, AutoMovieRenderVideo.DELIVERY_FORMATS);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  test("offers the shipped deliveries without a declaration", () => {
    assert.equal(read(undefined, "film"), DELIVERY_PROFILES.film);
    assert.equal(read(undefined, "layer"), DELIVERY_PROFILES.layer);
  });

  test("changes only what a declaration names, in a folder of its own", () => {
    assert.deepEqual(
      read(
        { web: { base: "film", suffix: ".web.mp4", crf: 28, checks: ["frozen"] } },
        "web",
      ),
      {
        name: "web",
        folder: "web",
        background: "scene",
        suffix: ".web.mp4",
        encoding: { ...DELIVERY_PROFILES.film.encoding, crf: 28 },
        checks: ["frozen"],
      },
    );
    assert.equal(
      read({ mute: { base: "film", audio: "none" } }, "mute").audio,
      "none",
    );
    assert.deepEqual(read({ sign: { base: "layer" } }, "sign"), {
      ...DELIVERY_PROFILES.layer,
      name: "sign",
      folder: "sign",
    });
  });

  test("takes a shipped format by name, or one written whole", () => {
    const { av1, "prores-hq": prores } = AutoMovieRenderVideo.DELIVERY_FORMATS;
    const web = read({ web: { base: "film", format: "av1", crf: 40 } }, "web");
    assert.equal(web.suffix, ".mp4");
    assert.deepEqual(web.encoding, {
      ...DELIVERY_PROFILES.film.encoding,
      delivery: {
        ...av1,
        video: { ...av1.video, rate: { type: "quality", crf: 40 } },
      },
    });

    // The container of the format names the file, and the delivery the format.
    const { name: _, ...unnamed } = prores;
    const edit = read({ edit: { base: "film", format: unnamed } }, "edit");
    assert.equal(edit.suffix, ".mov");
    assert.deepEqual(edit.encoding.delivery, { ...prores, name: "edit" });
  });

  test("refuses a format that is unknown, malformed or named by another container", () => {
    const { av1 } = AutoMovieRenderVideo.DELIVERY_FORMATS;
    for (const [given, reason] of [
      [{ format: "vp8" }, /format "vp8" is unknown; use h264, hevc-pq/u],
      [{ format: 1 }, /format must be an object/u],
      [{ format: { ...av1, container: "webm" } }, /container must be mp4 or mov/u],
      [
        { format: { ...av1, video: { ...av1.video, pixFmt: "yuv420p" } } },
        /format\.video\.pixFmt is unknown/u,
      ],
      [
        { format: { ...av1, video: { ...av1.video, rate: { type: "lossless" } } } },
        /rate\.type must be quality or bit-rate/u,
      ],
      [{ format: { ...av1, audio: undefined } }, /format\.audio must be an object/u],
      [{ format: "av1", suffix: ".web.mov" }, /suffix must end in \.mp4/u],
      [{ format: "av1", crf: -1 }, /crf must be a number of zero or more/u],
      [{ base: "layer", format: "av1" }, /format does not apply/u],
    ] as const)
      assert.throws(
        () => read({ web: { base: "film", ...given } }, "web"),
        reason,
      );
  });

  test("refuses an unknown name and a malformed declaration", () => {
    for (const [deliveries, name, reason] of [
      [undefined, "web", /"web" is unknown; use film, layer, or declare it/u],
      [[], "web", /deliveries must be an object/u],
      [{ film: { base: "film" } }, "film", /name of a shipped delivery/u],
      [{ Previews: { base: "film" } }, "Previews", /folder is taken/u],
      [{ "a/b": { base: "film" } }, "a/b", /folder is taken/u],
      [{ "..": { base: "film" } }, "..", /cannot name a folder/u],
      [{ web: {} }, "web", /base must be film or layer/u],
      [{ web: { base: "film", codec: "av1" } }, "web", /codec is unknown/u],
      [{ web: { base: "film", suffix: ".webm" } }, "web", /suffix must end in/u],
      [{ web: { base: "film", suffix: "/x.mp4" } }, "web", /suffix must end in/u],
      [{ web: { base: "film", crf: 0 } }, "web", /crf must be a number above 0/u],
      [{ web: { base: "layer", crf: 20 } }, "web", /crf does not apply/u],
      [{ web: { base: "film", audio: false } }, "web", /audio must be film or none/u],
      [{ web: { base: "layer", audio: "film" } }, "web", /a layer carries no sound/u],
      [{ web: { base: "film", checks: ["blur"] } }, "web", /checks must list/u],
    ] as const)
      assert.throws(() => read(deliveries, name), reason);
  });
});
