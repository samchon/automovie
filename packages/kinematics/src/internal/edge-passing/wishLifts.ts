import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedFrame } from "../target-solving/IAskedFrame";
import { OPEN_DIRECTIONS } from "../target-solving/OPEN_DIRECTIONS";
import { askFrames } from "../target-solving/askFrames";
import type { IEdgeLift } from "./IEdgeLift";
import { liftAt } from "./liftAt";

/**
 * State the lifts that act at a second as goals of that second, in a staging of their own.
 *
 * The height counts like a distance that is kept, so no touch gives way to it. Below every wish
 * stands that the frame keeps its place sideways and its attitude. So it is lifted straight, and
 * leans only where its joints cannot lift it otherwise.
 *
 * @param movement The movement without the lifts, from which each height is counted.
 */
export function wishLifts(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  lifts: readonly IEdgeLift[],
  second: number,
): IAutoMovieStagingResult<IWished> {
  const { staging, schedule } = timed;
  const wishes: IAskedFrame[] = [];
  const numbers: number[] = [];
  const heights: readonly number[] = lifts.map((lift) => liftAt(lift, second));
  for (const [index, lift] of lifts.entries()) {
    const height: number = heights[index]!;
    if (height <= 0) {
      numbers.push(-1);
      continue;
    }
    const relation: IAutoMovieResolvedStatement = staging.statements[lift.statement]!;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [lift.frames[0]!, lift.frames[lift.moving]!],
      second,
      second === schedule.seconds[1] ? "left" : "right",
    );
    if (!placed.success) return placed;
    const [{ at: { rotation } }, { at }] = placed.value as readonly [IMoving, IMoving];
    // The first frame goes away against its own normal.
    const way: number = lift.moving === 1 ? height : -height;
    const shift: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      { x: 0, y: way, z: 0 },
    );
    const asked = (
      place: IAutoMovieRigidTransform,
    ): Pick<IAskedFrame, "statement" | "in" | "frame"> => ({
      statement: lift.statement,
      in: { type: "fixed", body: -1, link: -1, site: -1, transform: place } satisfies IAutoMovieResolvedFrameFixed,
      frame: relation.frames[lift.moving]!,
    });
    numbers.push(staging.statements.length + wishes.length);
    wishes.push({
      ...asked({ position: at.position, rotation }),
      hold: {
        ...OPEN_DIRECTIONS,
        y: way > 0
          ? { type: "bounded", least: way }
          : { type: "bounded", most: way },
      },
      rank: Math.max(
        AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" }),
        relation.rank ?? 0,
      ),
    });
    // The highest lifts of one link give their preferences together. The lower
    // ones ask only for their clearance, so they never pull against a higher lift.
    const isLeading: boolean = lifts.every(
      (other, place) => heights[place]! <= height || !movesSame(lift, other),
    );
    if (isLeading)
      wishes.push({ ...asked({ position: AutoMovieGeometryVector3.add(at.position, shift), rotation: at.rotation }), hold: {}, rank: null });
  }
  const wished: IAutoMovieStagingResult<ITimed> = askFrames(
    timed,
    second,
    wishes,
    "lift",
  );
  return wished.success
    ? { success: true, value: { timed: wished.value, statements: numbers } }
    : wished;

  function movesSame(one: IEdgeLift, other: IEdgeLift): boolean {
    const [a, b]: readonly IAutoMovieResolvedFrame[] = [one, other].map(
      ({ statement, moving }) => staging.statements[statement]!.frames[moving]!,
    );
    return a?.type === "fixed" &&
      b?.type === "fixed" &&
      a.body === b.body &&
      a.link === b.link;
  }
}

/** A staging that asks for the height of some lifts at one second. */
interface IWished {
  readonly timed: ITimed;

  /** For each lift the number of the statement that asks for its height, or -1 where it adds nothing. */
  readonly statements: readonly number[];
}
