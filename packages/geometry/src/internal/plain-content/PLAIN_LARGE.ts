/**
 * Bytes from which a part of a value is named by its digest. It decides what a name
 * costs and never which values are equal. A digest takes 151 bytes, and a smaller part
 * is cheap to write again.
 */
export const PLAIN_LARGE: number = 1024;
