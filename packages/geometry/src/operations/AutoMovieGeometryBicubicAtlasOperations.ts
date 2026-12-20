import { admitBicubicAtlas as internalAdmitBicubicAtlas } from "../internal/bicubic-atlas/admitBicubicAtlas";
import { realizeBicubicAtlas64 as internalRealizeBicubicAtlas64 } from "../internal/bicubic-atlas/realizeBicubicAtlas64";

/** Shared bicubic atlas operations. */
export namespace AutoMovieGeometryBicubicAtlasOperations {
  export const admitBicubicAtlas = internalAdmitBicubicAtlas;
  export const realizeBicubicAtlas64 = internalRealizeBicubicAtlas64;
}
