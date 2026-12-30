import type {
  IAutoMovieStagingRelationEdge,
  IAutoMovieStagingTolerance,
} from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import { sharedApproach } from "../statement/sharedApproach";
import { sharedDirections } from "../statement/sharedDirections";
import { sharedFrame } from "../statement/sharedFrame";
import { sharedMoment } from "../statement/sharedMoment";
import { sharedNumber } from "../statement/sharedNumber";
import { sharedScalar } from "../statement/sharedScalar";

/** Keep a guide's inputs across the stationary and driven parts of a single contact. */
export function passageJoin(
  phase: "waits" | "rides" | "stays",
  { a, b, begin, closes, end, hold, lead, load, cord, tolerance, except, friction }: IAutoMovieMotionJoin,
): IAutoMovieMotionJoin {
  // Only the last phase is outside the cuttable way.
  const scope: string = phase === "stays" ? "@Handling/" : "@Handling/../";
  const limits = ({ distance, angle, time }: IAutoMovieStagingTolerance): IAutoMovieStagingTolerance => ({
    ...(distance === undefined ? {} : { distance: sharedNumber(`${scope}distance`, distance) }),
    ...(angle === undefined ? {} : { angle: sharedNumber(`${scope}angle`, angle) }),
    ...(time === undefined ? {} : { time: sharedNumber(`${scope}time`, time) }),
  });
  const edge = (
    id: string,
    value: IAutoMovieStagingRelationEdge,
  ): IAutoMovieStagingRelationEdge => ({
    ...value,
    over: sharedNumber(`${id}.over`, value.over),
    ...(value.clear === undefined ? {} : { clear: sharedNumber(`${id}.clear`, value.clear) }),
    ...(value.speed === undefined ? {} : { speed: sharedNumber(`${id}.speed`, value.speed) }),
    ...(value.speedTolerance === undefined ? {} : { speedTolerance: sharedNumber(`${id}.speedTolerance`, value.speedTolerance) }),
    ...(value.approach === undefined ? {} : { approach: sharedApproach(`${id}.approach`, value.approach) }),
  });
  return {
    a: sharedFrame(`${scope}passage`, a),
    b: sharedFrame(`${scope}load`, b),
    ...(lead === undefined ? {} : { lead: sharedScalar(`${scope}lead`, lead) }),
    ...(hold === undefined ? {} : { hold: sharedDirections(`${scope}hold`, hold) }),
    ...(phase === "waits" && begin !== undefined ? { begin } : {}),
    ...(phase === "waits" && closes !== undefined ? { closes } : {}),
    ...(phase === "stays" && end !== undefined ? { end } : {}),
    ...(friction === undefined ? {} : { friction }),
    ...(load === undefined ? {} : {
      load: load.type === "force"
        ? { ...load, normal: sharedScalar(`${scope}normal`, load.normal) }
        : { ...load, share: sharedScalar(`${scope}share`, load.share) },
    }),
    ...(cord === undefined ? {} : { cord: { at: sharedScalar(`${scope}cord`, cord.at) } }),
    ...(tolerance === undefined ? {} : { tolerance: limits(tolerance) }),
    ...(except === undefined ? {} : {
      except: except.map((gap, index: number) => {
        const id: string = `${scope}gap${index}`;
        return {
          ...gap,
          from: sharedMoment(`${id}.from`, gap.from),
          to: gap.to === null ? null : sharedMoment(`${id}.to`, gap.to),
          ...(gap.begin === undefined ? {} : { begin: edge(`${id}.begin`, gap.begin) }),
          ...(gap.end === undefined ? {} : { end: edge(`${id}.end`, gap.end) }),
        };
      }),
    }),
  };
}
