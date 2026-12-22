/** `Omit` of every member of a union on its own, which keeps the members apart. */
export type DistributedOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
