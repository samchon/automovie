/** Words of the resource paths below the object, which tell its frames and meshes apart. */
export interface IMeshPaths {
  /** Path of the object itself. */
  readonly base: readonly string[];
  readonly frame: string;
  readonly mesh: string;
}
