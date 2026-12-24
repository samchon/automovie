import type { IWay } from "./IWay";

/**
 * The same way without any limit of its rig, so that it can be played in every time.
 *
 * As fast as possible means nothing without a limit, so such a pace becomes an eased one. The
 * greatest time that a stated speed at the end allows is no limit of the rig and stays.
 */
export function freeWay(way: IWay): IWay {
  const { path, shortest } = way;
  return {
    ...way,
    path: path.pace.type === "fastest"
      ? { ...path, pace: { type: "eased" } }
      : path,
    along: way.along.map((track) => ({
      ...track,
      speed: null,
      acceleration: null,
      braking: null,
      jerk: null,
      limit: null,
    })),
    shortest: shortest === null || shortest.most === null
      ? null
      : { ...shortest, least: 0, limited: [] },
  };
}
