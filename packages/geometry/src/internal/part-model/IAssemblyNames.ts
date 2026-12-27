import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * What the names of an assembly stand for in its subtree. A statement for its rig names its
 * own joints and channels and its public controls and sites, never what a child keeps to itself.
 */
export interface IAssemblyNames {
  /** The joint or channel of a join, a channel or a public control. */
  readonly coordinate: (name: string) => string | null;

  /** The link that a join or the joint of a public control moves, or the root link. */
  readonly link: (name: string) => string | null;

  /** The site that the assembly publishes, by the name that it has among the links. */
  readonly site: (name: string) => string | null;

  /**
   * What a loop may join: the link of a joint, a public site, or a site at the frame of the
   * root link, since that link gives its place to another one where the assembly is a child.
   */
  readonly end: (name: string) => string | null;

  /** The range of a joint or a channel by its id, or null where it has none. */
  readonly range: (id: string) => readonly [number, number] | null;

  /** The parts of the model that a use is drawn as, or none. */
  readonly parts: (use: string) => readonly string[];

  /** The rest frame of a link or a site in the frame of the assembly. */
  readonly frame: (id: string) => IAutoMovieTransform;

  /** Give a member of the assembly a name that no link, joint, channel or site has. */
  readonly add: (name: string) => string;
}
