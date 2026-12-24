import type { IHumanSkinHeader } from "./IHumanSkinHeader";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";

/** Read the contiguous tensor directory in the metadata's original traversal order. */
export class HumanSkinTensorReader {
  private count: number = 0;
  private used: number = 0;

  public constructor(
    private readonly header: IHumanSkinHeader,
    private readonly size: number,
  ) {}

  public read(
    key: string,
    reference: string,
    encoding: unknown,
  ): IHumanSkinTensor {
    const name: `${string}.${number}` = `${key}.${this.count++}`;
    const tensor: IHumanSkinTensor | undefined = this.header[name];
    if (
      reference !== name ||
      !tensor ||
      !this.admits(key, tensor.dtype, encoding)
    )
      throw new Error("Invalid prepared skin tensor reference");
    const length: number = tensor.shape[0];
    const begin: number = this.used + ((8 - (this.used % 8)) % 8);
    const next: number = begin + length * skinTensorElementSize(tensor.dtype);
    if (!Array.isArray(tensor.shape) || tensor.shape.length !== 1 ||
        !Number.isSafeInteger(length) || length < 0 ||
        !Array.isArray(tensor.data_offsets) || tensor.data_offsets.length !== 2 ||
        tensor.data_offsets[0] !== begin || tensor.data_offsets[1] !== next || next > this.size)
      throw new Error("Invalid prepared skin tensor bounds");
    this.used = next;
    return tensor;
  }

  public finish(): void {
    if (
      this.used !== this.size ||
      this.count !== Object.keys(this.header).length - 1
    )
      throw new Error("Unconsumed prepared skin data");
  }

  private admits(
    key: string,
    dtype: IHumanSkinTensor["dtype"],
    encoding: unknown,
  ): boolean {
    const base: IHumanSkinTensor["dtype"] | null = skinTensorType(key);
    if (base === null) return false;
    switch (encoding) {
      case undefined:
        return dtype === base || (key === "boneIndices" && dtype === "U8") ||
          (key === "indices" && dtype === "U16");
      case "f64-chart":
        return key === "coordinates" && dtype === "U8";
      case "f32-planes":
        return key === "positions" && dtype === "U8";
      case "step-planes":
        return (key === "positions" || key === "normals") && dtype === "U8";
      case "u32-deltas":
        return key === "indices" && dtype === "U8";
      case "u16-norm":
        return key === "weights" && dtype === "U16";
      case "u8-norm":
      case "sparse-u8-rgb":
        return key === "colors" && dtype === "U8";
      case "oct16":
      case "snorm16-2":
        return key === "normals" && dtype === "I16";
      default:
        return false;
    }
  }
}
