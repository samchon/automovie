import { encodeBase64 } from "../picture-encoding/encodeBase64";
import { encodePlainContent } from "../plain-content/encodePlainContent";

/**
 * Key private lowering work by the complete selected data, including signed zero.
 * No digest or session handle is needed to compare two local definitions.
 */
export function environmentLocalKey(value: unknown): string {
  return encodeBase64(encodePlainContent(value).bytes);
}
