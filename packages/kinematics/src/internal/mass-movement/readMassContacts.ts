import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieRigMaterial,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { takeStaged } from "../staged-answers/takeStaged";
import { pairFriction } from "../staging-reading/pairFriction";
import type { IRollingPair } from "../surface-rolling/IRollingPair";
import { seePair } from "../surface-rolling/seePair";
import type { ContactSlip } from "./ContactSlip";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IContactRound } from "./IContactRound";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { followContact } from "./followContact";
import { listMovementKnots } from "./listMovementKnots";
import { outlineContactArea } from "./outlineContactArea";
import { placeRelationSites } from "./placeRelationSites";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { prepareContactSlip } from "./prepareContactSlip";
import { readContactLoad } from "./readContactLoad";
import { readContactPass } from "./readContactPass";
import { readContactSliding } from "./readContactSliding";
import { refuseMass } from "./refuseMass";
import { takeRelationSide } from "./takeRelationSide";
import { traceContactSlides } from "./traceContactSlides";

const SERVICE: string = "AutoMovieKinematicsContactReading.read";

const UP: Vector = { x: 0, y: 1, z: 0 };

/**
 * Turn each relation of a phase between the bodies and something else into a contact.
 *
 * Two sides that do not lie on each other still press as their relation states it, at the place of
 * the borne side. A contact of which nobody knows how it goes stays where it was read. A relation
 * that has no bearing side, or a side without a place, gives none. Each of them is told.
 */
