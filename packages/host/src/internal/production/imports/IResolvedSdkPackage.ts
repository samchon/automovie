export interface IResolvedSdkPackage {
  readonly folder: string;
  readonly signature: InstalledPackage;
  readonly manifest: string;
  readonly runtimeEntries: () => string[];
}

type InstalledPackage = [
  name: string | undefined,
  version: string | undefined,
  entries: [file: string, sha256: string | null][],
];
