/** Any other presented file, such as a screenplay or an asset. */
export interface ICandidateFileSource {
  /** Discriminant. */
  type: "file";

  /** Project-relative path of the file. */
  file: string;
}
