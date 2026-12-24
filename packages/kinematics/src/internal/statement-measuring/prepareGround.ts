import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFramePlace } from "../frame-reading/IFramePlace";
import type { IFrameScene } from "../frame-reading/IFrameScene";
import { placeFrame } from "../frame-reading/placeFrame";
import { sameContent } from "../frame-reading/sameContent";
import type { IMeasuringGround } from "./IMeasuringGround";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { askStatement } from "./askStatement";
import { framesOfAsk } from "./framesOfAsk";
import { holdingRelations } from "./holdingRelations";
import { innerFrames } from "./innerFrames";
import { sweepBodies } from "./sweepBodies";

/**
 * Work out once what some statements ask at a second and where everything stands that does
 * not depend on the pose which is searched: other moments and the bases.
 *
 * A frame that stays where it was is placed in the pose of its moment. The inner ones come
 * first, because an outer one may be made of them.
 */
export function prepareGround(
  props: Omit<AutoMovieKinematicsStatementMeasuring.IProps, "statement" | "pose" | "unknowns">,
  statements: Iterable<number>,
): IAutoMovieStagingResult<IMeasuringGround> {
  const { staging, second, side, seconds, solids } = props;
  const asks: Map<number, readonly StatementAsk[]> = new Map();
  for (const number of statements) {
    const asked: IAutoMovieStagingResult<readonly StatementAsk[]> = askStatement(props, number);
    if (!asked.success) return asked;
    asks.set(number, asked.value);
  }
  const frames: readonly IAutoMovieResolvedFrame[] = [...asks.values()].flat().flatMap(framesOfAsk);
  const held: readonly IAutoMovieResolvedFrameDerived[] = innerFrames(frames, "held");
  const based: readonly IAutoMovieResolvedFrameDerived[] = innerFrames(frames, "base");

  const stays: AutoMovieKinematicsFrameReading.IKept[] = [];
  const whole: Pick<IFrameScene, "bodies" | "relations"> = { bodies: staging.bodies, relations: holdingRelations(staging, seconds, second, side) };
  let bases: IFrameScene["bases"] = null;
  if (props.bases !== null && based.length > 0) {
    const swept = sweepBodies(whole, props.bases, based.flatMap(({ of }) => of), null, true);
    if (!swept.success) return swept;
    bases = swept.value.links;
  }
  const placing: IMeasuringGround["placing"] = { ...whole, loose: [], bases, kept: stays };

  const kept: Map<number, IMeasuringScene> = new Map();
  for (const { moment, pose } of props.kept) {
    const then: Pick<IFrameScene, "bodies" | "relations"> = { bodies: staging.bodies, relations: holdingRelations(staging, seconds, seconds[moment]!, side) };
    const swept = sweepBodies(then, pose, [...frames, ...held.flatMap(({ of }) => of)], null, false);
    if (!swept.success) return swept;
    const { links, moves } = swept.value;
    kept.set(moment, { pose, placing: { ...placing, ...then, links }, moves, columns: [], width: 0, kept, solids: null });
  }
  for (const frame of held) {
    const there: IMeasuringScene | undefined = kept.get(frame.moment);
    // A moment without a pose is told where the frame is read.
    if (there === undefined || stays.some((one) => sameContent(one.frame, frame))) continue;
    const placed: IAutoMovieStagingResult<IFramePlace> = placeFrame(there.placing, frame.of[0]!);
    if (!placed.success) return placed;
    stays.push({ frame, at: placed.value.at });
  }
  return { success: true, value: { staging, second, side, seconds, asks, placing, kept, solids } };
}
