import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassReader } from "./IMassReader";
import { isWeighed } from "./isWeighed";
import { prepareMassInputs } from "./prepareMassInputs";
import type { prepareMassReaders } from "./prepareMassReaders";
import type { supportAnchor } from "./supportAnchor";

/**
 * Write the ways on which a common mass keeps the contacts that no joint can meet.
 *
 * The place of such a contact and the attitude of the root give the place of the mass at each second,
 * as with a hip that slides along a rail while the trunk leans. Keys alone would lay both beside each
 * other, and the contact would leave its place between two of them.
 *
 * Two surfaces that may roll on each other touch in a point that wanders, so they give no place. Nor does a
 * contact whose open direction turns, or one with a thing without weight, which goes with the body itself.
 */
export function leadsOfContacts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: Pick<IMassGroup, "body" | "phases">,
  { phase, bodies, contacts, interval }: IMassGroup.IPhase,
  massOf: ReturnType<typeof prepareMassReaders>,
  inputs: ReturnType<typeof prepareMassInputs> = prepareMassInputs(timed, pieces),
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.ILead[]> {
  const { passes, staging, schedule } = timed;
  const readBodies: IMassReader<IMassReader.IMoved> = (massOf.moved ?? massOf)(bodies);
  const rankOf = (relation: number): number => staging.statements[relation]!.rank ??
    Infinity;
  const bearing: ReadonlySet<number> = new Set(
    contacts.map(({ at: { relation } }) => relation),
  );
  // A contact that holds one direction alone may bear nothing, and yet it gives a place.
  const relations: readonly number[] = Array.from(schedule.phases[phase]!.relations)
    .filter((relation) => {
      const { statement, frames } = staging.statements[relation]!;
      return statement.type === "relation" && statement.meet === "frames" && placesRootAlone(timed, body, relation) &&
        (bearing.has(relation) || frames.every((frame) => bodiesOfFrame(frame).every((
          one,
        ) => one === body || staging.bodies[one]!.fixed)));
    })
    .sort((a, b) => rankOf(b) - rankOf(a));
  const leads: AutoMovieKinematicsMassMovement.ILead[] = [];
  for (const relation of relations) {
    const support: ReturnType<typeof supportAnchor> = inputs.anchor(
      timed,
      body,
      relation,
      phases[0]!.interval.start,
    );
    if (!support.success) return support;
    if (support.value === null) continue;
    const { own, anchor, frames, read } = support.value;
    const others: readonly number[] = bodiesOfFrame(anchor);
    if (
      others.some((one) => {
        const { fixed, rig } = staging.bodies[one]!;
        return !fixed && !isWeighed(rig, passes.weighRig?.(rig).masses);
      })
    )
      continue;
    let open: readonly IAutoMovieVector3[] | null = null;
    let turns: boolean = false;
    const way: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "place",
      seconds: secondsWithin(
        interval,
        bendsOf(staging, inputs.byBody(), [...bodies, ...others], body, interval),
      ),
      read: (second: number, side: AutoMovieCompilerSide) => {
        const found: ReturnType<typeof readBodies> = readBodies(second, side);
        if (!found.success) return found;
        const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
          timed,
          pieces,
          [own, ...frames],
          second,
          side,
        );
        if (!placed.success) return placed;
        const [site, ...rest] = placed.value;
        const { position, velocity, open: free } = read(rest);
        open ??= free;
        turns ||= free.some((axis, index) => AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, open![index]!)) > TURNED);
        const { mass } = found.value;
        const [at, rate]: readonly IAutoMovieVector3[] = [
          AutoMovieGeometryVector3.add(position, AutoMovieGeometryVector3.subtract(mass.centre, site!.at.position)),
          AutoMovieGeometryVector3.add(velocity, AutoMovieGeometryVector3.subtract(mass.velocity, site!.velocity.linear)),
        ];
        return {
          success: true,
          value: {
            values: Float64Array.of(at!.x, at!.y, at!.z),
            rates: Float64Array.of(rate!.x, rate!.y, rate!.z),
          },
        };
      },
      tolerance: staging.staging.tolerance.distance,
      name: "The place of a mass over a contact without a joint",
      tell: passes.tell,
    });
    if (!way.success) return way;
    if (
      !turns &&
      open !== null &&
      (open as readonly IAutoMovieVector3[]).length < 3
    )
      leads.push({ way: way.value, open });
  }
  return { success: true, value: leads };
}

/** Sine of the angle by which an open direction may turn and still count as one. A metre along it then errs by a micrometre. */
const TURNED: number = 1e-6;
