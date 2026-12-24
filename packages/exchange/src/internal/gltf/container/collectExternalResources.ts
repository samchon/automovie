import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieExternalModelResource } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/**
 * Lists every sidecar URI once, in code-unit order.
 *
 * A URI that a later entry declares with another role or length keeps the first
 * ones, with a finding. A buffer that states no valid length has that of its bytes, and
 * without them it is left out, since nothing can be bound to it. Reading the payloads
 * tells both.
 *
 * @param payloads Bytes of each buffer, or null for one that has none.
 */
export function collectExternalResources(
  buffers: readonly Record<string, unknown>[],
  payloads: readonly (Uint8Array | null)[],
  images: readonly Record<string, unknown>[],
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieExternalModelResource[] {
  const byUri: Map<string, IAutoMovieExternalModelResource> = new Map<
    string,
    IAutoMovieExternalModelResource
  >();
  function add(
    { uri }: Record<string, unknown>,
    path: string,
    facts:
      | IAutoMovieExternalModelResource.IBuffer
      | IAutoMovieExternalModelResource.IImage,
  ): void {
    if (typeof uri !== "string" || uri === "" || uri.startsWith("data:"))
      return;
    const prior: IAutoMovieExternalModelResource | undefined = byUri.get(uri);
    if (prior === undefined) byUri.set(uri, { uri, ...facts });
    else if (prior.kind !== facts.kind || prior.byteLength !== facts.byteLength)
      findings.push({
        path,
        reason: `"${uri}" is declared earlier with another role or length, which was kept.`,
      });
  }
  buffers.forEach((buffer: Record<string, unknown>, index: number): void => {
    const { byteLength: stated }: Record<string, unknown> = buffer;
    const byteLength: number =
      typeof stated === "number" && Number.isSafeInteger(stated) && stated > 0
        ? stated
        : (payloads[index]?.byteLength ?? 0);
    if (byteLength > 0)
      add(buffer, `buffers[${index}].uri`, { kind: "buffer", byteLength });
  });
  images.forEach((image: Record<string, unknown>, index: number): void =>
    add(image, `images[${index}].uri`, { kind: "image", byteLength: null }),
  );
  return [...byUri.values()].sort(
    (
      left: IAutoMovieExternalModelResource,
      right: IAutoMovieExternalModelResource,
    ): number => AutoMovieGeometryText.compareCodeUnits(left.uri, right.uri),
  );
}
