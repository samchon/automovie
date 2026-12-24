import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import type { IAdmitImagesProps } from "./IAdmitImagesProps";
import { decodeDataUri } from "./decodeDataUri";
import { resourceUri } from "./resourceUri";

/**
 * Tells every image without bytes. The program that draws decodes the others and
 * shows a material without the missing ones.
 */
export function admitImages({
  images,
  bufferViews,
  resolveResource,
  findings,
}: IAdmitImagesProps): void {
  images.forEach((image: Record<string, unknown>, index: number): void =>
    takePart(
      findings,
      (): void => {
        const path: string = `images[${index}]`;
        if (image.uri === undefined) {
          integerIndex(
            image.bufferView,
            bufferViews.length,
            `${path}.bufferView`,
            true,
          );
          return;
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
      },
      undefined,
      "No picture is there to draw.",
    ),
  );
}
