import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkStation,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFormation } from "../../ensemble/internal/HumanFormation";
import type { IWalkStationWalkStationPointDress } from "../../internal/locomotion/IWalkStationWalkStationPointDress";
import { WALK_STATION_DRESS_FREQUENCY } from "../../internal/locomotion/WALK_STATION_DRESS_FREQUENCY";
import { walkStationRests } from "./walkStationRests";

/*
 * The point a walk's station keeps at a film second: its slot, moved by the
 * member's slow dress deviation when the station carries one.
 * Parameter context: The walk's context.
 * Parameter station: The station.
 * Returns: The slot's floor point at a second.
 */
export function prepareWalkStationPoint(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  station: IAutoMovieMotionHumanFormation.IStation,
): (t: number) => IAutoMovieVector3 {
  const read: IAutoMovieMotionHumanFormation.Reader = (
    subject: string,
    t: number,
  ): IAutoMovieMotionHumanActionContext.IRoot =>
    context.performer(subject).root(t);
  const prepared: HumanFormation.IPrepared = HumanFormation.prepare(
    station.formation,
  );
  const dress: IWalkStationWalkStationPointDress | undefined = station.dress;
  if (dress === undefined || dress.bound <= 0) {
    const slot: ReturnType<typeof prepared.slot> = prepared.slot(station.slot);
    return (t: number): IAutoMovieVector3 => slot(t, read).at;
  }

  // A slow deviation from the slot along each of the frame's axes, smooth and zero where the station begins and ends (`seededSmoothNoise`), swinging at most `DRESS_FREQUENCY` hertz.
  const local: IAutoMovieMotionHumanFormation.ILocal = HumanFormation.local(
    station.formation,
    station.slot,
  );
  const { offset: start }: Pick<IAutoMovieMotionHumanActionContext, "offset"> = context;
  const span: number = Math.max(
    walkStationRests(context, station) - start,
    1e-6,
  );
  const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom(
    dress.seed,
  );
  const lateral: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      random.stream("lateral"),
      span,
      WALK_STATION_DRESS_FREQUENCY,
    );
  const depth: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      random.stream("depth"),
      span,
      WALK_STATION_DRESS_FREQUENCY,
    );
  return (t: number): IAutoMovieVector3 => {
    const u: number = (t - start) / span;
    return HumanFormation.place(prepared.frame(t, read), {
      lateral: local.lateral + dress.bound * lateral(u),
      depth: local.depth + dress.bound * depth(u),
    });
  };
}
