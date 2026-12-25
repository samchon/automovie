import {
  IAutoMovieRenderTarget,
  IAutoMovieRenderTargetAsset,
  type IAutoMovieCompareRenderTarget,
  type IAutoMovieSealRenderTarget,
} from "@automovie/interface";

import {
  digestRenderText,
} from "../internal/render-id-encoding/digestRenderText";
import {
  hashRenderId32,
} from "../internal/render-id-encoding/hashRenderId32";
import { compareRenderTarget as compareRenderTargetInternal } from "../internal/render-target/compareRenderTarget";
import { renderTargetAssets as renderTargetAssetsInternal } from "../internal/render-target/renderTargetAssets";
import { renderTargetSummary as renderTargetSummaryInternal } from "../internal/render-target/renderTargetSummary";
import { sealRenderTarget as sealRenderTargetInternal } from "../internal/render-target/sealRenderTarget";
import {
  compareCodeUnits,
} from "../internal/text-order/compareCodeUnits";

/** Public operations for Auto Movie Engine Render Target. */
export namespace AutoMovieGeometryRenderTarget {
  /**
   * SHA-256 over a UTF-8 string, in pure TypeScript.
   *
   * The engine cannot reach `node:crypto`: the viewer bundles the engine into a
   * browser, so a Node built-in here would break the one consumer that has to
   * agree with the capture path byte for byte. It also cannot reach
   * `SubtleCrypto`, which is asynchronous and unavailable outside a secure
   * context, and a digest that is sometimes a promise is a digest no
   * synchronous evidence path can use.
   *
   * The string is encoded by `utf8Bytes` and digested by
   * `AutoMovieGeometryPicture.digestAutoMovieBytes`, the FIPS 180-4 algorithm
   * with no variation, so the same text hashes to the same `sha256:` digest as
   * `createHash("sha256")` does on the capture side, and the test suite proves
   * exactly that against Node's implementation rather than against a stored
   * expectation of this code's own output.
   */
  export function autoMovieRenderDigest(text: string): string {
    return digestRenderText(text);
  }

  /** Hash UTF-8 bytes into an unsigned 32-bit FNV-1a palette seed. */
  export function autoMovieRenderHash32(text: string): number {
    return hashRenderId32(text);
  }

  /** Assets shorthand: pair paths with digests already proved elsewhere. */
  export function autoMovieRenderTargetAssets(
    entries: Readonly<Record<string, string>>,
  ): IAutoMovieRenderTargetAsset[] {
    return renderTargetAssetsInternal(entries);
  }

  /** Read the reported and current digests, for a one-line staleness log. */
  export function autoMovieRenderTargetSummary(
    props: IAutoMovieCompareRenderTarget.IProps,
  ): string {
    return renderTargetSummaryInternal(props);
  }

  /**
   * Compare two strings by UTF-16 code unit.
   *
   * Relational comparison uses the same code-unit order as the native default
   * string sort, without locale collation. This named comparator also applies
   * that order to ids extracted from records on every host.
   */
  export function compareAutoMovieRenderIds(
    left: string,
    right: string,
  ): number {
    return compareCodeUnits(left, right);
  }

  /**
   * Tell whether what was measured on one target still holds on another.
   *
   * A measurement belongs to one renderer that draws given bytes at a given size.
   * Each field in which the two targets differ is named.
   */
  export function compareAutoMovieRenderTarget(
    props: IAutoMovieCompareRenderTarget.IProps,
  ): IAutoMovieCompareRenderTarget.IResult {
    return compareRenderTargetInternal(props);
  }

  /**
   * Seal one render target: the renderer, its settings, and the exact asset
   * bytes a frame will read.
   *
   * The digest hashes explicit-position JSON tuples, so object property order
   * and embedded tabs/newlines do not collapse different renderer/asset fields.
   * Assets are sorted by UTF-16 code unit rather than locale collation.
   *
   * Buffer dimensions, ratio/exposure, shadow policy, nonblank renderer fields,
   * unique asset paths and SHA spellings are admitted here. Closed policy and
   * boolean field shapes are a caller structural-admission premise.
   */
  export function sealAutoMovieRenderTarget(
    props: IAutoMovieSealRenderTarget.IProps,
  ): IAutoMovieRenderTarget {
    return sealRenderTargetInternal(props);
  }
}
