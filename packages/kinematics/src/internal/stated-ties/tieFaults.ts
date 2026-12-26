import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "../least-work/IFaults";
import type { KeptPart } from "../least-work/KeptPart";
import { movementParts } from "../least-work/movementParts";
import { prepareStatementPose } from "../least-work/prepareStatementPose";
import { searchFaults } from "../least-work/searchFaults";
import type { ITieGround } from "./ITieGround";
import type { followTie } from "./followTie";
import { prepareTieGround } from "./prepareTieGround";
import { sampleTie } from "./sampleTie";

/**
 * Find where what a stated coupling ties leaves its law.
 *
 * Split at changes of a coordinate condition, then observe each part separately.
 */
export function tieFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  followed: ReturnType<typeof followTie>,
  interval: IAutoMovieMotionInterval,
  prepared?: ITieGround | null,
  kept: KeptPart = () => null,
): IFaults {
  const { staging, pieces } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const tieGround: ITieGround | null =
    prepared ?? followed?.ground ?? prepareTieGround(staging, number);
  const poseAt: ReturnType<typeof prepareStatementPose> = prepareStatementPose(props, number);
  return searchFaults({
    // What a tie remembers comes from all seconds before.
    ...(followed === null ? { kept } : {}),
    parts: movementParts(
      props,
      one,
      Array.from(new Set(one.statements)).flatMap((relation) =>
        staging.statements[relation]!.frames.slice(0, 2),
      ),
      one.coordinates.flatMap(({ body, coordinates }) =>
        pieces
          .filter((piece) => piece.body === body && piece.interval.start <= interval.end && piece.interval.end >= interval.start)
          .flatMap((piece) => Array.from(coordinates, (coordinate) => piece.coordinates[coordinate]!)),
      ),
      [],
      interval,
    ).flatMap((part) => {
      if (followed === null || followed.cuts.length === 0) return [part];
      const borders = [part.start, ...followed.cuts.filter((cut) =>
        part.start < cut && cut < part.end), part.end];
      return borders.slice(1).map((end, index) =>
        ({ start: borders[index]!, end, still: part.still }));
    }),
    time: staging.staging.tolerance.time,
    side: one.from === one.to ? "left" : "right",
    read: (second, side) => sampleTie(props, number, followed, second, side, tieGround, poseAt(second, side)),
  });
}
