import type { IAutoMovieAssetProvenance, IAutoMovieAssetUse, IAutoMovieFontSource, IAutoMovieViolationAppendSink } from "@automovie/interface";
import type { AutoMovieEngineTypography } from "../../typography/AutoMovieEngineTypography";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import { BASE64 } from "./BASE64";

export function validateFontSources(
  sources: readonly IAutoMovieFontSource[] | undefined,
  path: string,
  collector: IAutoMovieViolationAppendSink,
  ledger?: AutoMovieEngineTypography.IFontSourceLedger,
): void {
  if (sources === undefined) return;
  const records: Map<string, IAutoMovieAssetProvenance> | undefined =
    ledger === undefined
      ? undefined
      : new Map(
          ledger.assets.map(
            (
              asset: IAutoMovieAssetProvenance,
            ): [string, IAutoMovieAssetProvenance] => [asset.path, asset],
          ),
        );
  const ids: Set<string> = new Set();
  sources.forEach((source: IAutoMovieFontSource, index: number): void => {
    const at: string = `${path}[${index}]`;
    if (ids.has(source.id))
      collector.push(
        "type",
        `${at}.id`,
        `font source id "${source.id}" must be unique among the shot's fonts`,
        source.id,
      );
    ids.add(source.id);

    if (source.kind === "embedded") {
      if (source.data.length === 0 || !BASE64.test(source.data))
        collector.push(
          "type",
          `${at}.data`,
          "embedded font data must be nonempty padded standard base64 without a data: prefix",
          source.data.slice(0, 32),
        );
      if (!AutoMovieEngineSha256DigestPattern.test(source.digest))
        collector.push(
          "type",
          `${at}.digest`,
          "embedded font digest must be sha256: and 64 lowercase hexadecimal digits",
          source.digest,
        );
      if (source.origin.trim() === "")
        collector.push(
          "type",
          `${at}.origin`,
          "embedded font origin must name the production source file and function that build the bytes",
          source.origin,
        );
      return;
    }

    if (records === undefined || ledger === undefined) return;
    const record: IAutoMovieAssetProvenance | undefined = records.get(
      source.asset,
    );
    if (record === undefined) {
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${source.asset}" is not registered in the project asset ledger; register its path, digest, licence and font use`,
        source.asset,
      );
      return;
    }
    if (record.license === undefined)
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${source.asset}" has no licence in its provenance; a font file needs a licence record`,
        source.asset,
      );
    if (
      !record.uses.some(
        (use: IAutoMovieAssetUse): boolean =>
          use.production === ledger.production &&
          use.consumer.kind === "font" &&
          use.consumer.id === source.id,
      )
    )
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${source.asset}" carries no font use for "${source.id}" in production "${ledger.production}"; add the exact typed ledger entry`,
        source.asset,
      );
  });
}
