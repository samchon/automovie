import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import type { ISite } from "./ISite";
import type { ISites } from "./ISites";
import type { IInput } from "./IInput";
import { runs } from "./runs";
import { windows } from "./windows";
import { maps } from "./maps";

export function carry(reference: ISites, person: IInput): ISites {
  const own: ISites["runs"] = runs(person);
  const forward: Record<keyof ISites["runs"], AutoMovieHumanPathRuns.IMap> = maps(
    reference,
    person,
  );
  function moved<K extends string>(group: Record<K, ISite>): Record<K, ISite> {
    return Object.fromEntries(
      (Object.entries(group) as [K, ISite][]).map(
        ([key, value]: [K, ISite]): [K, ISite] => [
          key,
          { ...value, station: forward[value.family](value.station) },
        ],
      ),
    ) as Record<K, ISite>;
  }
  return {
    runs: own,
    windows: windows(person),
    digits: reference.digits,
    wall: moved(reference.wall),
    arm: moved(reference.arm),
    leg: moved(reference.leg),
    extremities: moved(reference.extremities),
  };
}
