/** A tensor of a PyTorch checkpoint, dense in row-major order or coordinate sparse. */
export interface ITorchTensor {
  /** Length of each dimension. */
  shape: number[];

  /** Every element in row-major order, or the stored ones of a sparse tensor. */
  values: Float64Array;

  /** Per dimension, the index of each stored element. Null when dense. */
  indices: Float64Array[] | null;
}
