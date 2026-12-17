/** Entry paths relative to the source or declaration tree under inspection. */
export interface ISdkPackage {
  name: string;
  files: string[];
  entries: string[];
  bins: string[];
}
