import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { joinHumanParts } from "../../part-composition/joinHumanParts";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import type { IHumanClosedCollarCourse as ICollarCourse } from "./IHumanClosedCollarCourse";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";
import { prepareHumanClosedCollarCourse as course } from "../hands/prepareHumanClosedCollarCourse";

/** Lower a closed rigid collar over a stationary head and wear it at release. */
export function prepareHumanReachClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, garment, held }: typeof props = props;
  const route: ICollarCourse = course(context, props, "prepare");
  return joinHumanParts([
    AutoMovieMotionHumanCustody.share(context, {
      phases,
      prop: garment,
      frame: { type: "world", transform: IDENTITY },
      holders: [{ side: held!.hand, site: held!.site, end: "end" as Instant }],
      path: [
        { time: "start" as Instant, pose: route.entry },
        { time: props.times.opening, pose: route.opening },
        { time: props.times.clear, pose: route.clear },
      ],
    }),
    prepareHumanPart({
      events: [
        { name: "collarOpening", time: times.opening },
        { name: "collarClear", time: times.clear },
        { name: "collarWorn", time: times.end },
      ],
      wears: [{ prop: garment, bone: "neck", start: 1 }],
    }),
  ]);
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
