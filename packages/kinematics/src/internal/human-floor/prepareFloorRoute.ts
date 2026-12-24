import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorRest } from "./IFloorRest";
import type { IFloorSegment } from "./IFloorSegment";
import type { IFloorStage } from "./IFloorStage";
import type { IFloorState } from "./IFloorState";
import { levelAttitude } from "./levelAttitude";
import { prepareFloorFold } from "./prepareFloorFold";
import { prepareFloorRests } from "./prepareFloorRests";
import { prepareFloorStance } from "./prepareFloorStance";

type Result = IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Regions of a sitting body that the bearing of its seat covers. */
const SEATED: ReadonlySet<string> = new Set(["seat", "hipLeft", "hipRight"]);

/**
 * Lead a body down to the floor through declared rests.
 *
 * Each stage states a rest, the regions that touch on the way and whether the body may
 * fall into it. A stage on the knees or hands is solved over the bearings that stay,
 * and every other stage folds the body over them. The rests come from the figure's own
 * lengths, solids and joint ranges, so any order plays that these allow.
 *
 * @param history Contacts of the performer before this action. They tell what bears at the entry.
 */
export function prepareFloorRoute(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "lieDown" }>,
  rig: IRig, placement: Frame, entered: readonly Joint[], history: readonly Reader.IContact[],
): Result {
  const { row } = action;
  const { performer, interval } = row;
  function fail(reason: string, index?: number): Result {
    return motionFailure(
      "motion.lieDown",
      "parameter",
      row.action,
      "an ordered route of rests on the floor",
      reason,
      index === undefined ? ["props", "route"] : ["props", "route", index],
    );
  }
  if (!rig.skeleton || !rig.resolve)
    return fail("The route requires an articulated rig.");
  if (part.props.on)
    return fail("A descent onto a named surface has no law yet.");
  const times: ReadonlyMap<string, number> = new Map(
    row.instants.map(({ name, filmSecond }): [string, number] => [
      name,
      filmSecond,
    ]),
  );
  const start: number | undefined = times.get(part.props.start);
  if (start === undefined) return fail("The route has no start.");
  const rests = prepareFloorRests(rig);
  const touching: readonly Reader.IContact[] = history.filter((
    contact,
  ): boolean => contact.performer === performer &&
    contact.action !== row.action && contact.start <= interval.start && contact.end >= interval.start &&
    contact.kind !== "grip" && contact.kind !== "strike");
  if (touching.some(({ support }): boolean => support.kind !== "ground"))
    return fail("The body does not start on the floor.");
  const ground = touching.find(
    ({ support }): boolean => support.kind === "ground",
  )?.support;
  const floor: number = (ground?.kind === "ground" ? (ground.frame?.position.y ?? ground.height) : undefined) ??
    (action.standingEntry ?? placement).position.y;
  const heading: number = levelAttitude(placement.rotation).heading;
  const bearings: readonly IFloorBearing[] | string = enter();
  if (typeof bearings === "string") return fail(bearings);
  // An arm that bore at the entry hangs once it is free.
  const base: readonly Joint[] = entered.map((joint): Joint => {
    const side: AutoMovieHumanSide | undefined = SIDES.find((item): boolean =>
      bearings.some((bearing): boolean => bearing.part === `${item}Hand`),
    );
    return side && [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`].includes(joint.bone)
      ? { ...joint, flexion: 0 }
      : joint;
  });

  const segments: IFloorSegment[] = [];
  let state: IFloorState = {
    second: start,
    root: placement,
    joints: entered,
    bearings,
  };
  for (const [index, item] of part.props.route.entries()) {
    const second: number | undefined = times.get(item.time);
    if (second === undefined || !(second >
      state.second))
      return fail("The floor stages must be strictly ordered.", index);
    const rest: IFloorRest | string = rests(
      item.posture,
      item.posture === "sitSide" ? item.legs : undefined,
    );
    if (typeof rest === "string") return fail(rest, index);
    const palms: AutoMovieHumanSide[] = [];
    for (const region of item.touches ?? []) {
      if (
        rest.bearings.some((bearing): boolean => bearing.region === region || (bearing.part === "seat" && SEATED.has(region)))
      )
        continue;
      if (region !== "palmLeft" && region !== "palmRight")
        return fail("Nothing in the rest bears on the region " + region + ".", index);
      palms.push(region === "palmLeft" ? "left" : "right");
    }
    const stage: IFloorStage = {
      second,
      rest,
      palms,
      free: item.balance === "free",
      lead: item.posture === "kneel" ? item.lead : undefined,
    };
    const segment: IFloorSegment | Result = go(state, stage);
    if ("success" in segment) return segment;
    segments.push(segment);
    state = segment.state;

    /** One stage, with the finding of its own place on the route. */
    function go(from: IFloorState, to: IFloorStage): IFloorSegment | Result {
      const limbs: boolean = to.rest.bearings.every(({ part: name }): boolean =>
        /LowerLeg|Foot|Hand/.test(name),
      );
      const kneeling: boolean = from.bearings.some(({ part: name }): boolean =>
        name.endsWith("LowerLeg"),
      );
      if (
        limbs &&
        from.bearings.some(({ part: name }): boolean => !/LowerLeg|Foot|Hand/.test(name))
      )
        return fail("A body that sits or lies rises onto its knees or hands by a rise.", index);
      // The step that a leading knee needs is measured from an upright stance.
      if (
        limbs &&
        !kneeling &&
        to.lead &&
        Math.abs(from.root.position.y - floor) > FOOT_BEARING
      )
        return fail("A knee leads from an upright stance only.", index);
      if (limbs && (kneeling || to.lead)) return stand(from, to);
      let arrival: IFloorState | undefined;
      if (
        to.rest.bearings.some(({ part: name }): boolean =>
          name.endsWith("Hand"),
        )
      ) {
        // From the feet the knees and hands land together. The hands reach the floor from the knees.
        const knees: IFloorRest | string = rests("kneel");
        if (typeof knees === "string") return fail(knees, index);
        const kneel: IFloorSegment | Result = fold(from, {
          ...to,
          rest: knees,
          palms: [],
        });
        if ("success" in kneel) return kneel;
        const solved: IFloorSegment | Result = stand(
          { ...kneel.state, second: from.second },
          to,
        );
        if ("success" in solved) return solved;
        arrival = solved.state;
      }
      return fold(from, to, arrival);
    }
    function fold(
      from: IFloorState,
      to: IFloorStage,
      arrival?: IFloorState,
    ): IFloorSegment | Result {
      const way: IFloorSegment | string = prepareFloorFold({
        performer,
        action: row.action,
        rig,
        floor,
        heading,
        from,
        stage: to,
        base,
        arrival,
      });
      return typeof way === "string" ? fail(way, index) : way;
    }
  }

  function stand(from: IFloorState, to: IFloorStage): IFloorSegment | Result {
    const track: Result = prepareFloorStance({
      action,
      rig,
      floor,
      from,
      stage: to,
    });
    if (!track.success) return track;
    const value: ISupportTrack = track.value;
    function at(instant: number, left: boolean): ITravelPose {
      const pose: ITravelPose = value.at(instant, left);
      const moved: ReadonlySet<string> = new Set(
        pose.joints.map(({ bone }): string => bone),
      );
      return {
        ...pose,
        joints: [
          ...from.joints.filter(({ bone }): boolean => !moved.has(bone)),
          ...pose.joints,
        ],
      };
    }
    const end: ITravelPose = at(to.second, true);
    return {
      start: from.second,
      at,
      contacts: value.contacts,
      footfalls: value.footfalls,
      knots: value.knots,
      state: {
        second: to.second,
        root: end.root,
        joints: end.joints,
        bearings: to.rest.bearings,
      },
    };
  }

  const last: IFloorSegment | undefined = segments.at(-1);
  if (!last) return fail("The route names no rest.");
  const final: ITravelPose = last.at(state.second, true);
  const contacts: Reader.IContact[] = [];
  for (
    const contact of
    segments.flatMap((segment): readonly Reader.IContact[] => segment.contacts)
  ) {
    // What bears through two stages is one contact.
    const before: number = contacts.findIndex((item): boolean => item.part === contact.part && item.kind === contact.kind &&
      item.region === contact.region && item.socket === contact.socket && item.end === contact.start);
    if (before < 0) contacts.push(contact);
    else contacts[before] = { ...contacts[before]!, end: contact.end };
  }
  const held: Set<Reader.IContact["part"]> = new Set();
  for (const [i, contact] of contacts.entries()) {
    // What bears at the last rest bears to the end of the action.
    if (contact.end !== state.second) continue;
    const palm: boolean = contact.part.endsWith("Hand");
    if (
      !palm &&
      !(state.bearings.some((bearing): boolean => bearing.part === contact.part) &&
      contact.kind !== "pivot")
    )
      continue;
    contacts[i] = { ...contact, end: Math.max(state.second, interval.end) };
    held.add(contact.part);
  }
  for (const { part: name, kind, region } of state.bearings) if (
    !held.has(name)
  ) contacts.push({
    performer, action: row.action, part: name, kind, region, counterpart: null, support: { kind: "ground", height: floor },
    start: state.second, end: Math.max(state.second, interval.end) });
  function at(second: number, left: boolean): ITravelPose {
    if (second >= state.second)
      return { ...final, velocity: null, angularVelocity: { x: 0, y: 0, z: 0 } };
    let segment: IFloorSegment = segments[0]!;
    for (const item of segments)
      if (
      item.start < second ||
      (item.start === second &&
      !left)
    )
      segment = item;
    return segment.at(Math.max(second, segment.start), left);
  }
  const knots: readonly number[] = [
    interval.start,
    ...segments.flatMap((segment): readonly number[] => segment.knots),
  ];
  return { success: true, value: {
    at,
    contacts: contacts.filter((contact): boolean => contact.start <= interval.end)
      .map((contact): Reader.IContact => contact.end > interval.end ? { ...contact, end: interval.end } : contact),
    footfalls: segments.flatMap((segment): readonly Reader.IFootfall[] => segment.footfalls)
      .filter(({ filmSecond }): boolean => filmSecond <= interval.end),
    knots: [...new Set(knots.filter((knot): boolean => knot <= interval.end))].sort((
      a,
      b,
    ): number => a - b),
  } };

  /** What bears as the body starts, from the contacts that it brings. */
  function enter(): readonly IFloorBearing[] | string {
    const bones: IAutoMovieResolvedBones = rig.resolve!({
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [...entered],
    });
    const world = Rigid.preparePoint(placement);
    function reaches(name: string): boolean {
      const site: Frame | undefined = rigSite(rig, bones, name);
      return !!site && Math.abs(world(site.position).y - floor) <= FOOT_BEARING;
    }
    if (
      touching.some(
      ({ part: name }): boolean => name === "seat" || name === "back" || name === "chest",
    )
    ) {
      if (row.entryBase !== "seated")
        return "A body that lies turns over by a roll.";
      return [{ part: "seat", kind: "seat" }];
    }
    if (row.entryBase !== "kneeling") {
      if (row.entryBase !== "standing" && row.entryBase !== "crouched")
        return "The route starts on the feet, the knees or the seat.";
      return SIDES.map(
        (side): IFloorBearing => ({
          part: `${side}Foot`,
          kind: "plant",
          site: side === "left" ? "soleLeft" : "soleRight",
        }),
      );
    }
    const rest: IFloorRest | string = rests("quadruped");
    if (typeof rest === "string") return rest;
    // A toe that is tucked under the shank bears with it, stated or not.
    return rest.bearings.filter(({ part: name, site }): boolean => name.endsWith("LowerLeg") ||
      touching.some((contact): boolean => contact.part === name) || (name.endsWith("Foot") && !!site && reaches(site)));
  }
}
