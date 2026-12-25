import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { tellAt } from "../finding-placing/tellAt";
import type { ITimed } from "../leg-solving/ITimed";
import type { IWorld } from "../leg-solving/IWorld";
import { groundMovement } from "../root-carrying/groundMovement";
import type { IBaseRead } from "./IBaseRead";
import { listBaseReads } from "./listBaseReads";
import { trackFrame } from "./trackFrame";

/**
 * Write every frame that is where the bases, the ways and the additions alone would have it, all of
 * them or without some statements.
 *
 * Each movement that they are read from is laid once, and only when a frame asks for it. A way in one
 * of them may lie in a frame that leaves out more statements. That one is read from a movement
 * without all of these, so each movement asks only for emptier ones, and the asking ends without an
 * order of the bodies. When one cannot be laid, that is told where the first of its frames is
 * read, and what reads one is untested.
 *
 * @param declared The staging at its seconds, before any contact has got its place.
 */
export function groundTracks(
  declared: ITimed,
): readonly AutoMovieKinematicsFrameReading.ITrack[] {
  const { tell } = declared.passes;
  const worlds: Map<string, IWorld | null> = new Map();
  return tracksOf(declared, new Set());

  /** The frames that a movement reads from others, itself being without some statements. */
  function tracksOf(
    timed: ITimed,
    silent: ReadonlySet<number>,
  ): readonly AutoMovieKinematicsFrameReading.ITrack[] {
    return listBaseReads(timed).flatMap((read) => {
      const world: IWorld | null = worldOf(
        timed,
        new Set([...silent, ...read.frame.statements]),
        read,
      );
      return world === null ? [] : (trackFrame(world, read, tell) ?? []);
    });
  }

  function worldOf(
    timed: ITimed,
    silent: ReadonlySet<number>,
    { segments }: IBaseRead,
  ): IWorld | null {
    const name: string = [...silent].sort((a, b) => a - b).join("/");
    const known: IWorld | null | undefined = worlds.get(name);
    if (known !== undefined) return known;
    const world: IAutoMovieStagingResult<IWorld> = groundMovement(
      timed,
      silent,
      (own) => tracksOf(own, silent),
    );
    if (!world.success) world.errors.forEach(tellAt({ tell }, segments));
    worlds.set(name, world.value);
    return world.value;
  }
}
