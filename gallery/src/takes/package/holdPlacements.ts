import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * Keep a prop at its last readable frame while it cannot be read.
 *
 * A prop that cannot be read at its first second stays at `rest` for the whole
 * recording, because the first frame settles which of its parts are stored.
 *
 * @param read The prop's placements at a second, or null when it reported why
 *   it has none.
 * @param rest Where the prop stands before anything was read.
 * @param fail Receives what `read` threw.
 * @returns The reader, called with increasing seconds.
 */
export function holdPlacements<Arguments extends readonly unknown[]>(
  read: (seconds: number, ...rest: Arguments) => SceneTrack.IPlacement[] | null,
  rest: () => SceneTrack.IPlacement[],
  fail: (error: unknown, seconds: number) => void,
): (seconds: number, ...rest: Arguments) => SceneTrack.IPlacement[] {
  let last: SceneTrack.IPlacement[] | undefined;
  let resting: boolean = false;
  return (seconds: number, ...others: Arguments): SceneTrack.IPlacement[] => {
    if (resting) return last!;
    let placed: SceneTrack.IPlacement[] | null = null;
    try {
      placed = read(seconds, ...others);
    } catch (error: unknown) {
      fail(error, seconds);
    }
    if (placed !== null) return (last = placed);
    if (last === undefined) {
      resting = true;
      last = rest();
    }
    return last;
  };
}
