import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type {
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanRefusal } from "../../law";
import { requireHumanObjectCheck } from "../object-affordances/requireHumanObjectCheck";
import { AutoMovieMotionHumanObject } from "../../perform";

/**
 * Prepare the timed bow course from the string and bow geometry.
 *
 * @see https://doi.org/10.3813/AAA.918314
 */
export function prepareHumanBowHair(
  context: IAutoMovieMotionHumanActionContext,
  { bow, string, tilt, sounding, travel, clearance }: AutoMovieMotionHumanInstrumentStroke.IBowHair,
): AutoMovieMotionHumanInstrumentStroke.IBowHairPlan {
  requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, {
      prop: bow,
      sites: ["hairFrog", "hairTip"],
    }),
    "bow",
  );
  const bar: IAutoMovieAffordance = AutoMovieMotionHumanObject.site(context, {
    prop: string.entity,
    site: string.site,
    kinds: ["bar"],
    axis: "string",
  });
  const length: number = AutoMovieMotionHumanRefusal.Bound.above(
    "string.length",
    bar.length ?? 0,
    0,
    "m",
  );
  const frog: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: bow, site: "hairFrog" },
  })(0).position;
  const tip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", entity: bow, site: "hairTip" },
  })(0).position;
  const hair: number = AutoMovieMotionHumanRefusal.Bound.above(
    "bow.hairLength",
    AutoMovieEngineVector3.distance(frog, tip),
    0,
    "m",
  );
  const at: number = AutoMovieMotionHumanRefusal.Bound.within(
    "sounding",
    sounding,
    -0.5,
    0.5,
    "",
  );
  const from: number = AutoMovieMotionHumanRefusal.Bound.within(
    "travel.from",
    travel[0],
    0,
    1,
    "",
  );
  const to: number = AutoMovieMotionHumanRefusal.Bound.within(
    "travel.to",
    travel[1],
    0,
    1,
    "",
  );
  AutoMovieMotionHumanRefusal.Bound.above("travel", Math.abs(to - from), 0, "");
  const lift: IAutoMovieVector3 = {
    x: 0,
    y: AutoMovieMotionHumanRefusal.Bound.above("clearance", clearance, 0, "m"),
    z: 0,
  };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 1, y: 0, z: 0 },
  )(tilt);
  const hairAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    { x: 0, y: 0, z: 1 },
  );
  const point: IAutoMovieVector3 = { x: at * length, y: 0, z: 0 };
  const opening: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    hairAxis,
    -from * hair,
  );
  const finish: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    hairAxis,
    -to * hair,
  );
  const ready: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> =
    {
      type: "offset",
      of: string,
      transform: {
        position: AutoMovieEngineVector3.add(opening, lift),
        rotation: turn,
      },
    };
  const raised: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: ready,
  })(0).position;
  return {
    ready,
    contact: {
      type: "offset",
      of: string,
      transform: { position: opening, rotation: turn },
    },
    approach: AutoMovieEngineVector3.distance(frog, raised),
    path: {
      type: "polyline",
      points: [opening, finish, AutoMovieEngineVector3.add(finish, lift)],
    },
  };
}
