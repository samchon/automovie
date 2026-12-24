import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

/** The encoder of the compiler is the one form that geometry gives to plain data. */
export type IEncoding = Plain.IEncoding;
export const BUFFERS: typeof Plain.PLAIN_BUFFERS = Plain.PLAIN_BUFFERS;
export const KIND: typeof Plain.PLAIN_KINDS = Plain.PLAIN_KINDS;
export const compareKeys: typeof Plain.comparePlainKeys = Plain.comparePlainKeys;
export const decode: typeof Plain.decodePlainContent = Plain.decodePlainContent;
export const digest: typeof Plain.digestPlainContent = Plain.digestPlainContent;
export const digestPart: typeof Plain.digestPlainPart = Plain.digestPlainPart;
export const encode: typeof Plain.encodePlainContent = Plain.encodePlainContent;
