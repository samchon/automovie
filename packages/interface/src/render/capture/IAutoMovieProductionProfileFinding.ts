/** One fact of a probed delivery track that differs from its profile. */
export interface IAutoMovieProductionProfileFinding {
  /** The track the finding concerns. */
  media: "video" | "audio";

  /** The profile field that differs, such as `color.transfer`. */
  field: string;

  /** The value the profile requires, as text. */
  expected: string;

  /** The value the file holds, as text. */
  observed: string;
}
