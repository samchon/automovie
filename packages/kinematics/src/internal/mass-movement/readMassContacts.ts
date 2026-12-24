import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IRelationSide } from "./IRelationSide";
import type { ISitePlace } from "./ISitePlace";
import { moveContactBearer } from "./moveContactBearer";
import { outlineContactArea } from "./outlineContactArea";
import { placeRelationSites } from "./placeRelationSites";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { readContactFriction } from "./readContactFriction";
import { refuseMass } from "./refuseMass";
import { takeRelationSide } from "./takeRelationSide";

const SERVICE: string = "AutoMovieKinematicsContactReading.read";

/** Turn each relation of a phase between the bodies and something else into a contact. */
export function readMassContacts(
  props: AutoMovieKinematicsContactReading.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[]> {
  const { staging, schedule, pieces, bodies, phase } = props;
  const { interval, relations }: { readonly interval: IAutoMovieMotionInterval; readonly relations: Int32Array } = schedule.phases[phase]!;
  const second: number = props.second ?? interval.start;
  const placing: IBodyPlacing = prepareBodyPlacing(SERVICE, staging, pieces, interval, second);
  const contacts: AutoMovieKinematicsMassMovement.IContact[] = [];

  for (const relation of relations) {
    const { statement, frames }: IAutoMovieResolvedStatement = staging.statements[relation]!;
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
    const area = outlineContactArea(bearer, other, statement.tolerance?.distance ?? staging.staging.tolerance.distance);
    if (typeof area === "string")
      return refuseMass(SERVICE, "unsupported", relation, "Two surfaces that lie on each other", `Relation ${relation} cannot bear: ${area}`, "Place the one side on the other, within its outline.");
    const moves: IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> =
      moveContactBearer(SERVICE, props, interval, second, sides[1 - borne]!, area.corners, staging.staging.tolerance);
    if (!moves.success) return moves;

    const load = statement.load;
    const stated: number | null = !load ? null : typeof (load.type === "share" ? load.share : load.normal) === "number" ? (load.type === "share" ? load.share : load.normal) as number : NaN;
    if (Number.isNaN(stated))
      return refuseMass(SERVICE, "unsupported", relation, "A load that is one number", `Relation ${relation} states a load that changes over time, which is not implemented yet.`, "State one number for the load, or wait for a version that has it.");
    const materials: readonly (IAutoMovieRigMaterial | undefined)[] = [bearer, other].map(({ site }, index) => {
      const { body }: IRelationSide = sides[index === 0 ? 1 - borne : borne]!;
      return site ? staging.bodies[body]!.rig.rig.materials?.find(({ id }) => id === site.material) : undefined;
    });
    const least = (name: "load" | "pull"): number | null => {
      const limits: readonly number[] = [bearer, other].flatMap(({ site }) => site?.[name] ?? []);
      return limits.length ? Math.min(...limits) : null;
    };
    contacts.push({
      at: {
        relation, corners: area.corners, habit: area.habit, normal: area.normal,
        friction: statement.friction ?? readContactFriction(materials[0], materials[1]),
        most: least("load"), pull: least("pull"),
        share: load?.type === "share" ? stated : null, force: load?.type === "force" ? stated : null,
      },
      moves: moves.value,
    });
  }
  return { success: true, value: contacts };
}
