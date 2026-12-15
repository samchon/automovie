export interface IResolvedSdkPackage {
  readonly folder: string;
  readonly signature: InstalledPackage;
  readonly manifest: string;
  readonly runtimeEntries: () => string[];
}

type InstalledPackage = [
  name: string,
  version: string,
  entries: [file: string, sha256: string | null][],
];
