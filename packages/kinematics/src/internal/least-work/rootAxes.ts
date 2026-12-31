import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { RateBound } from "../mass-movement/RateBound";
import { sameInput } from "../span-recalling/sameInput";
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IMovingPlace } from "./IMovingPlace";
import type { IPlaceState } from "./IPlaceState";
import type { IRootAxes } from "./IRootAxes";
import { movementIndex } from "./movementIndex";
import { movingFrame } from "./movingFrame";
import { placeSeenFrom } from "./placeSeenFrom";
import { placeWithin } from "./placeWithin";
import { seenRates } from "./seenRates";
import { standingFrame } from "./standingFrame";

/** What is laid before the root of a body. */
interface IGround {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;

  /** Curves of the bodies for which it has to wait. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Where the frames of the movements without some statements are. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** Weighs the links of each rig for whoever asks beside this root. */
  readonly weigh?: ReturnType<typeof prepareWeights>;
}

const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UNMOVED: IAutoMovieRigidTransform = {
  position: NOTHING,
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Choose the axes in which the bases of a body lay its root, and see its frames from there.
 *
 * A root with a way is laid in the axes of that way. So a base without a frame rides on the
 * way without any reckoning, and one with a frame is seen from the way.
 *
 * @param way What a path or its mass gives the root, or `null`.
 * @param second Second at which the body begins.
 */
export function rootAxes(
  ground: IGround,
  body: number,
  way: IAutoMovieResolvedPieces | null,
  second: number,
): IRootAxes {
  const { staging, pieces } = ground;
  let index: ReturnType<typeof movementIndex> | undefined;
  const indexed = {
    ...ground,
    indexMovement: () => {
      index ??= movementIndex(ground);
      return index;
    },
  };
  const { start } = staging.bodies[body]!;
  const ridden: IMovingPlace | null =
    way === null
      ? null
      : movingFrame(
          { ...ground, pieces: [...pieces, way] },
          { type: "fixed", body, link: 0, site: -1, transform: UNMOVED },
        );
  const seen = (
    there: IPlaceState | string,
    at: number,
    side: AutoMovieCompilerSide,
  ): IPlaceState | string => {
    if (ridden === null || typeof there === "string") return there;
    const around: IPlaceState | string = ridden.read(at, side);
    return typeof around === "string" ? around : placeSeenFrom(around, there);
  };

  const begin = (): IPlaceState | string => {
    if (start === null) return "Nobody states where the root begins.";
    const frame: IPlaceState | string = movingFrame(indexed, start.in).read(
      second,
      "right",
    );
    if (typeof frame === "string") return frame;
    const { at, velocity }: IPlaceState = placeWithin(frame, {
      at: start.place,
      velocity: { linear: NOTHING, angular: NOTHING },
    });
    return {
      at,
      velocity: {
        linear: start.velocity?.linear ?? velocity.linear,
        angular: start.velocity?.angular ?? velocity.angular,
      },
    };
  };
  const world: IPlaceState | string = begin();
  const own: IPlaceState | string = seen(world, second, "right");
  // A root with a way and no speed of its own goes along with the way.
  const starts: IPlaceState | string =
    typeof own === "string" || ridden === null
      ? own
      : {
          at: own.at,
          velocity: {
            linear: start?.velocity?.linear === undefined
              ? NOTHING
              : own.velocity.linear,
            angular: start?.velocity?.angular === undefined
              ? NOTHING
              : own.velocity.angular,
          },
        };

  const known: { readonly named: IAutoMovieResolvedFrame; readonly place: IMovingPlace }[] = [];
  return {
    start: starts,
    frameOf: (
      named: IAutoMovieResolvedFrame | null,
    ): IAutoMovieRigidTransform | IMovingPlace | string => {
      if (named === null)
        return ridden !== null ? UNMOVED : typeof world === "string" ? world : world.at;
      const standing: IAutoMovieRigidTransform | null = ridden === null
        ? standingFrame(staging, named, (owner) =>
            indexed.indexMovement().byBody.get(owner)?.some(({ place, attitude }) => place !== null || attitude !== null) ?? false,
          )
        : null;
      if (standing !== null) return standing;
      const same = known.find((one): boolean => sameInput(one.named, named));
      if (same !== undefined) return same.place;
      const frame: IMovingPlace = movingFrame(indexed, named);
      const place: IMovingPlace = {
        read: (at: number, side: AutoMovieCompilerSide): IPlaceState | string =>
          seen(frame.read(at, side), at, side),
        knots: [...frame.knots, ...(ridden?.knots ?? [])],
        rates: (from: number, to: number): RateBound => {
          const own: RateBound = frame.rates(from, to);
          if (ridden === null || own === null) return own;
          const around: RateBound = ridden.rates(from, to);
          if (around === null) return null;
          if (own === "shorter" || around === "shorter") return "shorter";
          const [there, here] = [frame.read(from, "right"), ridden.read(from, "right")];
          return typeof there === "string" || typeof here === "string"
            ? null
            : seenRates(
                around,
                own,
                AutoMovieGeometryVector3.distance(there.at.position, here.at.position),
                to - from,
              );
        },
      };
      known.push({ named, place });
      return place;
    },
  };
}
