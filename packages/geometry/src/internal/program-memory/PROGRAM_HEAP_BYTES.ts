/**
 * Bytes that one JavaScript program can hold in objects: 4 GiB. V8 addresses its
 * heap with 32-bit offsets in browsers and Electron, whatever memory the machine
 * has.
 */
export const PROGRAM_HEAP_BYTES: number = 0x1_0000_0000;
