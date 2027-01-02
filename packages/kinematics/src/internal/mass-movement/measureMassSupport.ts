import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { IContactWrench } from "./IContactWrench";
import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadRegion } from "./ILoadRegion";
import type { IRegionReserve } from "./IRegionReserve";
import type { ISupportQuestion } from "./ISupportQuestion";
import { isLimitedContact } from "./isLimitedContact";
import { listRayContacts } from "./listRayContacts";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureContactLoads } from "./measureContactLoads";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureMassLoads } from "./measureMassLoads";
import { measureRegionReserve } from "./measureRegionReserve";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareRoundSupport } from "./prepareRoundSupport";
import { prepareSupportFrame } from "./prepareSupportFrame";
import { readContactWrench } from "./readContactWrench";
import { refuseMass } from "./refuseMass";
import { turnSupportQuestion } from "./turnSupportQuestion";

/**
 * Compare a motion with what all its contacts together can bear, at one moment.
 *
 * The force and the moment that the motion asks for act along one line. The region of the
 * places of that line is the hull of the contacts where parallel forces decide it, and
 * else the region of static equilibrium with round friction cones. Where the size of a force
 * is limited, pyramids inside those cones stand for them. The centre keeps its reserve
 * exactly when the line does.
 *
 * @param witnesses Whether the caller needs the relations that bind at the nearest edge.
 * @param round Optional prepared reader for outlines without load witnesses.
 */
export function measureMassSupport(
  props: AutoMovieKinematicsMassSupport.IProps,
  prepareSearch?: IBoundedSupportSolver["search"],
  witnesses: boolean = true,
  round?: (question: IBearingQuestion) => ILoadRegion,
): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> {
  const solved = solve<ILoadRegion>(props, prepareSearch, witnesses, round);
  if ("success" in solved) return solved;
  const { region, asked, flat, bearers, tolerance } = solved;
  const { frame, line, question: { near } } = asked;
  const reserve: IRegionReserve = measureRegionReserve(region, line, near);
  const origin = frame.enter(asked.origin);
  const loads: ReturnType<typeof measureContactLoads> | null = props.loads && reserve.reserve >= 0
    ? measureContactLoads(asked, SERVICE, reserve.reserve, flat !== undefined)
    : null;
  if (loads && !loads.success) return loads;
  const binding = new Set<number>();
  if (witnesses) {
    const slack = Math.max(near, flat ? 0 : tolerance);
    for (const corner of region.corners)
      if (touches(region, reserve.side, corner, slack))
        for (const index of corner.bearers) binding.add(index);
  }
  return {
    success: true,
    value: {
      reserve: reserve.reserve,
      toward: frame.leave({ x: reserve.x, y: 0, z: reserve.z }),
      edges: projectEdges(region, asked, origin),
      loads: loads && loads.value,
      binding: witnesses ? listRelations(bearers.filter((_, index) => binding.has(index))) : new Int32Array(),
    },
  };
}

type Borders = Pick<ILoadRegion, "bears" | "sides">;
type Defer<Later> = (
  read: () => AutoMovieKinematicsMassSupport.ISupport["edges"],
  origin: IAutoMovieVector3,
) => Later | undefined;

export namespace measureMassSupport {
  export interface IRoundSides {
    readonly read: (question: IBearingQuestion) => Borders;
  }

  /** A pressure outline consumes only the borders, even for a line outside them. */
  export function edges<Later extends () => unknown = never>(
    props: AutoMovieKinematicsMassSupport.IProps & { readonly loads: false },
    prepareSearch?: IBoundedSupportSolver["search"],
    round?: IRoundSides,
    defer?: Defer<Later>,
  ): IAutoMovieStagingResult<Pick<AutoMovieKinematicsMassSupport.ISupport, "edges">> | Later {
    const solved: ReturnType<typeof solve<Borders, Later>> = solve<Borders, Later>(
      props, prepareSearch, false,
      round?.read ?? ((question) => prepareRoundSupport.sides(question.contacts, props.tolerance)(question)),
      defer,
    );
    if (typeof solved === "function") return solved;
    if ("success" in solved) return solved;
    const { region, asked } = solved;
    const origin = asked.frame.enter(asked.origin);
    return { success: true, value: { edges: projectEdges(region, asked, origin) } };
  }
}

function projectEdges(
  region: Borders,
  { frame, asked: { shift } }: ISupportQuestion,
  origin: IAutoMovieVector3,
): readonly AutoMovieKinematicsMassSupport.IEdge[] {
  return region.sides.map(({ x, z, most }) => ({
    normal: frame.leave({ x, y: 0, z }),
    most: most + x * (origin.x - shift.x) + z * (origin.z - shift.z),
  }));
}

interface ISolved<Region extends Borders> {
  readonly region: Region | ILoadRegion;
  readonly asked: ISupportQuestion;
  readonly flat: ILoadRegion | undefined;
  readonly bearers: IBearingQuestion["contacts"];
  readonly tolerance: number;
}

