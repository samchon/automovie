import type { AutoMovieGeometryTypography } from "@automovie/geometry";
import type { IAutoMovieFontSource, IAutoMovieSurfaceGraphicTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { shareFontFindings } from "./shareFontFindings";
import { surfaceGraphics } from "./surfaceGraphics";

type ILedger = AutoMovieGeometryTypography.IFontSourceLedger;

/** A track of a placement that no shot draws, which gives a finding of its own. */
const astray: IAutoMovieSurfaceGraphicTrack = {
  node: "nowhere",
  surface: "face",
  keys: [{ time: 0, graphic: { emission: { kind: "printed" }, background: null, layers: [] } }],
};

describe("shareFontFindings", (): void => {
  /** Records of other files, telling each read of a path. */
  function watchedLedger(onPath: () => void): ILedger {
    return {
      production: "film",
      assets: ["a", "b", "c"].map((name) => ({
        get path(): string { onPath(); return `fonts/${name}.ttf`; },
        digest: `sha256:${"a".repeat(64)}`,
        uses: [],
      })),
    };
  }

  function play(
    fonts: readonly IAutoMovieFontSource[],
    admit: ReturnType<typeof shareFontFindings>,
  ): readonly (readonly (string | number)[])[] {
    const read = surfaceGraphics({ fonts, surfaceGraphics: [astray] }, [], 1, undefined, admit);
    assert.ok(!read.success);
    return read.errors.map(({ segments }) => segments);
  }

  test("a shot that plays again has its fonts checked once and keeps its own findings apart", (): void => {
    let paths: number = 0;
    const ledger: ILedger = watchedLedger(() => { ++paths; });
    const fonts: readonly IAutoMovieFontSource[] = [{ kind: "asset", id: "sign", asset: "fonts/absent.ttf" }];
    const expected = [["fonts", 0, "asset"], ["surfaceGraphics", 0]];
    for (const plays of [4, 8]) {
      paths = 0;
      const admit = shareFontFindings(ledger);
      // A play that added to the shared findings would repeat its track here.
      for (let i: number = 0; i < plays; ++i) assert.deepEqual(play(fonts, admit), expected);
      assert.ok(paths > 0 && paths <= ledger.assets.length, `${paths} paths for ${plays} plays`);

      paths = 0;
      for (let i: number = 0; i < plays; ++i) assert.deepEqual(play(fonts, shareFontFindings(ledger)), expected);
      assert.ok(paths > ledger.assets.length, "a check for each play reads the records again");
    }
  });

  test("another list of fonts and another ledger get findings of their own", (): void => {
    const absent: readonly IAutoMovieFontSource[] = [{ kind: "asset", id: "sign", asset: "fonts/absent.ttf" }];
    const none: readonly IAutoMovieFontSource[] = [];
    const ledger: ILedger = watchedLedger(() => undefined);
    const edited: ILedger = {
      production: "film",
      assets: [{
        path: "fonts/absent.ttf",
        digest: `sha256:${"b".repeat(64)}`,
        license: { identifier: "MIT", url: "https://example.invalid/font" },
        uses: [{ production: "film", consumer: { kind: "font", id: "sign" }, reason: "Signs" }],
      }],
    };
    const track = [["surfaceGraphics", 0]];
    const refused = [["fonts", 0, "asset"], ...track];
    const admit = shareFontFindings(ledger);
    assert.deepEqual([absent, none, absent].map((fonts) => play(fonts, admit)), [refused, track, refused]);
    // The records are edited and put back, each in a preparation of its own.
    assert.deepEqual(
      [ledger, edited, ledger].map((records) => play(absent, shareFontFindings(records))),
      [refused, track, refused],
    );
  });
});
