import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import type { IAdmitImagesProps } from "./IAdmitImagesProps";
import { decodeDataUri } from "./decodeDataUri";
import { resourceUri } from "./resourceUri";

/**
 * Tells every image without bytes and returns the admitted URI image bytes by
 * source index (`null` for `bufferView` or missing/failed entries) so downstream
 * consumers reuse them without re-decoding inline data URIs or duplicating findings.
 */
export function admitImages({
  images,
  bufferViews,
  resolveResource,
  findings,
}: IAdmitImagesProps): (Uint8Array | null)[] {
  return images.map((image: Record<string, unknown>, index: number): Uint8Array | null =>
    takePart(
      findings,
      (): Uint8Array | null => {
        const path: string = `images[${index}]`;
        if (image.uri === undefined) {
          integerIndex(
            image.bufferView,
            bufferViews.length,
            `${path}.bufferView`,
            true,
          );
          return null;
        }
        const uri: string = resourceUri(image.uri, `${path}.uri`);
        const inline: boolean = uri.startsWith("data:");
        const bytes: Uint8Array | null = inline
          ? decodeDataUri(uri, `${path}.uri`, findings)
          : (resolveResource?.(uri) ?? null);
        if (bytes === null || bytes.byteLength === 0)
          throw new ImportFault(
            `${path}.uri`,
            inline ? "It holds no bytes." : `No bytes were supplied for "${uri}".`,
          );
        return bytes;
      },
      null,
      "No picture is there to draw.",
    ),
  );
}
