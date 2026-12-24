/** Manifest fields used to discover an SDK and its executable entry points. */
export interface ISdkManifest {
  name: string;
  files: string[];
  publishConfig: {
    main?: string;
    module?: string;
    types?: string;
    bin?: Record<string, string>;
    exports: Record<string, string | { types?: string; [condition: string]: string | undefined }>;
  };
}
