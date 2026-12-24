import { AutoMovieCompilerMotionLoading, AutoMovieCompilerMotionStoring } from "@automovie/compiler";
import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import type { IStagedTake } from "../takes/structures/IStagedTake";

/**
 * The bytes of a take that was computed ahead of the visitor, so that a page plays it without
 * compiling its composition.
 *
 * They are the length of a UTF-8 JSON header as a little-endian 32-bit integer, the header, and
 * the motion with its report as `AutoMovieCompilerMotionStoring` writes them. The header is the
 * rest of the take. Compression stays with the caller.
 */
export namespace StoredTake {
  /**
   * Write a take.
   *
   * @param identity Identity of the programs that computed it, which reading compares.
   */
  export function encode(take: IStagedTake, identity: string): IAutoMovieResult<Uint8Array, IAutoMovieError, null> {
    const { compilation, ...head } = take;
    const stored = AutoMovieCompilerMotionStoring.store({ compilation, identity });
    if (!stored.success) return { ...stored, errors: [...stored.errors], value: null };
    const header: Uint8Array = new TextEncoder().encode(JSON.stringify(head));
    const bytes = new Uint8Array(PREFIX + header.length + stored.value.length);
    new DataView(bytes.buffer).setUint32(0, header.length, true);
    bytes.set(header, PREFIX);
    bytes.set(stored.value, PREFIX + header.length);
    return { success: true, value: bytes };
  }

  /**
   * Read a take, or say why its bytes cannot be used.
   *
   * The motion proves the bytes: it is read first, and nothing of the header is trusted when it
   * is of another program or damaged.
   */
  export function decode(bytes: Uint8Array, identity: string): IAutoMovieResult<IStagedTake, IAutoMovieError, null> {
    const length: number = bytes.length < PREFIX ? 0 : new DataView(bytes.buffer, bytes.byteOffset, bytes.length).getUint32(0, true);
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: bytes.slice(PREFIX + length), identity });
    if (!loaded.success) return { ...loaded, errors: [...loaded.errors], value: null };
    const head: Omit<IStagedTake, "compilation"> = JSON.parse(new TextDecoder().decode(bytes.subarray(PREFIX, PREFIX + length)));
    return { success: true, value: { ...head, compilation: loaded.value } };
  }
}

/** Bytes that hold the length of the header. */
const PREFIX: number = 4;
