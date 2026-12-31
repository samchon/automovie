import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IContactMotion } from "./IContactMotion";
import type { IContactRound } from "./IContactRound";
import type { IMovementSource } from "./IMovementSource";
import type { IMovingContact } from "./IMovingContact";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { firstContactPieces } from "./firstContactPieces";
import { fitContactWay } from "./fitContactWay";
import { liesWhole } from "./liesWhole";
import { moveContactBearer } from "./moveContactBearer";
import { takeRelationSide } from "./takeRelationSide";

/**
 * Tell how a contact goes over an interval, from the second at which it was read.
 *
 * A round side touches below the point about which it turns, so the contact shifts with that point
 * and does not turn, whichever side bears. One that slides goes with the borne side as long as that
 * lies on the bearing one as a whole. Every other contact goes with what bears it. So does one
 * whose better way is not known.
 *
 * @param sides The bearing side, then the borne one.
 * @param places Both of them at that second.
 * @param corners Those of the contact at that second, in the world.
 * @param motion How the outlines move. Relative translation matters even without slip tracing.
 * @param tolerance The relation's distance tolerance used to clip both outlines.
 * @param anchor Which side of the movement owns the original reading.
 * @param retain Keep both moving outlines to cut the common area at each reading.
 */
export function followContact(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  sides: readonly [IRelationSide, IRelationSide],
  places: readonly [ISitePlace, ISitePlace],
  corners: readonly IAutoMovieVector3[],
  round: IContactRound | null,
  motion: "fixed" | "pinned" | "relative" | "sliding",
  tolerance: number,
  anchor: AutoMovieCompilerSide,
  retain?: (patches: NonNullable<IMovingContact["patches"]>) => void,
): Way {
  const { staging, pieces } = source;
  let arm: number | undefined;
  function radius(): number {
    if (arm !== undefined) return arm;
    arm = 0;
    for (const point of corners) arm = Math.max(arm, AutoMovieGeometryVector3.length(point));
    // A patch can leave the initial intersection and return on another edge.
    if (retain && motion !== "fixed")
      for (const { site, at } of places) {
        if (site?.surface.type !== "patch") continue;
        const offset: number = AutoMovieGeometryVector3.length(at.position);
        for (const { x, z } of site.surface.outline)
          arm = Math.max(arm, offset + AutoMovieGeometryMath.hypot(x, z));
      }
    return arm;
  }
  const move = (side: IRelationSide): Way => moveContactBearer(
    producer,
    source,
    interval,
    second,
    side,
    anchor,
    radius,
  );
  const borne: Way = move(sides[0]);
  if (!borne.success) return borne;
  if (
    round &&
    round.pair.round.body >= 0 &&
    firstContactPieces(pieces, round.pair.round.body, interval)?.place
  ) {
    const findings: StagedFinding[] = [];
    takeStaged(borne, findings);
    const flat = round.borne ? borne.value : takeStaged(move(sides[1]), findings);
    const side: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
      staging,
      round.pair.round,
    );
    takeStaged(side, findings);
    if (!flat?.attitude && side.success) {
      const rolled: Way = fitContactWay(
        producer,
        source,
        interval,
        second,
        side.value,
        false,
        anchor,
      );
      const movement = takeStaged(rolled, findings);
      return answerWith(rolled.success ? movement : borne.value, findings);
    }
    return answerWith(borne.value, findings);
  }
  if (motion === "fixed") return borne;
  const pinned = motion === "pinned";
  const pair = retain && !round && places[1].site?.surface.type === "patch" &&
    (places[0].site?.surface.type === "patch" ||
      places[0].solid?.shape.kind === "terrain" ||
      (pinned && !places[0].site && !places[0].solid));
  const whole = motion === "sliding" && liesWhole(places[0], places[1], corners, tolerance);
  if (!whole && !pair) return borne;
  const own = move(sides[1]);
  if (!own.success) {
    const findings: StagedFinding[] = [];
    takeStaged(borne, findings);
    takeStaged(own, findings);
    return answerWith(borne.value, findings);
  }
  const rotates = (one: IContactMotion | null): boolean =>
    !!one?.attitude || !!one?.transport?.turns;
  if (pair && (pinned ? rotates(own.value) || rotates(borne.value) : own.value || borne.value))
    retain({
      sites: places,
      motions: [borne.value, own.value],
      ...(pinned && { pinned }),
      tolerance,
    });
  // One outline may supply the displacement while the other limits the
  // footprint. Either fit can reach the resolution of the phase clock.
  const way = whole ? own : borne;
  if (!own.warnings && !borne.warnings) return way;
  return { ...way, warnings: [...(borne.warnings ?? []), ...(own.warnings ?? [])] };
}

type Way = IAutoMovieStagingResult<IAutoMovieResolvedPieces | null, IAutoMovieResolvedPieces | null>;
