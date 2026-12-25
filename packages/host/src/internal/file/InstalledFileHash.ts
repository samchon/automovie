/** Hashes a file, or gives null for a path that is missing or holds no bytes, such as a folder. */
export type InstalledFileHash = (file: string) => Promise<string | null>;
