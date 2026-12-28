import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { movesLink } from "../frame-owners/movesLink";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassReader } from "./IMassReader";
import { prepareMassReaders } from "./prepareMassReaders";
import { supportAnchor } from "./supportAnchor";

/** A frame at rest in its own axes. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Bound where a common mass can be by what the joints between the root and each contact can span.
 *
 * No pose brings the first joint of a chain further from the last one than the chain is long, or
 * nearer than it folds. The
 * root has the attitude, and the mass lies over it, as in the movement so far. A contact that holds
 * the attitude of its link places the last joint, and one that leaves it free only the place of
 * contact. A joint that slides moves its own centre, so there the chain begins at the root itself.
 *
 * A support that follows through its own joints contributes the reach of those joints
 * from its root. Its current tip is only one of the possible places of contact.
 *
 * Contacts that no pose serves together are told where that pose is solved.
 *
 * @param up Unit direction against the weight. A contact that is free along it bounds nothing.
 */
export function reachMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed, phases }: Pick<IMassGroup, "body" | "isLed" | "phases">,
  { bodies, contacts, interval }: IMassGroup.IPhase,
  up: IAutoMovieVector3,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IReach[]> {
  const { passes, staging } = timed;
  if (!isLed) return { success: true, value: [] };
  type Support = NonNullable<ReturnType<typeof supportAnchor>["value"]>;
  const supports: { readonly support: Support; readonly relation: number }[] = [];
  for (const { at: { relation } } of contacts) {
    const support = supportAnchor(
      timed,
      pieces,
      body,
      relation,
      phases[0]!.interval.start,
    );
    if (!support.success) return support;
    if (support.value) supports.push({ support: support.value, relation });
  }
  if (supports.length === 0) return { success: true, value: [] };
  const readBodies: IMassReader = massOf(bodies);
  const seconds: readonly number[] = secondsWithin(
    interval,
    bendsOf(
      staging,
      pieces,
      [
        ...bodies,
        ...supports.flatMap(({ support }) => bodiesOfFrame(support.anchor)),
      ],
      body,
      interval,
    ),
  );
  const reaches: AutoMovieKinematicsMassMovement.IReach[] = [];
  for (const { support, relation } of supports) {
    let open: boolean = false;
    let over: boolean = true;
    let chain: IChain = chainOf(support);
    let added: number = 0;
    let base: Support = support;
    const { anchor } = support;
    if (anchor.type === "fixed" && anchor.body >= 0) {
      const bearer = staging.bodies[anchor.body]!;
      const may = timed.reads.statements[relation]!.may.find(
        (one) => one.body === anchor.body,
      );
      if (
        may?.coordinates.some((one) => movesLink(bearer.rig, one, anchor.link))
      ) {
        // A free base gives no fixed endpoint for this chain. Nor can we
        // project an open displacement through an as yet unknown rotation.
        if ((!bearer.fixed &&
          may.root) || support.separation === null)
          continue;
        const other = reachBetween(bearer.rig, anchor, {
          link: 0,
          transform: STILL,
        });
        if (!other.success) return other;
        added = other.value.most + support.separation;
        // The attitude at the tip of a bearer that still follows is not known yet.
        chain = { ...chain, from: support.own, last: null };
        base = {
          ...support,
          frames: [{ ...anchor, link: 0, transform: STILL, site: -1 }],
          read: ([placed]) => ({
            position: placed!.at.position,
            velocity: placed!.velocity.linear,
            rotation: null,
            angular: placed!.velocity.angular,
            open: [],
            holds: () => true,
          }),
        };
      }
    }
    const reach = reachBetween(staging.bodies[body]!.rig, chain.from, chain.to);
    if (!reach.success) return reach;
    const middle: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "place",
      seconds,
      read: (second, side) =>
        readMiddle(base, chain, second, side, (isHeld, isOver) => {
          open ||= !isHeld;
          over &&= isOver;
        }),
      tolerance: staging.staging.tolerance.distance,
      name: "The place of a mass over its contact",
      tell: passes.tell,
    });
    if (!middle.success) return middle;
    if (open) continue;
    const folded: number = reach.value.least - added;
    const bars = base === support && over && support.separation !== null
      ? rigidBars(staging.bodies[body]!.rig, chain)
      : null;
    reaches.push({
      branch: chain.branch,
      middle: middle.value,
      span: reach.value.most + added,
      ...(bars ? { bars } : {}),
      ...(over && folded > 0 ? { folded } : {}),
      fixed: support.separation !== null,
    });
  }
  return { success: true, value: reaches };

  /** The joints between the root and a contact, from their last centre to their first one. */
  function chainOf({ own, turns }: Support): IChain {
    const { rig } = staging.bodies[body]!;
    const links: number[] = [];
    for (let link: number = own.link; link > 0; link = rig.links[link]!.parent)
      links.push(link);
    const centreOf = (link: number): IAutoMovieVector3 | null => {
      const { joint, first, count } = rig.links[link]!;
      const slides: boolean = count > 0 &&
        rig.coordinates.slice(first, first + count).some((
        { motion },
      ) => motion === "slide");
      return slides ? null : rig.rig.joints![joint]!.frame.position;
    };
    const first: number | undefined = links[links.length - 1];
    const hip: IAutoMovieVector3 | null = first === undefined
      ? null
      : centreOf(first);
    // With one joint both ends are its centre, and any other attitude of the root would be refused.
    const ankle: IAutoMovieVector3 | null = turns && links.length > 1
      ? centreOf(own.link)
      : null;
    return {
      branch: first ?? 0,
      to: hip
        ? { link: first!, transform: STILL }
        : { link: 0, transform: STILL },
      arm: hip ?? STILL.position,
      from: ankle
        ? {
            link: rig.links[own.link]!.parent,
            transform: { ...STILL, position: ankle },
          }
        : own,
      last: ankle
        ? AutoMovieGeometryVector3.scale(own.transform.position, -1)
        : null,
    };
  }

  function reachBetween(
    rig: IAutoMovieResolvedRig,
    from: IAutoMovieResolvedRig.IFixed,
    to: IAutoMovieResolvedRig.IFixed,
  ): IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> {
    return passes.boundReach({
      rig,
      from: { link: from.link, transform: from.transform },
      to,
      free: null,
      values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
    });
  }

  /** Where the mass is when the first joint of the chain lies at its last one. */
  function readMiddle(
    support: Support,
    { arm, last }: IChain,
    second: number,
    side: AutoMovieCompilerSide,
    note: (isHeld: boolean, isOver: boolean) => void,
  ): ReturnType<Parameters<typeof fitCurve>[0]["read"]> {
    const found: ReturnType<IMassReader> = readBodies(second, side);
    if (!found.success) return found;
    const { pose, mass } = found.value;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      support.frames,
      second,
      side,
    );
    if (!placed.success) return placed;
    const { root, velocity }: IAutoMovieResolvedPose.IBody = pose.bodies.find(
      (one) => one.body === body,
    )!;
    const { add, subtract } = AutoMovieGeometryVector3;
    const { rotateVector } = AutoMovieGeometryQuaternion;
    const anchor = support.read(placed.value);
    const begin: IAutoMovieVector3 = rotateVector(root.rotation, arm);
    const end: IAutoMovieVector3 = last && anchor.rotation
      ? rotateVector(anchor.rotation, last)
      : STILL.position;
    const at: IAutoMovieVector3 = add(
      subtract(mass.centre, add(root.position, begin)),
      add(anchor.position, end),
    );
    note(
      anchor.holds(up),
      AutoMovieGeometryVector3.dot(subtract(mass.centre, at), up) > 0,
    );
    const rate: IAutoMovieVector3 = add(
      subtract(mass.velocity, speedOfPoint(velocity!, begin)),
      speedOfPoint({ linear: anchor.velocity, angular: anchor.angular }, end),
    );
    return {
      success: true,
      value: {
        values: Float64Array.of(at.x, at.y, at.z),
        rates: Float64Array.of(rate.x, rate.y, rate.z),
      },
    };
  }
}

