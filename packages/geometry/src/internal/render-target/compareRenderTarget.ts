import {
  IAutoMovieRenderTarget,
  IAutoMovieRenderTargetAsset,
  type IAutoMovieCompareRenderTarget,
  type IAutoMovieRenderTargetDrift,
} from "@automovie/interface";

import { canonicalize } from "../canonical-json/canonicalize";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/**
 * Structural diff of two render target records using RFC 8785 canonical JSON
 * formatting and deterministic UTF-16 code-unit ordering of drift entries.
 *
 * @reference RFC 8785 (JSON Canonicalization Scheme, JCS).
 */
export function compareRenderTarget(
  props: IAutoMovieCompareRenderTarget.IProps,
): IAutoMovieCompareRenderTarget.IResult {
  const reported: IAutoMovieRenderTarget = props.reported;
  const current: IAutoMovieRenderTarget = props.current;
  const drift: IAutoMovieRenderTargetDrift[] = [];
  function compare(field: string, left: unknown, right: unknown): void {
    if (isRecord(left) && isRecord(right)) {
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)]))
        compare(field === "" ? key : `${field}.${key}`, left[key], right[key]);
      return;
    }
    const [was, is]: string[] = [left, right].map((value) =>
      value === undefined
        ? "absent"
        : typeof value === "object"
          ? canonicalize(value)
          : String(value),
    );
    if (was !== is) drift.push({ field, reported: was!, current: is! });
  }
  // Every field of both records counts, so a new setting cannot be forgotten.
  // Assets are compared by path below, and the digest follows from the rest.
  const { assets: _reported, digest: _was, ...before } = reported;
  const { assets: _current, digest: _is, ...after } = current;
  compare("", before, after);
  const currentAssets: Map<string, string> = new Map(
    current.assets.map(
      (asset: IAutoMovieRenderTargetAsset): [string, string] => [
        asset.path,
        asset.digest,
      ],
    ),
  );
  for (const asset of reported.assets)
    compare(
      `assets["${asset.path}"]`,
      asset.digest,
      currentAssets.get(asset.path) ?? "absent",
    );
  const reportedAssets: Map<string, string> = new Map(
    reported.assets.map(
      (asset: IAutoMovieRenderTargetAsset): [string, string] => [
        asset.path,
        asset.digest,
      ],
    ),
  );
  for (const asset of current.assets)
    if (!reportedAssets.has(asset.path))
      drift.push({
        field: `assets["${asset.path}"]`,
        reported: "absent",
        current: asset.digest,
      });
  drift.sort(
    (
      left: IAutoMovieRenderTargetDrift,
      right: IAutoMovieRenderTargetDrift,
    ): number => compareCodeUnits(left.field, right.field),
  );
  return { fresh: drift.length === 0, drift };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
