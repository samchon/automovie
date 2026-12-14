import type { IHumanSkinTensor } from "./IHumanSkinTensor";

/** Bytes per element of an archive dtype; every size divides the 8-byte alignment. */
export function skinTensorElementSize(
  dtype: IHumanSkinTensor["dtype"],
): number {
  switch (dtype) {
    case "F64":
      return 8;
    case "F32":
    case "I32":
    case "U32":
      return 4;
    case "U16":
    case "I16":
      return 2;
    case "U8":
    case "I8":
      return 1;
  }
}
