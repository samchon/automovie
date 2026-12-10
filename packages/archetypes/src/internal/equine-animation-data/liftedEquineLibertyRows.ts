import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { partEquineModel } from "../equine-body-placement/partEquineModel";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { radiusEquineBar } from "../equine-body-placement/radiusEquineBar";
import { barEquineLibertyRows } from "./barEquineLibertyRows";

/**
 * The least turn of the tail about its dock, degrees, that rests its tip on
 * the floor once the trunk has moved from one motion to another: the tip
 * circles the dock in the heading's sagittal plane, so its height is a cosine
 * of the turn, solved in closed form.
 */
export function liftedEquineLibertyRows<Id extends string, D extends string>(
  standing: AutoMovieArchetype<Id, D>,
  from: AutoMovieArchetypeFrame.IMotion,
  to: AutoMovieArchetypeFrame.IMotion,
  forward: IAutoMovieVector3,
  floor: number,
): number {
  // The caudal bars turn together about the dock: the first bar's joint and the last bar's far end.
  const tail: IAutoMovieModelPart = partEquineModel(standing, "tail");
  const ends: readonly IAutoMovieVector3[] = [
    barEquineLibertyRows(tail)[0]!,
    barEquineLibertyRows(partEquineModel(standing, "tailTip"))[1]!,
  ];
  function carry(point: IAutoMovieVector3): IAutoMovieVector3 {
    return pointEquineBodyPose(
      to,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(from.rotation),
        AutoMovieEngineVector3.subtract(point, from.translation),
      ),
    );
  }
  const root: IAutoMovieVector3 = carry(ends[0]!);
  const tip: IAutoMovieVector3 = carry(ends[1]!);
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(tip, root);
  const z: number = AutoMovieEngineVector3.dot(offset, forward);
  const length: number = Math.hypot(z, offset.y);
  const height: number = floor + radiusEquineBar(tail) - root.y;
  if (tip.y - radiusEquineBar(tail) >= floor) return 0;
  const alpha: number = Math.atan2(z, offset.y);
  const spread: number = Math.acos(Math.max(-1, Math.min(1, height / length)));
  const turns: readonly number[] = [spread - alpha, -spread - alpha];
  const least: number = turns.reduce((best: number, each: number): number =>
    Math.abs(each) < Math.abs(best) ? each : best,
  );
  return (least * 180) / Math.PI;
}
