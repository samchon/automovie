import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Share immutable leader frames during one synchronous tow admission.
 * Central differences revisit the same film seconds, then the reach check
 * revisits the knots. The hitch can articulate independently of the root.
 * Only the integrator borrows these frames. Playback reads the leader anew.
 */
export function withDraftLeader<Result>(
  prepare: (rememberRoot: (time: number, root: IAutoMovieRigidTransform) => void) => IAutoMovieMotionEntityReader,
  hitch: string,
  admit: (reader: IAutoMovieMotionEntityReader) => Result,
): Result {
  type Frames = Map<number, IAutoMovieRigidTransform>;
  type Read = IAutoMovieMotionEntityReader["root"];
  let roots: Frames | undefined;
  let sites: Frames | undefined;
  let active: boolean = true;
  function eligible(time: number): boolean {
    // Map merges signed zero. Keep the negative side observable.
    return active && Number.isFinite(time) && !Object.is(time, -0);
  }
  function retain(frames: Frames, time: number, borrowed: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    // A trajectory may reuse its rotation buffer on the next read.
    const value: IAutoMovieRigidTransform = {
      position: AutoMovieCoreVector3.copy(borrowed.position),
      rotation: AutoMovieCoreQuaternion.copy(borrowed.rotation),
    };
    // A four-second draft used 702 distinct times per role. Limit each
    // role to 1024 frames and start a new window on longer courses.
    if (frames.size === 1024) frames.clear();
    frames.set(time, value);
    return value;
  }
  function rememberRoot(time: number, root: IAutoMovieRigidTransform): void {
    if (eligible(time) && !roots?.has(time)) retain(roots ??= new Map(), time, root);
  }
  function share(read: Read, root: boolean): Read {
    return (time: number): IAutoMovieRigidTransform => {
      if (!eligible(time)) return read(time);
      const frames: Frames = root ? (roots ??= new Map()) : (sites ??= new Map());
      return frames.get(time) ?? retain(frames, time, read(time));
    };
  }
  try {
    const leader: IAutoMovieMotionEntityReader = prepare(rememberRoot);
    return admit({
      ...leader,
      root: share(leader.root, true),
      site: (name: string): Read => {
        const read: Read = leader.site(name);
        return name === hitch ? share(read, false) : read;
      },
    });
  } finally {
    active = false;
    roots = undefined;
    sites = undefined;
  }
}
