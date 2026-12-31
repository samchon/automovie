import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import type { IPartJoint } from "./IPartJoint";
import type { IPartPlace } from "./IPartPlace";
import type { IPartTread } from "./IPartTread";

/** A whole part of its own that a member carries, such as a wheel, a caster or a seat. */
export interface IPartFixture {
  readonly part: IAutoMoviePart | IAutoMoviePartUse;

  /** The member that carries it. Absent, `body`. */
  readonly on?: string;

  /** What holds it: a joint by which it moves, or the place where it is fixed. */
  readonly by: IPartJoint | Omit<IPartPlace, "accepts">;

  /** The part's own port that is joined. Absent, `base`. */
  readonly port?: string;

  /** Its controls that the mechanism publishes, from the public name to the part's own. */
  readonly controls?: Readonly<Record<
    string, string | Pick<IAutoMoviePartAssembly.ICourseRef, "name" | "each">
  >>;

  /** Its sites, by public name. A course forwards each site's copy suffix. */
  readonly sites?: Readonly<Record<
    string, string | Pick<IAutoMoviePartAssembly.ICourseRef, "name" | "each">
  >>;

  /** Its ports that the mechanism publishes, from the public name to the part's own. */
  readonly ports?: Readonly<Record<
    string, string | Pick<IAutoMoviePartAssembly.ICourseRef, "name" | "each">
  >>;

  /** Its bands that the mechanism publishes, from the public name to the part's own. */
  readonly bands?: Readonly<Record<
    string, string | Pick<IAutoMoviePartAssembly.ICourseRef, "name" | "each">
  >>;

  /** The tread by which it rolls on its joint, published as the band `<name>Road`. */
  readonly tread?: IPartTread;
}
