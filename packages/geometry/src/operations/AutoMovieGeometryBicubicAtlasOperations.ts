import { admitBicubicAtlas as internalAdmitBicubicAtlas } from "../internal/bicubic-atlas/admitBicubicAtlas";
import { createEllipticLoftAtlas as internalCreateEllipticLoftAtlas } from "../internal/bicubic-atlas/createEllipticLoftAtlas";
import { realizeBicubicAtlas64 as internalRealizeBicubicAtlas64 } from "../internal/bicubic-atlas/realizeBicubicAtlas64";

/** Shared bicubic atlas operations. */
export namespace AutoMovieGeometryBicubicAtlasOperations {
  export const admitBicubicAtlas = internalAdmitBicubicAtlas;
  export const createEllipticLoftAtlas = internalCreateEllipticLoftAtlas;
  export const realizeBicubicAtlas64 = internalRealizeBicubicAtlas64;
}
