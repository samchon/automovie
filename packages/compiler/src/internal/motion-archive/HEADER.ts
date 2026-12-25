/**
 * The fields before the payload of a stored motion, in their order, with their bytes.
 *
 * `mark` names the format. `layout` is the digest of the form of the bytes and
 * `identity` that of the program. `length` is the size of the payload as a 64-bit
 * float. `payload` is the digest of the payload, and `header` that of all fields
 * before it.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): binary archive layout with a self-validating header before one payload block.
 */
export const HEADER = [
  { name: "mark", size: 8 },
  { name: "layout", size: 32 },
  { name: "identity", size: 32 },
  { name: "length", size: 8 },
  { name: "payload", size: 32 },
  { name: "header", size: 32 },
] as const;