function solve<Region extends Borders, Later extends () => unknown = never>(
  props: AutoMovieKinematicsMassSupport.IProps,
  prepareSearch: IBoundedSupportSolver["search"] | undefined,
  witnesses: boolean,
  round: ((question: IBearingQuestion) => Region) | undefined,
  defer?: Defer<Later>,
): IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> | ISolved<Region> | Later {
  const { contacts, tolerance } = props;
  if (!contacts.length)
    return refuseMass(SERVICE, "missing", null, "At least one contact", "Nothing bears the bodies, so nothing can be said about a support.", "Ask about a support only while a contact bears the bodies.");
  const unknown: AutoMovieKinematicsMassSupport.IContact | undefined = contacts.find(
    ({ normal, friction }) => normal && friction === null,
  );
  if (unknown)
    return refuseMass(SERVICE, "missing", unknown.relation, "A coefficient of friction", `Relation ${unknown.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");

  const wrench: IContactWrench = readContactWrench(props);
  const length: number = AutoMovieGeometryVector3.length(wrench.force);
  if (AutoMovieGeometryMath.overflowsBinary64(length) ||
      AutoMovieGeometryMath.overflowsBinary64(wrench.twist) ||
      AutoMovieGeometryMath.overflowsBinary64(AutoMovieGeometryVector3.length(wrench.moment)) ||
      AutoMovieGeometryMath.overflowsBinary64(AutoMovieGeometryVector3.length(wrench.shift)))
    return refuseMass(SERVICE, "undecided", null, "A representable contact wrench",
      "The force, moment or line of action exceeds the numerical range.",
      "Check the mass, accelerations and external forces in their stated units.");
  const frame = prepareSupportFrame(props.gravity, wrench.force, length);
  if (length === 0) {
    // With no resultant, translating the centre leaves the moment unchanged.
    const loads = measureMassLoads(
      contacts,
      wrench,
      props.centre,
      0,
      props.loads,
      tolerance,
    );
    if (loads === "undecided")
      return refuseMass(SERVICE, "undecided", null, "Equilibrium of the contacts", "The search for reactions with zero resultant ended without an answer.", "Check the stated contact forces and the moment about the centre.");
    return {
      success: true,
      value: {
        reserve: loads ? Infinity : -Infinity,
        toward: frame.leave({ x: 1, y: 0, z: 0 }),
        edges: [],
        loads: props.loads && loads ? loads : null,
        binding: loads || !witnesses ? new Int32Array() : listRelations(contacts),
      },
    };
  }

  const asked = turnSupportQuestion(props, wrench, frame);
  const { line, question } = asked;
  if (AutoMovieGeometryMath.overflowsBinary64(line.x) ||
      AutoMovieGeometryMath.overflowsBinary64(line.y) ||
      AutoMovieGeometryMath.overflowsBinary64(line.z))
    return refuseMass(SERVICE, "undecided", null, "A representable line of action",
      "The line of action cannot be expressed relative to the support.",
      "Check the centre, contact coordinates and applied moment.");
  const { force } = question;
  const flat: ILoadRegion | undefined = measureFlatSupport(question);
  const bearers: IBearingQuestion["contacts"] = flat
    ? question.contacts
    : listRayContacts(question.contacts);
  const pressed: IBearingQuestion = { ...question, contacts: bearers };
  const limited: boolean = !flat && bearers.some(isLimitedContact);
  // Projection rereads the origin on success. Only its owner can defer that read.
  if (defer && !flat && !limited && !witnesses && round) {
    const pending: Later | undefined = defer(() => {
      const borders: Borders = round(pressed);
      return borders.bears ? projectEdges(borders, asked, frame.enter(asked.origin)) : [];
    }, asked.origin);
    if (pending) return pending;
  }
  let unresolved: string | undefined;
  const region: Region | ILoadRegion | undefined = flat ??
    (limited
      ? measureBoundedSupport(pressed, tolerance, witnesses, prepareSearch, (reason) => { unresolved = reason; })
      : !witnesses && round
        ? round(pressed)
        : measureSupportRegion(pressed, tolerance, witnesses));
  if (!region)
    return refuseMass(SERVICE, "undecided", null, "The borders of what contacts with limits can bear", unresolved ?? `The search could not certify the support of ${contacts.length} contacts under the declared limits.`, "Check the contact normals, friction and force limits at this instant.");
  if (!region.bears) {
    const level: IAutoMovieVector3 = { x: force.x, y: 0, z: force.z };
    const aside: number = AutoMovieGeometryVector3.length(level);
    return {
      success: true,
      value: {
        reserve: -Infinity,
        toward: frame.leave(
          aside > 0 ? AutoMovieGeometryVector3.scale(level, -1 / aside) : { x: 1, y: 0, z: 0 },
        ),
        edges: [],
        loads: null,
        binding: witnesses ? listRelations(contacts) : new Int32Array(),
      },
    };
  }
  return { region, asked, flat, bearers, tolerance };
}

const SERVICE: string = "AutoMovieKinematicsMassSupport.measure";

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
