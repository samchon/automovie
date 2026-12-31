import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * What the names of an assembly stand for in its subtree. A statement for its rig names its
 * own joints and channels and its public controls and sites, never what a child keeps to itself.
 */
export interface IAssemblyNames {
  /** The joint or channel of a join, a channel or a public control. */
  readonly coordinate: (name: string) => string | null;

  /** The axis of a ball that a public control of this name drives, or undefined for any other. */
  readonly axis?: (name: string) => string | undefined;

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

  /** A joint by its id, or null for a channel. */
  readonly joint: (id: string) => IAssemblyNames.IJoint | null;

  /** The joint that carries a joint by its id, or null where the root link does. */
  readonly parent: (id: string) => string | null;

  /**
   * Where a use, or a port or public site of it, stands at rest. Without a use, the contact
   * is a public site or a joint of the assembly.
   */
  readonly place: (
    use: string | null,
    contact: string | undefined,
  ) => IAssemblyNames.IPlace | null;

  /** Give a member of the assembly a name that no link, joint, channel or site has. */
  readonly add: (name: string) => string;

  /**
   * Keyed site ids published for a course-expanded public site prefix (`each: "copy"`), an
   * empty array when the course built no copies, or `null` when `name` is not a course site.
   */
  readonly courseSites?: (name: string) => readonly string[] | null;

  /** Whether `name` is a course-repeated child occurrence in this assembly. */
  readonly isCourseUse?: (name: string) => boolean;

  /**
   * Whether `name` refers to an absent course occurrence, join, control or course-expanded
   * site that produced no copies, so dependent rig statements are omitted silently.
   */
  readonly isAbsentMember?: (name: string) => boolean;
}
export namespace IAssemblyNames {
  /** A joint, which moves about or along the +Y of its own frame. */
  export interface IJoint {
    readonly kind: "hinge" | "slide";

    /** Its range, or null where it has none. */
    readonly range: readonly [number, number] | null;

    /** Its value at rest. */
    readonly home: number;
  }

  /** A place of the assembly at rest. */
  export interface IPlace {
    /** The joint that moves it, or null where the root link carries it. */
    readonly link: string | null;

    /** Its frame in that of the assembly. */
    readonly frame: IAutoMovieTransform;
  }
}
