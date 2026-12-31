import type { IAutoMovieAssetUse, IAutoMovieFontSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieGeometryTypography } from "../../typography/AutoMovieGeometryTypography";
import { makeRng } from "../test/engine/makeRng";
import { validateFontSources } from "./validateFontSources";

type ILedger = AutoMovieGeometryTypography.IFontSourceLedger;
type IRecord = AutoMovieGeometryTypography.IFontSourceRecord;

const DIGEST: string = `sha256:${"a".repeat(64)}`;

/** Path and cause of each finding, in the order they are pushed. */
function findings(sources: readonly IAutoMovieFontSource[], ledger?: ILedger): string[] {
  const found: string[] = [];
  validateFontSources(sources, "$input.fonts", {
    push: (_kind: string, path: string, expected: string): void => {
      const cause: string | undefined = [
        "must be unique", "is not registered", "has no licence", "carries no font use",
      ].find((text) => expected.includes(text));
      found.push(`${path} ${cause}`);
    },
  }, ledger);
  return found;
}

/** Search the records from the last one and the uses from the first one, anew for each font. */
function searchDirectly(sources: readonly IAutoMovieFontSource[], { production, assets }: ILedger): string[] {
  return sources.flatMap((source, at): string[] => {
    const found: string[] = [];
    if (sources.slice(0, at).some(({ id }) => id === source.id))
      found.push(`$input.fonts[${at}].id must be unique`);
    if (source.kind === "embedded") return found;
    const record: IRecord | undefined = [...assets].reverse().find(({ path }) => path === source.asset);
    if (record === undefined) return [...found, `$input.fonts[${at}].asset is not registered`];
    if (record.license === undefined) found.push(`$input.fonts[${at}].asset has no licence`);
    let used: boolean = false;
    for (const use of record.uses)
      if (use.production === production && use.consumer.kind === "font" && use.consumer.id === source.id) {
        used = true;
        break;
      }
    if (!used) found.push(`$input.fonts[${at}].asset carries no font use`);
    return found;
  });
}

describe("validateFontSources", (): void => {
  test("ordered findings agree with a direct search of the same records", (): void => {
    const random: () => number = makeRng(0xf047);
    const pick = <T>(values: readonly T[]): T => values[Math.floor(values.length * random())]!;
    const ids: readonly string[] = ["a", "b", "c", "d"];
    const paths: readonly string[] = ["fonts/a.ttf", "fonts/b.ttf", "fonts/c.ttf"];
    const seen: Set<string> = new Set();
    let clean: number = 0;
    for (let round: number = 0; round < 500; ++round) {
      const sources = Array.from({ length: 1 + Math.floor(5 * random()) }, (): IAutoMovieFontSource =>
        random() < 0.2
          ? { kind: "embedded", id: pick(ids), data: "QUJD", digest: DIGEST, origin: "src/font.ts#build" }
          : { kind: "asset", id: pick(ids), asset: pick(paths) });
      const assets = Array.from({ length: Math.floor(6 * random()) }, (): IRecord => ({
        path: pick(paths),
        digest: DIGEST,
        ...(random() < 0.7 ? { license: { identifier: "MIT", url: "https://example.invalid/font" } } : {}),
        uses: Array.from({ length: Math.floor(6 * random()) }, (): IAutoMovieAssetUse => ({
          production: pick(["p1", "p1", "p2"]),
          consumer: { kind: pick(["font", "font", "model"] as const), id: pick(ids) },
          reason: "Body",
        })),
      }));
      const ledger: ILedger = { production: "p1", assets };
      const expected: string[] = searchDirectly(sources, ledger);
      assert.deepEqual(findings(sources, ledger), expected);
      // Without records only the fonts themselves can be judged.
      assert.deepEqual(findings(sources), expected.filter((finding) => finding.includes("].id")));
      for (const finding of expected) seen.add(finding.replace(/^\S+ /u, ""));
      if (expected.length === 0) ++clean;
    }
    assert.equal(seen.size, 4, "each cause occurs");
    assert.ok(clean > 0);
  });

  test("fonts that share a file read each of its uses once, where separate searches read a triangle", (): void => {
    for (const count of [8, 16]) {
      let reads: number = 0;
      const sources = Array.from({ length: count }, (_, at): IAutoMovieFontSource =>
        ({ kind: "asset", id: `f${at}`, asset: "fonts/a.ttf" }));
      const ledger: ILedger = {
        production: "p1",
        assets: [{
          path: "fonts/a.ttf",
          digest: DIGEST,
          license: { identifier: "MIT", url: "https://example.invalid/font" },
          uses: Array.from({ length: count }, (_, at): IAutoMovieAssetUse => ({
            get production(): string { ++reads; return "p1"; },
            consumer: { kind: "font", id: `f${at}` },
            reason: "Body",
          })),
        }],
      };
      assert.deepEqual(findings(sources, ledger), []);
      assert.ok(reads > 0 && reads <= count, `${reads} of ${count}`);
      reads = 0;
      assert.deepEqual(searchDirectly(sources, ledger), []);
      assert.equal(reads, count * (count + 1) / 2);
    }
  });

  test("a list without font files reads no record, and one font file reads back to its own", (): void => {
    let reads: number = 0;
    const assets: IRecord[] = Array.from({ length: 16 }, (_, at): IRecord => ({
      get path(): string { ++reads; return `fonts/f${at}.ttf`; },
      digest: DIGEST,
      uses: [],
    }));
    const ledger: ILedger = { production: "p1", assets };
    findings([], ledger);
    findings([{ kind: "embedded", id: "a", data: "QUJD", digest: DIGEST, origin: "src/font.ts#build" }], ledger);
    assert.equal(reads, 0);
    findings([{ kind: "asset", id: "a", asset: "fonts/f13.ttf" }], ledger);
    assert.equal(reads, 3);
  });
});