/** Measure the two sides of a hinge directly. A span alone need not belong to two bars. */
function rigidBars(
  rig: IAutoMovieResolvedRig,
  { from, to }: IChain,
): readonly [number, number] | null {
  const hinge = rig.links[from.link]!;
  if (to.link <= 0 || hinge.parent !== to.link || hinge.count !== 1 || rig.couplings.length)
    return null;
  const turn = rig.coordinates[hinge.first]!;
  if (turn.motion !== "turn" || turn.by || turn.least >= turn.most) return null;
  const upper = AutoMovieGeometryVector3.length(rig.rig.joints![hinge.joint]!.frame.position);
  const lower = AutoMovieGeometryVector3.length(from.transform.position);
  return upper > 0 && lower > 0 ? [upper, lower] : null;
}

/** The part of a body whose length keeps its mass near a contact. */
interface IChain {
  /** First link on this path from the root, or the root itself. */
  readonly branch: number;

  /** The centre of its last joint, or the place of contact where the attitude there is free. */
  readonly from: IAutoMovieResolvedRig.IFixed;

  /** The centre of its first joint, or the root where that joint slides. */
  readonly to: IAutoMovieResolvedRig.IFixed;

  /** From the root to that centre, metres in the axes of the root. */
  readonly arm: IAutoMovieVector3;

  /** From the place of contact to the last joint, metres in the axes of its link, or null for the place itself. */
  readonly last: IAutoMovieVector3 | null;
}
