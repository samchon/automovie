/**
 * Join the windows whose instants read a freedom in common. Such a freedom has
 * one value for the whole performance, so those windows are one problem. All
 * others are independent of each other.
 *
 * @param windows Spans in order, apart from each other.
 * @param instants The kept instants with the names of the freedoms that they read.
 */
export function joinBodyWindows(
  windows: readonly joinBodyWindows.IWindow[],
  instants: readonly { readonly time: number; readonly free: readonly string[] }[],
): joinBodyWindows.IJoined[] {
  let joined: joinBodyWindows.IJoined[] = [];
  for (const window of windows) {
    const own: readonly string[] = instants.flatMap(({ time, free }) => window.from <= time && time <= window.to ? free : []);
    const met = joined.filter(({ free }) => free.some((id) => own.includes(id)));
    joined = [...joined.filter((item) => !met.includes(item)), {
      windows: [...met.flatMap((item) => item.windows), window].sort((a, b) => a.from - b.from),
      free: [...new Set([...met.flatMap(({ free }) => free), ...own])],
    }];
  }
  return joined;
}

/** Companion types of {@link joinBodyWindows}. */
export namespace joinBodyWindows {
  /** A span of time that begins and ends at a knot. */
  export interface IWindow {
    readonly from: number;
    readonly to: number;
  }
  export interface IJoined {
    /** Increasing in time. */
    readonly windows: readonly IWindow[];
    /** The freedoms that they read, by name. */
    readonly free: readonly string[];
  }
}
