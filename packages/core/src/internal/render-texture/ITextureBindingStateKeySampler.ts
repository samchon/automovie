export interface ITextureBindingStateKeySampler {
  wrapS: "clamp" | "repeat" | "mirror";
  wrapT: "clamp" | "repeat" | "mirror";
  minFilter:
    | "nearest"
    | "linear"
    | "nearestMipmapLinear"
    | "linearMipmapLinear";
  magFilter: "nearest" | "linear";
}
