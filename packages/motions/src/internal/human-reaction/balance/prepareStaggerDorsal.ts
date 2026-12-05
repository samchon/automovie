import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { walkLegDorsal } from "../../locomotion/walkLegDorsal";
import { prepareHumanFootSole } from "../../foot-support/prepareHumanFootSole";
import type { Distance } from "./Distance";
import type { IStaggerDorsalFoot } from "./IStaggerDorsalFoot";
import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import { prepareNearestStaggerBearing } from "./stagger-nearest/prepareNearestStaggerBearing";

/**
 * Prepare each planted foot's ankle dorsal limit by its share of the weight.
 *
 * The share follows the recovery's centre of pressure (`walkLeg.dorsal`). A
 * centre of pressure on one foot's outline loads that foot alone. Between the
 * outlines, each foot's share is the centre of pressure's distance from the
 * other outline over the sum of its distances from both (the lever rule, with
 * supports at the outlines' nearest points). A foot planted alone bears all.
 * The centre of pressure moves continuously and reaches the stance outline by
 * lift-off, so each share and its dorsal room run continuously from
 * touch-down to lift-off.
 *
 * @param body The body.
 * @returns Each foot's planting preparation and the dorsal limit reader.
 */
export function prepareStaggerDorsal(
  body: IAutoMovieMotionHumanBody,
): IStaggerDorsal {
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  const full: number = walkLegDorsal(1);
  return {
    place: { left: preparePlant("left"), right: preparePlant("right") },
    read,
  };

  function preparePlant(side: AutoMovieHumanSide): PlantFoot {
    const sole: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(
      body,
      side,
    );
    return (placement: IAutoMovieMotionHumanFoot.IPlacement): IStaggerDorsalPlant => {
      const outline: IAutoMovieVector3[] = hullOf(
        sole(placement).map(
          (q: IAutoMovieVector3): IAutoMovieVector3 => ({ x: q.x, y: 0, z: q.z }),
        ),
      );
      const nearest: ReturnType<typeof prepareNearestStaggerBearing> =
        prepareNearestStaggerBearing(outline);
      return {
        placement,
        toes: 0,
        distance: (pressure: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.distance(nearest(pressure), pressure),
      };
    };
  }

  function read(
    pressure: IAutoMovieVector3,
    feet: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalFoot>>,
  ): Partial<Record<AutoMovieHumanSide, number>> {
    const left: Distance | undefined = feet.left.distance;
    const right: Distance | undefined = feet.right.distance;
    if (left === undefined) return right === undefined ? {} : { right: full };
    if (right === undefined) return { left: full };
    const p: IAutoMovieVector3 = { x: pressure.x, y: 0, z: pressure.z };
    const awayLeft: number = left(p);
    const awayRight: number = right(p);
    const both: number = awayLeft + awayRight;
    const share: number = both > 0 ? awayLeft / both : 0.5;
    return { left: walkLegDorsal(1 - share), right: walkLegDorsal(share) };
  }
}

interface IStaggerDorsal {
  place: Readonly<Record<AutoMovieHumanSide, PlantFoot>>;
  read: (
    pressure: IAutoMovieVector3,
    feet: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalFoot>>,
  ) => Partial<Record<AutoMovieHumanSide, number>>;
}

type PlantFoot = (
  placement: IAutoMovieMotionHumanFoot.IPlacement,
) => IStaggerDorsalPlant;
