import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { formatCount } from "../../text/formatCount";
import { integerIndex } from "../properties/integerIndex";
import { nonNegativeInteger } from "../properties/nonNegativeInteger";
import { positiveInteger } from "../properties/positiveInteger";

/**
 * Checks the range of every buffer view.
 *
 * @returns The records in source order, with `null` for one without bytes. A buffer
 *   without bytes gives no finding here, because its own told the loss.
 */
export function admitBufferViews(
  values: readonly Record<string, unknown>[],
  buffers: readonly Record<string, unknown>[],
  payloads: readonly (Uint8Array | null)[],
  findings: IAutoMovieGltfInspection.IFinding[],
): (Record<string, unknown> | null)[] {
  return values.map(
    (
      view: Record<string, unknown>,
      index: number,
    ): Record<string, unknown> | null =>
      takePart(
        findings,
        (): Record<string, unknown> | null => {
          const path: string = `bufferViews[${index}]`;
          integerIndex(view.buffer, payloads.length, `${path}.buffer`, true);
          positiveInteger(view.byteLength, `${path}.byteLength`);
          nonNegativeInteger(view.byteOffset ?? 0, `${path}.byteOffset`);
          if (view.byteStride !== undefined)
            admitStride(view.byteStride, `${path}.byteStride`, findings);
          const payload: Uint8Array | null =
            payloads[view.buffer as number] ?? null;
          if (payload === null) return null;
          const end: number =
            ((view.byteOffset as number | undefined) ?? 0) +
            (view.byteLength as number);
          if (end > payload.byteLength)
            throw new ImportFault(
              path,
              `It ends at byte ${end} of a buffer with ${formatCount(payload.byteLength, "byte")}.`,
            );
          const { byteLength: declared }: Record<string, unknown> =
            buffers[view.buffer as number]!;
          if (typeof declared === "number" && end > declared)
            findings.push({
              path,
              reason: `It ends at byte ${end}, past the declared length ${declared} of its buffer. The bytes there were read.`,
            });
          return view;
        },
        null,
        "Nothing that it stores was read.",
      ),
  );
}

/** Takes any whole stride that parts elements, and tells one the format forbids. */
function admitStride(
  stride: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  positiveInteger(stride, path);
  if (
    (stride as number) < 4 ||
    (stride as number) > 252 ||
    (stride as number) % 4 !== 0
  )
    findings.push({
      path,
      reason: `glTF allows multiples of 4 from 4 to 252. The stride ${stride as number} was used as written.`,
    });
}
