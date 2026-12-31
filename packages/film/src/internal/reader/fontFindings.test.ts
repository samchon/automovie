import type { IAutoMovieAssetProvenance, IAutoMovieFontSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFindings } from "../diagnostics/IFindings";
import { fontFindings } from "./fontFindings";

const DIGEST: string = `sha256:${"a".repeat(64)}`;
const EMBEDDED = { kind: "embedded", data: "QUJD", digest: DIGEST, origin: "src/font.ts#build" } as const;

/** The record of a font file that one font may use in the production `film`. */
function recorded(path: string, id: string): IAutoMovieAssetProvenance {
  return {
    path,
    digest: DIGEST,
    license: { identifier: "MIT", url: "https://example.invalid/font" },
    uses: [{ production: "film", consumer: { kind: "font", id }, reason: "Signs" }],
  };
}

function places({ errors }: IFindings): readonly unknown[] {
  return errors.map(({ segments, value }) => [segments, value]);
}

describe("fontFindings", (): void => {
  test("tells every fault at the field of its font, blank ids first", (): void => {
    const { license: _, ...unlicensed } = recorded("fonts/unlicensed.ttf", "elsewhere");
    const fonts: readonly IAutoMovieFontSource[] = [
      { ...EMBEDDED, id: "good" },
      { ...EMBEDDED, id: "bad", data: "Q", digest: "sha256:A", origin: " " },
      { ...EMBEDDED, id: "good" },
      { ...EMBEDDED, id: " " },
      { ...EMBEDDED, id: " " },
      { kind: "asset", id: "sign", asset: "fonts/sign.ttf" },
      { kind: "asset", id: "absent", asset: "fonts/absent.ttf" },
      { kind: "asset", id: "poster", asset: "fonts/unlicensed.ttf" },
    ];
    const found: IFindings = fontFindings(fonts, {
      production: "film", assets: [recorded("fonts/sign.ttf", "sign"), unlicensed],
    });
    assert.deepEqual(places(found), [
      [["fonts", 3, "id"], " "],
      [["fonts", 1, "data"], "Q"],
      [["fonts", 1, "digest"], "sha256:A"],
      [["fonts", 1, "origin"], " "],
      [["fonts", 2, "id"], "good"],
      [["fonts", 4, "id"], " "],
      [["fonts", 6, "asset"], "fonts/absent.ttf"],
      [["fonts", 7, "asset"], "fonts/unlicensed.ttf"],
      [["fonts", 7, "asset"], "fonts/unlicensed.ttf"],
    ]);
    assert.match(found.errors[6]!.expected, /not registered/u);
    assert.match(found.errors[7]!.expected, /no licence/u);
    assert.match(found.errors[8]!.expected, /no font use for "poster" in production "film"/u);
    assert.deepEqual(found.warnings, []);
  });

  test("unknown records give one warning for all font files, and known empty records refuse each file", (): void => {
    const embedded: IAutoMovieFontSource = { ...EMBEDDED, id: "good" };
    const fonts: readonly IAutoMovieFontSource[] = [
      { kind: "asset", id: "sign", asset: "fonts/sign.ttf" },
      embedded,
      { kind: "asset", id: "poster", asset: "fonts/poster.ttf" },
    ];
    const unknown: IFindings = fontFindings(fonts);
    assert.deepEqual(unknown.errors, []);
    assert.deepEqual(
      unknown.warnings.map(({ severity, segments, value }) => [severity, segments, value]),
      [["warning", ["fonts"], ["sign", "poster"]]],
    );
    const empty: IFindings = fontFindings(fonts, { production: "film", assets: [] });
    assert.deepEqual(places(empty), [
      [["fonts", 0, "asset"], "fonts/sign.ttf"],
      [["fonts", 2, "asset"], "fonts/poster.ttf"],
    ]);
    assert.deepEqual(empty.warnings, []);
    // A list without files needs no records.
    assert.deepEqual(fontFindings([embedded]), { errors: [], warnings: [] });
  });
});
