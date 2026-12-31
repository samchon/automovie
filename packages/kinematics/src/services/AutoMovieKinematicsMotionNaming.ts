import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Find the numbers of a motion by their names. */
export namespace AutoMovieKinematicsMotionNaming {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;
  }

  /**
   * Numbers by name. A name that does not exist has no entry, and the reader
   * decides whether that is an error.
   */
  export interface INames {
    /** Number of each body by its id. */
    readonly bodies: ReadonlyMap<string, number>;

    /** For each body the numbers of its links by id. */
    readonly links: readonly ReadonlyMap<string, number>[];

    /** For each body the numbers of its sites by id. */
    readonly sites: readonly ReadonlyMap<string, number>[];

    /**
     * For each body the coordinates of each joint and channel by id, in the
     * order of their axes.
     */
    readonly coordinates: readonly ReadonlyMap<string, readonly number[]>[];
  }

  /**
   * List every name of a motion once, so that no reader looks one up in a frame.
   *
   * It reads the motion alone, has no refusal and costs one step for each name.
   */
  export function index(props: IProps): IAutoMovieStagingResult<INames> {
    const { bodies } = props.motion;
    const numbers = (rows: readonly { readonly id: string }[]): ReadonlyMap<string, number> => {
      const result = new Map<string, number>();
      for (let i = 0; i < rows.length; ++i) result.set(rows[i]!.id, i);
      return result;
    };
    return {
      success: true,
      value: {
        bodies: numbers(bodies),
        links: bodies.map((body) => numbers(body.rig.links)),
        sites: bodies.map((body) => numbers(body.rig.sites)),
        coordinates: bodies.map((body) => {
          const found = new Map<string, number[]>();
          body.rig.coordinates.forEach((coordinate, number) => {
            const list: number[] | undefined = found.get(coordinate.of);
            if (list) list.push(number);
            else found.set(coordinate.of, [number]);
          });
          return found;
        }),
      },
    };
  }
}
