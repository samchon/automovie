import { INT16_STEPS } from "../internal/skin-keys/INT16_STEPS";
import type { ISkinKeyRequest } from "../internal/skin-keys/ISkinKeyRequest";
import type { ISkinKeyScope } from "../internal/skin-keys/ISkinKeyScope";
import type { ISkinKeySolver } from "../internal/skin-keys/ISkinKeySolver";
import type { ISkinKeySource } from "../internal/skin-keys/ISkinKeySource";
import type { ISkinKeyWorkerInput } from "../internal/skin-keys/ISkinKeyWorkerInput";
import type { ISkinKeyWorkerOutput } from "../internal/skin-keys/ISkinKeyWorkerOutput";
import type { ISkinSurface } from "../internal/skin-keys/ISkinSurface";
import { decodeSkinSurface } from "../internal/skin-keys/decodeSkinSurface";
import { encodeSkinSurface } from "../internal/skin-keys/encodeSkinSurface";
import { prepareSkinKeyMiss } from "../internal/skin-keys/prepareSkinKeyMiss";
import { prepareSkinKeySolver } from "../internal/skin-keys/prepareSkinKeySolver";
import { sameResolvedBones } from "../internal/skin-keys/sameResolvedBones";
import { serveSkinKeys } from "../internal/skin-keys/serveSkinKeys";
import { writePlainBytes } from "../internal/skin-keys/writePlainBytes";

/**
 * The solved surfaces that a skin's motion is played from.
 *
 * A surface holds what the correctives and the contact did to the rest shape at
 * one pose. Solving one needs the skin's plain data alone, so any thread can.
 */
export namespace AutoMovieGeometrySkinKeys {
  /** The number that a normal's component of one is stored as. */
  export const STEPS: number = INT16_STEPS;

  /** Prepare the solver of a skin's surfaces. */
  export const prepareSolver: typeof prepareSkinKeySolver = prepareSkinKeySolver;

  /** Prepare how far a surface lies from the line between two others. */
  export const prepareMiss: typeof prepareSkinKeyMiss = prepareSkinKeyMiss;

  /** Whether two poses are the same to the bit. */
  export const sameBones: typeof sameResolvedBones = sameResolvedBones;

  /** Write a surface to bytes, without what its shading reads. */
  export const encode: typeof encodeSkinSurface = encodeSkinSurface;

  /** Read a surface that `encode` wrote. */
  export const decode: typeof decodeSkinSurface = decodeSkinSurface;

  /** Write a source or a request to the bytes that a digest of it reads. */
  export const describe: typeof writePlainBytes = writePlainBytes;

  /** Solve the surfaces that a page asks its thread for. */
  export const serve: typeof serveSkinKeys = serveSkinKeys;

  /** Everything the surface depends on besides the pose. */
  export type ISource = ISkinKeySource;

  /** One pose, resolved to plain data. */
  export type IRequest = ISkinKeyRequest;

  /** What one pose did to the rest surface. */
  export type ISurface = ISkinSurface;

  /** Solves surfaces one at a time. */
  export type ISolver = ISkinKeySolver;

  /** A thread's channel to its page. */
  export type IScope = ISkinKeyScope;

  /** What a page tells a thread. */
  export type IWorkerInput = ISkinKeyWorkerInput;

  /** What a thread answers. */
  export type IWorkerOutput = ISkinKeyWorkerOutput;
}
