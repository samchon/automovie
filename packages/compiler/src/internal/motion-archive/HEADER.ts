/**
 * The fields before the payload of a stored motion, in their order, with their bytes.
 *
 * `mark` names the format. `layout` is the digest of the form of the bytes and
 * `identity` that of the program. `length` is the size of the payload as a 64-bit
 * float. `payload` is the digest of the payload, and `header` that of all fields
 * before it.
 *
 * @reference google-deepmind/mujoco da8449a12f4ced1b41fbb8418b863ef437037957 (Apache-2.0),
 *   `src/engine/engine_io.c`, `mj_saveModel` and `mj_loadModelBuffer`. The method is
 *   taken: a header first, in which each field can refuse for its own reason, then
 *   the data in one block.
 */
export const HEADER = [
  { name: "mark", size: 8 },
  { name: "layout", size: 32 },
  { name: "identity", size: 32 },
  { name: "length", size: 8 },
  { name: "payload", size: 32 },
  { name: "header", size: 32 },
] as const;
