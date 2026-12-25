/** What is missing in some equations at some values, or null where a place cannot be read. */
export type ReadRows = (at: readonly number[]) => readonly number[] | null;
