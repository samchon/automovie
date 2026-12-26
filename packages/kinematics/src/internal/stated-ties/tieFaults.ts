import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "../least-work/IFaults";
import { movementParts } from "../least-work/movementParts";
import { searchFaults } from "../least-work/searchFaults";
import type { ITieGround } from "./ITieGround";
import type { followTie } from "./followTie";
import { prepareTieGround } from "./prepareTieGround";
import { sampleTie } from "./sampleTie";

/**
 * Find where what a stated coupling ties leaves its law.
 *
 * It is read at the pictures, because the members can belong to several bodies and to frames
 * that turn, so what they add up to is no cubic.
 */
export function tieFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  followed: ReturnType<typeof followTie>,
  interval: IAutoMovieMotionInterval,
  prepared?: ITieGround | null,
): IFaults {
  const { staging, pieces } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const tieGround: ITieGround | null =
    prepared ?? followed?.ground ?? prepareTieGround(staging, number);
  return searchFaults({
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
    ),
    side: one.from === one.to ? "left" : "right",
    read: (second, side) => sampleTie(props, number, followed, second, side, tieGround),
  });
}
