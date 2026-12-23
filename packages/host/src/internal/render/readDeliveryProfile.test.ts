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
      return readDeliveryProfile(root, name);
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
    assert.deepEqual(read({ sign: { base: "layer" } }, "sign"), {
      ...DELIVERY_PROFILES.layer,
      name: "sign",
      folder: "sign",
    });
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
      [{ web: { base: "film", checks: ["blur"] } }, "web", /checks must list/u],
    ] as const)
      assert.throws(() => read(deliveries, name), reason);
  });
});
