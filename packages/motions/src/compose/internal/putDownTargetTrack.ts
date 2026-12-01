import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import type { IPutDownTargetTrack } from "./IPutDownTargetTrack";

/*
 * Find an authored motion track behind the receiver's declared mount chain.
 * The placement still verifies the displayed socket against this track.
 * Parameter context: Prop lookup on the performance.
 * Parameter subject: The receiving prop.
 * Returns: The authored carrier and declared sockets to it, if any.
 */
export function putDownTargetTrack(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
): IPutDownTargetTrack | undefined {
  const visited: string[] = [];
  const mounts: ITrackMountsItem[] = [];
  let reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  while (!visited.includes(reader.prop.subject)) {
    if (!visited.includes(reader.prop.subject)) visited.push(reader.prop.subject);
    if (reader.prop.motion !== undefined) return { reader, mounts };
    const mount: IAutoMovieMotionHumanProp.IMounted | undefined =
      reader.prop.mounted;
    if (mount === undefined) break;
    reader = context.prop(mount.prop);
    mounts.push({ parent: reader, point: mount.point });
  }
  return undefined;
}

type ITrackMountsItem = {
  parent: IAutoMovieMotionHumanPropReader;
  point: string;
};
