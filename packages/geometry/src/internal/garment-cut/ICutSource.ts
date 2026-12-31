/** Named values that are looked up one by one. */
export type ICutSource<T> = Pick<ReadonlyMap<string, T>, "get">;
