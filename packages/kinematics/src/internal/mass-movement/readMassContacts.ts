import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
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

/** Turn each relation of a phase between the bodies and something else into a contact. */
export function readMassContacts(
  props: AutoMovieKinematicsContactReading.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[]> {
  const { staging, schedule, pieces, bodies, phase, slips = true } = props;
  const { interval, relations }: { readonly interval: IAutoMovieMotionInterval; readonly relations: Int32Array } = schedule.phases[phase]!;
  const second: number = props.second ?? interval.start;
  const { tolerance } = staging.staging;
  const placing: IBodyPlacing = prepareBodyPlacing(SERVICE, staging, pieces, interval, second);
  const contacts: AutoMovieKinematicsMassMovement.IContact[] = [];
  const warnings: StagedFinding[] = [];

  for (const relation of relations) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[relation]!;
    const { statement, frames }: IAutoMovieResolvedStatement = resolved;
    if (statement.type !== "relation") continue;
    const a: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(SERVICE, staging, frames[0]!);
    if (!a.success) return a;
    const b: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(SERVICE, staging, frames[1]!);
    if (!b.success) return b;
    const sides: readonly [IRelationSide, IRelationSide] = [a.value, b.value];
    const [first, last]: readonly boolean[] = sides.map((side) => side.bodies.some((body) => bodies.includes(body)));
    if (first === last) continue;
    const borne: 0 | 1 = first ? 0 : 1;
    if (sides[borne].bodies.some((body) => !bodies.includes(body)))
      return refuseMass(SERVICE, "conflict", relation, "Two sides that belong to different bodies", `One frame of relation ${relation} is placed by bodies that are borne and by others that are not, so no side of it is the one that bears.`, "Name frames of the one side by the bodies that are borne alone.");

    const placed: IAutoMovieStagingResult<readonly [ISitePlace, ISitePlace]> = placeRelationSites(SERVICE, props, interval, placing, relation, sides, borne);
    if (!placed.success) return placed;
    const [bearer, other] = placed.value;
    const area = outlineContactArea(bearer, other, statement.tolerance?.distance ?? tolerance.distance);
    if (typeof area === "string")
      return refuseMass(SERVICE, "unsupported", relation, "Two surfaces that lie on each other", `Relation ${relation} cannot bear: ${area}`, "Place the one side on the other, within its outline.");

    const [near, far]: readonly (IAutoMovieRigSite | null)[] = borne ? [bearer.site, other.site] : [other.site, bearer.site];
    const [one, two]: readonly (IAutoMovieRigMaterial | undefined)[] = [near, far].map((site, side) =>
      (site ? staging.bodies[sides[side]!.body]!.rig.rig.materials?.find(({ id }) => id === site.material) : undefined));
    const paired: number | undefined = pairFriction(one, two);
    const friction: number | null = statement.friction ?? paired ?? null;
    const least = (name: "load" | "pull"): number | null => {
      const limits: readonly number[] = [bearer, other].flatMap(({ site }) => site?.[name] ?? []);
      return limits.length ? Math.min(...limits) : null;
    };
    const load = readContactLoad(resolved, schedule.seconds, interval, second);
    // A share that never comes is told where the shares of a phase are summed.
    if (load === null && statement.load?.type === "force")
      warnings.push({ ...refuseMass(SERVICE, "missing", relation, "A force that is stated at some second", `No key of the force of relation ${relation} ever comes, so its load is taken as open.`, "Key the force at a moment that comes, or state one number.").errors[0]!, severity: "warning" });

    const order: readonly [IRelationSide, IRelationSide] = borne ? sides : [sides[1], sides[0]];
    const lasts: boolean = interval.end > interval.start;
    const pair: IRollingPair | string | null = statement.meet === "surfaces" && area.normal && area.corners.length < 3 ? seePair(staging, frames[0]!, frames[1]!) : null;
    const round: IContactRound | null = pair && typeof pair !== "string" ? { pair, borne: pair.first === (borne === 0) } : null;
    const known: boolean = slips && lasts && area.normal !== null;
    const knots: readonly number[] = known ? listMovementKnots(staging, pieces, Int32Array.from(new Set(sides.flatMap((side) => side.bodies))), [], interval) : [];
    let slides: readonly AutoMovieKinematicsMassMovement.ISlide[] = [];
    if (known && friction !== null && friction < Infinity) {
      const middle: Vector = V.mean(area.corners);
      const slip: ContactSlip | null = prepareContactSlip(SERVICE, props, interval, second, order, middle, area.normal!, round);
      // What the relation states of its own counts for both cases. The reading of the staging fills it with that of the pair.
      const own: number | null = statement.friction === undefined || statement.friction === paired ? readContactSliding(one, two) : statement.friction;
      if (slip) slides = traceContactSlides(slip, knots, Math.min(friction, own ?? friction), tolerance);
    }
    const passes: AutoMovieKinematicsMassMovement.IPass | undefined = known && round ? readContactPass(props, interval, relation, round.borne, knots) : undefined;
    const moves: IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> =
      followContact(SERVICE, props, interval, second, order, placed.value, area.corners, lasts ? round : null, slides.length > 0);
    if (!moves.success) return moves;

    contacts.push({
      at: {
        relation, corners: area.corners, habit: area.habit, normal: area.normal, friction, most: least("load"), pull: least("pull"),
        share: load?.type === "share" ? load.value : null, force: load?.type === "force" ? load.value : null,
      },
      moves: moves.value,
      ...(load?.curve ? { load: load.curve } : {}), ...(slides.length ? { slides } : {}), ...(passes ? { passes } : {}),
    });
  }
  return { success: true, value: contacts, ...(warnings.length ? { warnings } : {}) };
}
