/** One package of the workspace. */
export interface IWorkspaceMember {
  /** The package's name. */
  name: string;

  /** Its folder, relative to the repository. */
  folder: string;

  /** The entry of the workspace that lists it: its folder, or `packages/*`. */
  pattern: string;

  /** Whether it is never published. */
  private: boolean;
}
