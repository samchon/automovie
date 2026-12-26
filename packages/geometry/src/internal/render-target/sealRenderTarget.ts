import {
  IAutoMovieRenderTarget,
  IAutoMovieRenderTargetAsset,
  IAutoMovieRenderTargetRenderer,
  IAutoMovieRenderTargetSettings,
  type IAutoMovieSealRenderTarget,
} from "@automovie/interface";

import { canonicalize } from "../canonical-json/canonicalize";
import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";
import { digestRenderText } from "../render-id-encoding/digestRenderText";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/**
 * Validate render target settings and asset SHA-256 digests, sort assets by
 * UTF-16 code unit, and seal the canonical JSON payload with SHA-256.
 *
 * @reference RFC 8785 (JSON Canonicalization Scheme, JCS); NIST FIPS PUB 180-4
 *   (SHA-256).
 */
export function sealRenderTarget(
  props: IAutoMovieSealRenderTarget.IProps,
): IAutoMovieRenderTarget {
  const renderer: IAutoMovieRenderTargetRenderer = props.renderer;
  const settings: IAutoMovieRenderTargetSettings = { ...props.settings };
  for (const [field, value] of [
    ["api", renderer.api],
    ["vendor", renderer.vendor],
    ["device", renderer.device],
  ] as const)
    if (value.trim().length === 0)
      throw new Error(`render target renderer.${field} must be non-blank`);
  for (const [field, value] of [
    ["width", settings.width],
    ["height", settings.height],
  ] as const)
    if (!Number.isSafeInteger(value) || value <= 0)
      throw new Error(
        `render target settings.${field} must be a positive integer, but was ${value}`,
      );
  for (const [field, value] of [
    ["pixelRatio", settings.pixelRatio],
    ["exposure", settings.exposure],
  ] as const)
    if (!(value > 0 && value < Infinity))
      throw new Error(
        `render target settings.${field} must be above zero, but was ${value}`,
      );
  const assets: IAutoMovieRenderTargetAsset[] = [...props.assets].sort(
    (
      left: IAutoMovieRenderTargetAsset,
      right: IAutoMovieRenderTargetAsset,
    ): number => compareCodeUnits(left.path, right.path),
  );
  const paths: Set<string> = new Set<string>();
  for (const asset of assets) {
    if (asset.path.trim().length === 0)
      throw new Error("render target asset path must be non-blank");
    if (paths.has(asset.path))
      throw new Error(
        `render target asset "${asset.path}" is declared more than once`,
      );
    paths.add(asset.path);
    if (SHA256_DIGEST_PATTERN.test(asset.digest) === false)
      throw new Error(
        `render target asset "${asset.path}" must carry one exact lowercase SHA-256 digest, but carried "${asset.digest}"`,
      );
  }
  if (SHA256_DIGEST_PATTERN.test(props.textureDigest) === false)
    throw new Error(
      "render target textureDigest must carry one exact lowercase SHA-256 digest",
    );
  const protocol: IAutoMovieRenderTarget["protocol"] =
    "automovie.render-target.v4";
  return {
    protocol,
    textureDigest: props.textureDigest,
    renderer,
    settings,
    assets,
    digest: digestRenderText(
      // The whole record, so a new setting changes the identity by itself.
      canonicalize({
        protocol,
        textureDigest: props.textureDigest,
        renderer,
        settings,
        assets,
      }),
    ),
  };
}
