/** A rank-one safetensors entry with offsets relative to the data start. */
export interface IHumanSkinTensor {
  dtype: "F64" | "F32" | "I32" | "U32" | "U16" | "I16" | "U8" | "I8";
  shape: [number];
  data_offsets: [number, number];
}
