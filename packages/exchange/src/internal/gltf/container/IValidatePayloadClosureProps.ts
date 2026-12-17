import type {
  AutoMovieExternalModelResourceResolver,
} from "@automovie/interface";

/** Container and resource facts used to check the payload closure. */
export interface IValidatePayloadClosureProps {
  format: "gltf" | "glb" | "vrm";
  bin: Uint8Array | null;
  buffers: unknown[];
  bufferViews: unknown[];
  images: unknown[];
  resolveResource?: AutoMovieExternalModelResourceResolver;
}
