import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { IContactLoad } from "./IContactLoad";
import type { IContactWrench } from "./IContactWrench";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadRegion } from "./ILoadRegion";
import type { IRegionReserve } from "./IRegionReserve";
import { isLimitedContact } from "./isLimitedContact";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureMassLoads } from "./measureMassLoads";
import { measureRegionReserve } from "./measureRegionReserve";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { readContactWrench } from "./readContactWrench";
import { refuseMass } from "./refuseMass";

const SERVICE: string = "AutoMovieKinematicsMassSupport.measure";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Compare a motion with what all its contacts together can bear, at one moment.
 *
 * The force and the moment that the motion asks for act along one line. The region of the
 * places of that line is the hull of the contacts where parallel forces decide it, and
 * else the region of static equilibrium with round friction cones. Where the size of a force
 * is limited, pyramids inside those cones stand for them. The centre keeps its reserve
 * exactly when the line does.
 */
export function measureMassSupport(
  props: AutoMovieKinematicsMassSupport.IProps,
  prepareSearch?: IBoundedSupportSolver["search"],
): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> {
  const { gravity, contacts, tolerance } = props;
  if (!contacts.length)
    return refuseMass(SERVICE, "missing", null, "At least one contact", "Nothing bears the bodies, so nothing can be said about a support.", "Ask about a support only while a contact bears the bodies.");
  const unknown: AutoMovieKinematicsMassSupport.IContact | undefined = contacts.find(
    ({ normal, friction }) => normal && friction === null,
  );
  if (unknown)
    return refuseMass(SERVICE, "missing", unknown.relation, "A coefficient of friction", `Relation ${unknown.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");

  const wrench: IContactWrench = readContactWrench(props);
  const length: number = V.length(wrench.force);
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0
    ? V.scale(gravity, -1 / fall)
    : { x: 0, y: 1, z: 0 };
  // Contacts that pull the bodies down are read square to the force instead of the weight.
  const frame: ILevelFrame = prepareLevelFrame(
    length > 0 && V.dot(wrench.force, up) <= ROUNDING * length
      ? V.scale(wrench.force, 1 / length)
      : up,
  );
  if (length === 0) {
    // With no resultant, translating the centre leaves the moment unchanged.
    const loads = measureMassLoads(contacts, wrench, props.centre, 0, props.loads);
    if (loads === "undecided")
      return refuseMass(SERVICE, "undecided", null, "Equilibrium of the contacts", "The search for reactions with zero resultant ended without an answer.", "Check the stated contact forces and the moment about the centre.");
    return {
      success: true,
      value: {
        reserve: loads ? Infinity : -Infinity,
        toward: frame.leave({ x: 1, y: 0, z: 0 }),
        edges: [],
        loads: props.loads && loads ? loads : null,
        binding: loads ? new Int32Array() : listRelations(contacts),
      },
    };
  }

  const turned: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
    (contact) => ({
      ...contact,
      corners: contact.corners.map(frame.enter),
      normal: contact.normal && frame.enter(contact.normal),
      ...(contact.slides ? { slides: { ...contact.slides, against: frame.enter(contact.slides.against) } } : {}),
      ...(contact.passes ? { passes: { ...contact.passes, along: frame.enter(contact.passes.along) } } : {}),
    }),
  );
  const asked: IContactWrench = {
    ...wrench,
    force: frame.enter(wrench.force),
    moment: frame.enter(wrench.moment),
    shift: frame.enter(wrench.shift),
  };
  const centre: Vector = frame.enter(props.centre);
  const near: number = ROUNDING *
    Math.max(V.length(centre), ...turned.flatMap((
    { corners },
  ) => corners.map((
    corner,
  ) => V.length(corner) + V.distance(corner, centre))));

  const line: Vector = V.add(centre, asked.shift);
  const question: IBearingQuestion = {
    contacts: turned,
    force: asked.force,
    twist: asked.twist,
    height: line.y,
    near,
  };
  const flat: ILoadRegion | undefined = measureFlatSupport(question);
  const region: ILoadRegion | undefined = flat ??
    (contacts.some(isLimitedContact) ? measureBoundedSupport(question, tolerance, true, prepareSearch) : measureSupportRegion(question, tolerance));
  if (!region)
    return refuseMass(SERVICE, "undecided", null, "The borders of what contacts with limits can bear", `The search for the borders of ${contacts.length} contacts, some of which have a limit, ended without an answer.`, "Ask with a greater `tolerance`, or take the limit out of the relation.");
  if (!region.bears) {
    const level: Vector = { x: asked.force.x, y: 0, z: asked.force.z };
    const aside: number = V.length(level);
    return {
      success: true,
      value: {
        reserve: -Infinity,
        toward: frame.leave(
          aside > 0 ? V.scale(level, -1 / aside) : { x: 1, y: 0, z: 0 },
        ),
        edges: [],
        loads: null,
        binding: listRelations(contacts),
      },
    };
  }
  const reserve: IRegionReserve = measureRegionReserve(region, line, near);
  let loads: readonly IContactLoad[] | "undecided" | undefined;
  if (props.loads && reserve.reserve >= 0) {
    // A single level contact that bears the vertical load and its turn
    // has no share to solve. Its pressure point is the line on the plane.
    if (
      flat && turned.length === 1 && asked.twist !== 0 &&
      asked.force.x === 0 && asked.force.z === 0 && asked.force.y > 0
    ) loads = [{
      force: asked.force,
      point: { x: line.x, y: turned[0]!.corners[0]!.y, z: line.z },
      moment: { x: 0, y: asked.twist, z: 0 },
    }];
    else loads = measureMassLoads(turned, asked, centre, near);
  }
  if (loads === "undecided" || (props.loads && reserve.reserve >= 0 && !loads))
    return refuseMass(SERVICE, "undecided", reserve.reserve, "The force of each contact", "The contacts can bear the motion, but the search for their forces ended without an answer.", "Ask without `loads`, or move the centre of mass away from the border of the support.");
  return {
    success: true,
    value: {
      reserve: reserve.reserve,
      toward: frame.leave({ x: reserve.x, y: 0, z: reserve.z }),
      edges: region.sides.map(({ x, z, most }) => ({
        normal: frame.leave({ x, y: 0, z }),
        most: most - x * asked.shift.x - z * asked.shift.z,
      })),
      loads: loads
        ? loads.map(({ force, point, moment }) => ({
            force: frame.leave(force),
            point: frame.leave(point),
            moment: frame.leave(moment),
          }))
        : null,
      binding: listRelations(
        contacts.filter((_, index) =>
          region.corners.some(
            (corner) => corner.bearers.includes(index) && touches(region, reserve.side, corner, Math.max(near, flat ? 0 : tolerance)),
          ),
        ),
      ),
    },
  };
}

/** Whether a corner lies on a side. */
function touches(
  { sides }: ILoadRegion,
  side: number,
  corner: ILevelPoint,
  near: number,
): boolean {
  const one = sides[side];
  return one !== undefined &&
    one.most - one.x * corner.x - one.z * corner.z <= near;
}

function listRelations(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
): Int32Array {
  return Int32Array.from(new Set(contacts.map(({ relation }) => relation)));
}