export function readMassContacts(
  props: AutoMovieKinematicsContactReading.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[], readonly AutoMovieKinematicsMassMovement.IContact[]> {
  const { staging, schedule, pieces, bodies, phase, slips = true } = props;
  const { interval, relations }: { readonly interval: IAutoMovieMotionInterval; readonly relations: Int32Array } = schedule.phases[phase]!;
  const second: number = props.second ?? interval.start;
  const { tolerance } = staging.staging;
  const placing: IBodyPlacing = prepareBodyPlacing(
    SERVICE,
    staging,
    pieces,
    interval,
    second,
  );
  const contacts: AutoMovieKinematicsMassMovement.IContact[] = [];
  const findings: StagedFinding[] = [];

  for (const relation of relations) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[relation]!;
    const { statement, frames }: IAutoMovieResolvedStatement = resolved;
    if (statement.type !== "relation") continue;
    const a: IRelationSide | null = takeStaged(
      takeRelationSide(staging, frames[0]!),
      findings,
    );
    const b: IRelationSide | null = takeStaged(
      takeRelationSide(staging, frames[1]!),
      findings,
    );
    if (!a || !b) continue;
    const sides: readonly [IRelationSide, IRelationSide] = [a, b];
    const [first, last]: readonly boolean[] = sides.map((side) =>
      side.bodies.some((body) => bodies.includes(body)),
    );
    if (first === last) continue;
    const borne: 0 | 1 = first ? 0 : 1;
    if (sides[borne].bodies.some((body) => !bodies.includes(body))) {
      findings.push(
        ...refuseMass(SERVICE, "conflict", relation, "Two sides that belong to different bodies", `One frame of relation ${relation} is placed by bodies that are borne and by others that are not, so no side of it is the one that bears, and it bears nothing.`, "Name frames of the one side by the bodies that are borne alone.").errors,
      );
      continue;
    }

    const placed: readonly [ISitePlace, ISitePlace] | null = takeStaged(
      placeRelationSites(
        SERVICE,
        props,
        interval,
        placing,
        second,
        relation,
        sides,
        borne,
      ),
      findings,
    );
    if (!placed) continue;
    const [bearer, other] = placed;
    const found = outlineContactArea(
      bearer,
      other,
      statement.tolerance?.distance ?? tolerance.distance,
    );
    if (typeof found === "string")
      findings.push(...refuseMass(SERVICE, "conflict", relation, "Two surfaces that lie on each other", `Relation ${relation} states a contact that its sides do not have: ${found} It is taken to press at the place of the borne side.`, "Place the one side on the other, within its outline.").errors);
    const area = typeof found === "string"
      ? {
          corners: [other.at.position],
          habit: null,
          normal: readNormal(bearer, other),
        }
      : found;

    const [near, far]: readonly (IAutoMovieRigSite | null)[] = borne
      ? [bearer.site, other.site]
      : [other.site, bearer.site];
    const [one, two]: readonly (IAutoMovieRigMaterial | undefined)[] = [near, far].map((
      site,
      side,
    ) =>
      (site ? staging.bodies[sides[side]!.body]!.rig.rig.materials?.find((
        { id },
      ) => id === site.material) : undefined));
    const paired: number | undefined = pairFriction(one, two);
    const friction: number | null = statement.friction ?? paired ?? null;
    const least = (name: "load" | "pull"): number | null => {
      const limits: readonly number[] = [bearer, other].flatMap(
        ({ site }) => site?.[name] ?? [],
      );
      return limits.length ? Math.min(...limits) : null;
    };
    const load = readContactLoad(resolved, schedule.seconds, interval, second);
    // A share that never comes is told where the shares of a phase are summed.
    if (load === null && statement.load?.type === "force")
      findings.push({ ...refuseMass(SERVICE, "missing", relation, "A force that is stated at some second", `No key of the force of relation ${relation} ever comes, so its load is taken as open.`, "Key the force at a moment that comes, or state one number.").errors[0]!, severity: "warning" });

    const order: readonly [IRelationSide, IRelationSide] = borne
      ? sides
      : [sides[1], sides[0]];
    const lasts: boolean = interval.end > interval.start;
    const pair: IRollingPair | string | null = statement.meet === "surfaces" && area.normal && area.corners.length < 3
      ? seePair(staging, frames[0]!, frames[1]!)
      : null;
    const round: IContactRound | null = pair && typeof pair !== "string"
      ? { pair, borne: pair.first === (borne === 0) }
      : null;
    const known: boolean = slips && lasts && area.normal !== null;
    const knots: readonly number[] = known
      ? listMovementKnots(
          staging,
          pieces,
          Int32Array.from(new Set(sides.flatMap((side) => side.bodies))),
          [],
          interval,
        )
      : [];
    let slides: readonly AutoMovieKinematicsMassMovement.ISlide[] = [];
    if (known && friction !== null && friction < Infinity) {
      const middle: Vector = V.mean(area.corners);
      const slip: ContactSlip | null = prepareContactSlip(
        SERVICE,
        props,
        interval,
        second,
        order,
        middle,
        area.normal!,
        round,
      );
      // What the relation states of its own counts for both cases. The reading of the staging fills it with that of the pair.
      const own: number | null = statement.friction === undefined || statement.friction === paired
        ? readContactSliding(one, two)
        : statement.friction;
      if (slip)
        slides =
          traceContactSlides(slip, knots, Math.min(friction, own ?? friction), tolerance);
    }
    const passes: AutoMovieKinematicsMassMovement.IPass | undefined = known && round
      ? readContactPass(props, interval, relation, round.borne, knots)
      : undefined;
    const moves: IAutoMovieResolvedPieces | null =
      takeStaged(
        followContact(
          SERVICE,
          props,
          interval,
          second,
          order,
          placed,
          area.corners,
          lasts ? round : null,
          slides.length > 0,
        ),
        findings,
      );

    contacts.push({
      at: {
        relation,
        corners: area.corners,
        habit: area.habit,
        normal: area.normal,
        friction,
        most: least("load"),
        pull: least("pull"),
        share: load?.type === "share" ? load.value : null,
        force: load?.type === "force" ? load.value : null,
      },
      moves,
      ...(load?.curve ? { load: load.curve } : {}),
      ...(slides.length ? { slides } : {}),
      ...(passes ? { passes } : {}),
    });
  }
  return answerWith(contacts, findings);
}

/** Direction from the side that bears to the other one, or `null` when neither names a site. */
function readNormal(bearer: ISitePlace, borne: ISitePlace): Vector | null {
  if (bearer.site) return Rigid.prepareDirection(bearer.at)(UP);
  return borne.site ? V.scale(Rigid.prepareDirection(borne.at)(UP), -1) : null;
}
