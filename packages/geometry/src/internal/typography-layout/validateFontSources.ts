import type {
  IAutoMovieFontSource,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type { AutoMovieGeometryTypography } from "../../typography/AutoMovieGeometryTypography";
import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";
import { findRefusedEligibility } from "../model-validation/findRefusedEligibility";
import { isPaddedBase64 } from "../picture-encoding/isPaddedBase64";

type IRecord = AutoMovieGeometryTypography.IFontSourceRecord;

interface IFontUses {
  next: number;
  ids: Set<string>;
}

export function validateFontSources(
  sources: readonly IAutoMovieFontSource[] | undefined,
  path: string,
  collector: IAutoMovieViolationAppendSink,
  ledger?: AutoMovieGeometryTypography.IFontSourceLedger,
): void {
  if (sources === undefined) return;
  let records: Map<string, IRecord> | undefined;
  let assets: readonly IRecord[] | undefined;
  let unread: number = 0;
  let usesByRecord: Map<IRecord, IFontUses> | undefined;
  // Several IDs can adopt the same file. Resume at the first unread use
  // and retain only font IDs for this production.
  function hasUse(record: IRecord, id: string, production: string): boolean {
    const uses: IRecord["uses"] = record.uses;
    if (uses.length <= 1 || sources?.length === 1)
      return uses.some((use) => use.production === production &&
        use.consumer.kind === "font" && use.consumer.id === id);
    usesByRecord ??= new Map();
    let seen: IFontUses | undefined = usesByRecord.get(record);
    if (!seen) {
      seen = { next: 0, ids: new Set() };
      usesByRecord.set(record, seen);
    }
    if (seen.ids.has(id)) return true;
    while (seen.next < uses.length) {
      const use: IRecord["uses"][number] = uses[seen.next++]!;
      if (use.production !== production || use.consumer.kind !== "font") continue;
      seen.ids.add(use.consumer.id);
      if (use.consumer.id === id) return true;
    }
    return false;
  }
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
      if (!isPaddedBase64(source.data))
        collector.push(
          "type",
          `${at}.data`,
          "embedded font data must be nonempty padded standard base64 without a data: prefix",
          source.data.slice(0, 32),
        );
      if (!SHA256_DIGEST_PATTERN.test(source.digest))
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

    if (ledger === undefined) return;
    const pathOfAsset: string = source.asset;
    if (records === undefined || assets === undefined) {
      records = new Map();
      assets = ledger.assets;
      unread = assets.length;
    }
    // Walk backwards so duplicate paths keep the last declared asset.
    let record: IRecord | undefined = records.get(pathOfAsset);
    while (record === undefined && unread > 0) {
      const asset: IRecord = assets[--unread]!;
      const key: string = asset.path;
      if (records.has(key)) continue;
      records.set(key, asset);
      if (key === pathOfAsset) record = asset;
    }
    if (record === undefined) {
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${pathOfAsset}" is not registered in the project asset ledger; register its path, digest, licence and font use`,
        pathOfAsset,
      );
      return;
    }
    if (record.license === undefined)
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${pathOfAsset}" has no licence in its provenance; a font file needs a licence record`,
        pathOfAsset,
      );
    const refused: string | null = findRefusedEligibility(
      record,
      ledger.production,
    );
    if (refused !== null)
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${pathOfAsset}" may not be used: ${refused}`,
        pathOfAsset,
      );
    if (!hasUse(record, source.id, ledger.production))
      collector.push(
        "type",
        `${at}.asset`,
        `font asset "${pathOfAsset}" carries no font use for "${source.id}" in production "${ledger.production}"; add the exact typed ledger entry`,
        pathOfAsset,
      );
  });
}
