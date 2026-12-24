import type { IAutoMovieConstraintError, IAutoMovieResult } from "@automovie/interface";
import LZString from "lz-string";

import { PlaygroundConstraintRefusal } from "./package/PlaygroundConstraintRefusal";
import type { IPlaygroundStaging } from "./structures/IPlaygroundStaging";

/**
 * The composition in the page's address, so that a link gives the same staging again.
 *
 * The composition is JSON, compressed with lz-string, in the fragment under the key `c`. The query
 * is left to the inspector, which keeps its own request there and refuses a key it does not know.
 */
export namespace PlaygroundAddress {
  /** The version of the format that is written and read. Earlier ones held plans of the old play. */
  export const VERSION = 4;

  /** Write a composition as a fragment, with its leading `#`. */
  export function encode(composition: IPlaygroundStaging): string {
    return `#${KEY}=${LZString.compressToEncodedURIComponent(JSON.stringify({ version: VERSION, ...composition }))}`;
  }

  /**
   * Read the composition of a fragment, with or without its leading `#`.
   *
   * A body, an act or a statement that cannot be read is left out with a finding, and the rest is
   * the composition. The value is null without an error where the fragment carries none, and null
   * with one where it carries something else or another version.
   */
  export function decode(hash: string): IAutoMovieResult<IPlaygroundStaging | null, IAutoMovieConstraintError> {
    const text: string | null = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash).get(KEY);
    if (text === null || text === "") return { success: true, value: null };
    let saved: unknown;
    try {
      saved = JSON.parse(LZString.decompressFromEncodedURIComponent(text) ?? "");
    } catch {
      saved = null;
    }
    if (!record(saved))
      return PlaygroundConstraintRefusal.unavailable("composition", KEY, saved, "The address carries a composition that cannot be read.", "Open an address that this gallery wrote.");
    if (saved.version !== VERSION)
      return PlaygroundConstraintRefusal.unavailable(
        "composition", "version", saved.version,
        `The address carries a composition of version ${String(saved.version)}; this page reads version ${VERSION}.`,
        "Compose the scene again and save its new address.",
      );
    const errors: IAutoMovieConstraintError[] = [];
    const lose = (path: string, value: unknown): void => {
      errors.push(PlaygroundConstraintRefusal.finding("composition", path, value, `The saved ${path} cannot be read, so it is left out.`, "Save this part again in the form of the composition."));
    };
    const each = <Entry>(path: string, test: (entry: Fields) => boolean): Entry[] => {
      const list: unknown = saved[path];
      if (!Array.isArray(list)) {
        lose(path, list);
        return [];
      }
      return list.filter((entry: unknown, index): entry is Entry => {
        const kept: boolean = record(entry) && test(entry);
        if (!kept) lose(`${path}[${index}]`, entry);
        return kept;
      });
    };
    const { seconds, statements } = saved;
    const timed: boolean = typeof seconds === "number" && seconds > 0;
    if (seconds !== undefined && !timed) lose("seconds", seconds);
    const value: IPlaygroundStaging = {
      performers: each<IPlaygroundStaging.IPerformer>("performers", (one) => placed(one) && one.body !== undefined),
      objects: each<IPlaygroundStaging.IObject>("objects", (one) => placed(one) && typeof one.producer === "string"),
      acts: each<IPlaygroundStaging.IAct>("acts", ({ id, name, bodies, props }) =>
        typeof id === "string" && typeof name === "string" && record(props) && Array.isArray(bodies) && bodies.length > 0 && bodies.every((body) => typeof body === "string")),
      ...(statements === undefined ? {} : { statements: each<NonNullable<IPlaygroundStaging["statements"]>[number]>("statements", ({ type }) => typeof type === "string") }),
      ...(timed ? { seconds: seconds as number } : {}),
    };
    return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
  }
}

/** The fragment key under which the composition is kept. */
const KEY = "c";

type Fields = Readonly<Record<string, unknown>>;

function record(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A named body with a place on the ground. */
function placed({ subject, x, z, yaw }: Fields): boolean {
  return typeof subject === "string" && [x, z, yaw].every((value) => typeof value === "number");
}
