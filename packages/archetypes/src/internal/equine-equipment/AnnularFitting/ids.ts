import { SEGMENTS } from "./SEGMENTS";

/*
 * A rigid collar or cuff made of convex cells around an open finite bore.
 */
/**
 * All part ids owned by the same rigid annular fitting.
 */
export function ids(id: string): string[] {
  return Array.from({ length: SEGMENTS }, (_: unknown, i: number): string =>
    i === 0 ? id : `${id}-wall-${i}`,
  );
}
