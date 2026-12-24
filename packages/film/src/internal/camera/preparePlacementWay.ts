import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ICameraSample } from "./ICameraSample";
import type { IFeatureTravel } from "./IFeatureTravel";
import type { IKeySegment } from "./IKeySegment";
import type { IPairGate } from "./IPairGate";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import { aimTurn } from "./aimTurn";
import { aimedGroupWay } from "./aimedGroupWay";
import type { frameInputs } from "./frameInputs";
import { groupWay } from "./groupWay";
import { pairWay } from "./pairWay";
import { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import { placementKeys } from "./placementKeys";
import { placementStations } from "./placementStations";
import { prepareKeyTrack } from "./prepareKeyTrack";
import { preparePair } from "./preparePair";
import { preparePlacement } from "./preparePlacement";
import { prepareSingle } from "./prepareSingle";
import { railWay } from "./railWay";
import { regionCentre } from "./regionCentre";
import { regionPoints } from "./regionPoints";
import { singleWay } from "./singleWay";
import { spreadOf } from "./spreadOf";

/**
 * Bound the metres that a camera travels over a span of film time, whatever it
 * follows.
 *
 * Each composition is a closed form of its framed points, so a bound of their
 * ways gives one of the camera's. Between two keys the camera is at an eased
 * share of the way between two stations. An easing may be as steep as its author
 * likes, so it has no greatest speed. It never turns back, however, and so its
 * share of the way over the span is the difference at both ends.
 *
 * @param origin Film second at which the shot clock reads zero.
 * @param parents World frame of the anchor of each station that has one.
 * @returns Null for a placement that can not be prepared. `times` are the film
 *   seconds at which it may jump. The bound of a span that lies between two of
 *   them is Infinity where a shorter span is needed or none is known.
 */
export function preparePlacementWay(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  projection: IAutoMovieFilmView.IProjection,
  origin: number,
  parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
): {
  readonly times: readonly number[];
  readonly way: (
    from: number,
    to: number,
    middle: ICameraSample,
    travel: (feature: object) => IFeatureTravel,
  ) => number;
} | null {
  type IStation = ReturnType<typeof placementStations>[number];
  type IBase = Extract<IStation, { type: "fixed" | "path" }>;
  type ITarget = Extract<IStation, { type: "aim" }>["target"];
  type IWay = (from: number, to: number) => number;
  /** What one span offers to every station. */
  interface ISpan {
    readonly from: number;
    readonly to: number;
    readonly middle: ICameraSample;
    readonly travel: (feature: object) => IFeatureTravel;
  }
  interface IMoving {
    /** The camera of this station in the middle of the span. */
    readonly pose: (sample: ICameraSample) => IAutoMovieResolvedCamera | null;
    readonly way: (span: ISpan, pose: IAutoMovieResolvedCamera) => number;
  }
  const times: Set<number> = new Set();

  /** Way of a place that follows the clock alone. */
  function clockWay(
    base: IBase | Extract<ITarget, { type: "path" }>,
  ): IWay | null {
    if (base.type === "fixed") return (): number => 0;
    const track: ReturnType<typeof railWay> = railWay(base, origin);
    if (!track) return null;
    for (const time of track.times) times.add(time);
    return track.way;
  }
  /** Way of the camera when all its points move, at best as one body. */
  function followed(
    span: ISpan,
    keys: readonly object[],
    points: readonly IAutoMovieVector3[],
    fit: (way: number) => number,
  ): number {
    const travels: readonly IFeatureTravel[] = keys.map(span.travel);
    const direct: number = fit(
      Math.max(...travels.map(({ way }): number => way)),
    );
    const { part, way, turn } = travels[0]!;
    // The fit moves with points that keep their distances. Beside the first, each one only turns about it.
    return travels.some((travel): boolean => travel.part !== part)
      ? direct
      : Math.min(direct, way + fit(turn * spreadOf(points)));
  }
  function region(
    id: string,
    sample: ICameraSample,
  ): { readonly keys: readonly object[]; readonly points: readonly IAutoMovieVector3[] } | null {
    const points: IAutoMovieVector3[] | null = regionPoints(inputs, sample, id);
    return points && { keys: inputs.regions.get(id)!, points };
  }
  function wayOf(station: IStation): IMoving["way"] | null {
    if (station.type === "fixed" || station.type === "path") {
      const way: IWay | null = clockWay(station);
      return way && (({ from, to }): number => way(from, to));
    }
    if (station.type === "aim") {
      const way: IWay | null = clockWay(station.origin);
      return way && (({ from, to }): number => way(from, to));
    }
    if (station.type === "single") {
      const gate: ISingleGate | null = prepareSingle(projection, station);
      return gate && ((span, { position }): number => {
        const framed: ReturnType<typeof region> = region(station.region, span.middle);
        return framed ? followed(span, framed.keys, framed.points,
          (way: number): number => singleWay(framed.points, position, gate, projection.near, way)) : Infinity;
      });
    }
    if (station.type === "pair") {
      const gate: IPairGate | null = preparePair(projection, station);
      return gate && ((span): number => {
        const [first, second] = [region(station.regions[0], span.middle), region(station.regions[1], span.middle)];
        if (!first || !second) return Infinity;
        function greatest(
          { keys }: { readonly keys: readonly object[] },
        ): number {
          return Math.max(...keys.map((key): number => span.travel(key).way));
        }
        return pairWay([regionCentre(first.points)!, regionCentre(second.points)!], gate, [greatest(first), greatest(second)]);
      });
    }
    const { orientation, regions } = station;
    function gathered(sample: ICameraSample): ReturnType<typeof region> {
      const framed: readonly ReturnType<typeof region>[] = regions.map((id) =>
        region(id, sample),
      );
      return framed.some((item): boolean => item === null)
        ? null
        : {
            keys: framed.flatMap((item) => item!.keys),
            points: framed.flatMap((item) => item!.points),
          };
    }
    if (!("type" in orientation)) return (span): number => {
      const framed: ReturnType<typeof region> = gathered(span.middle);
      return framed
        ? followed(span, framed.keys, framed.points, (way: number): number =>
            groupWay(projection, way),
          )
        : Infinity;
    };
    const { origin: base, target, track, up } = orientation;
    const baseWay: IWay | null = clockWay(base);
    const targetWay: IWay | null = target.type === "path"
      ? clockWay(target)
      : (): number => 0;
    if (!baseWay || !targetWay) return null;
    return (span, { position }): number => {
      const { from, to, middle, travel } = span;
      const framed: ReturnType<typeof region> = gathered(middle);
      const stand: IPlacement | null = placementInput(
        base,
        inputs,
        middle,
        projection,
        parents.get(station) ?? null,
      );
      const eye: IAutoMovieResolvedCamera | null = stand && placeCamera(stand);
      const aimed: IPlacement | null = placementInput(
        orientation,
        inputs,
        middle,
        projection,
        parents.get(station) ?? null,
      );
      if (!framed || !eye || aimed?.type !== "frame" || !aimed.aim)
        return Infinity;
      const own: number = baseWay(from, to);
      // Without an up guide the roll comes from the origin's own axes, which must rest.
      if (!up && own > 0 && base.type === "path" && !base.rotation)
        return Infinity;
      const turn: number = aimTurn(
        eye.position,
        aimed.aim.point,
        own + (target.type === "point" || target.type === "path" ? targetWay(from, to) : travel(target).way),
        up
          ? { type: "up", direction: up }
          : {
              type: "rest",
              direction: AutoMovieGeometryQuaternion.rotateVector(
                eye.rotation,
                track,
              ),
            },
      );
      return aimedGroupWay(
        framed.points,
        position,
        projection,
        Math.max(...framed.keys.map((key): number => travel(key).way)),
        turn,
      );
    };
  }

  const stations: IMoving[] = [];
  for (const station of placementStations(placement)) {
    const plan: ReturnType<typeof preparePlacement> = preparePlacement(
      station,
      inputs,
      projection,
      origin,
      [origin, origin],
    );
    const way: IMoving["way"] | null = wayOf(station);
    if (!plan.success || !way) return null;
    stations.push({
      pose: (sample) => plan.value(sample, parents, placeCamera),
      way,
    });
  }
  function stationWay(
    index: number,
    span: ISpan,
  ): { readonly way: number; readonly pose: IAutoMovieResolvedCamera | null } {
    const { pose: read, way } = stations[index]!;
    const pose: IAutoMovieResolvedCamera | null = read(span.middle);
    return { pose, way: pose ? way(span, pose) : Infinity };
  }
  if (placement.type !== "move" && placement.type !== "keys")
    return { times: [...times], way: (from, to, middle, travel): number => stationWay(0, { from, to, middle, travel }).way };

  const keys: ReturnType<typeof placementKeys> = placementKeys(
    placement,
    origin,
  );
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(keys);
  if (!track) return null;
  for (const { seconds } of keys) times.add(seconds);
  return { times: [...times], way: (from, to, middle, travel): number => {
    const span: ISpan = { from, to, middle, travel };
    const [start, end]: readonly [IKeySegment, IKeySegment] = [track(from), track(to, "left")];
    const last: number = Math.max(start.to, end.to);
    const first: number = Math.min(start.from, end.from);
    if (first === last) return stationWay(first, span).way;
    // A span across a key has no two stations of its own.
    if (last - first > 1) return Infinity;
    function shareOf({ from: key, share }: IKeySegment): number {
      return key === last ? 1 : share;
    }
    const passed: number = shareOf(end) - shareOf(start);
    const [near, far] = [stationWay(first, span), stationWay(last, span)];
    if (!near.pose || !far.pose) return Infinity;
    const both: number = Math.max(near.way, far.way);
    // In the middle of the span the stations are this far apart, and elsewhere farther by at most both ways.
    return passed === 0 ? both : both + passed *
      (AutoMovieGeometryVector3.distance(near.pose.position, far.pose.position) + near.way + far.way);
  } };
}
