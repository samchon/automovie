import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { piecesFromStart } from "../frame-moving/piecesFromStart";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstLaid } from "../least-work/firstLaid";
import { weighFilled } from "../tree-sweep/weighFilled";
import type { IMovementSource } from "./IMovementSource";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { readBodyValues } from "./readBodyValues";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";

/**
 * Place a frame of a relation in the world at one second, with its velocity where the links
 * have one.
 *
 * A frame that stays from another moment is placed at that moment first, and one with a delay
 * that long before. One on a common mass reads every body that the named ones carry in the phase.
 *
 * @param place The links of a body at that second.
 * @param second That second.
 */
export function placeRelationSide(
  producer: string,
  source: IMovementSource,
  frame: IAutoMovieResolvedFrame,
  place: (body: number) => IAutoMovieStagingResult<Sweep>,
  second: number,
): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> {
  const { staging, schedule, pieces } = source;
  const parts: readonly IAutoMovieResolvedFrame[] = listParts(frame);
  const weighs: boolean = parts.some(
    (part) => part.type === "derived" && part.rule.type === "mass",
  );
  const read: ReadonlySet<number> = new Set(
    parts.flatMap((part) => (part.type === "fixed" && part.body >= 0
      ? [part.body]
      : [])),
  );

  const links: (Sweep | null)[] = [];
  for (const [body, { rig }] of staging.bodies.entries()) {
    const swept: IAutoMovieStagingResult<Sweep> | null = weighs || read.has(body)
      ? place(body)
      : null;
    if (swept && !swept.success && read.has(body)) return swept;
    links.push(
      swept?.success
        ? weighs
          ? { ...swept.value, mass: findCentre(swept.value, weighFilled(rig, readBodyValues(staging, pieces, body, { start: second, end: second }, second))) }
          : swept.value
        : null,
    );
  }

  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  for (const part of parts) {
    if (part.type !== "derived" || !isElsewhere(part)) continue;
    const held: boolean = part.rule.type === "held";
    const then = held
      ? { second: schedule.seconds[part.moment]!, stands: true }
      : delayedSecond(part, second, "right", -Infinity, firstLaid(pieces));
    const phase: number = schedule.phases.findIndex(
      ({ interval }) => interval.start <= then.second && then.second <= interval.end,
    );
    if (held && phase < 0)
      return refuseMass(producer, "missing", part.moment, "The second of a moment", `A frame stays where it was at moment ${part.moment}, and that moment lies in no phase.`, "Name a moment that comes within the staging.");
    const from = held
      ? piecesFromStart(staging, schedule.seconds, pieces, then.second)
      : { success: true as const, value: pieces };
    if (!from.success) return from;
    const before: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = placeRelationSide(
      producer,
      { ...source, pieces: from.value, phase: Math.max(0, phase) },
      part.of[0]!,
      prepareBodyPlacing(producer, staging, from.value, { start: then.second, end: then.second }, then.second, !then.stands).now,
      then.second,
    );
    if (!before.success) return before;
    const { at, velocity } = before.value;
    kept.push({
      frame: part,
      at,
      ...(then.stands || velocity === null ? {} : { velocity }),
    });
  }

  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = AutoMovieKinematicsFrameReading.place(
    {
      bodies: staging.bodies,
      relations: weighs ? listCarriers(source) : [],
      loose: [],
      frames: [frame],
      links,
      bases: null,
      kept,
      tolerance: staging.staging.tolerance.distance,
    },
  );
  return placed.success ? { success: true, value: placed.value[0]! } : placed;
}

type Sweep = AutoMovieKinematicsTreeSweep.ISweep;

/** A frame with all that it is made from, but not what one that is read at another second is. */
function listParts(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrame[] {
  return frame.type === "derived" && !isElsewhere(frame)
    ? [frame, ...frame.of.flatMap(listParts)]
    : [frame];
}

/** Whether a frame is where another one was at another second. */
function isElsewhere({ rule }: IAutoMovieResolvedFrameDerived): boolean {
  return rule.type === "held" || rule.type === "delayed";
}

/** The relations of a phase that carry a body, each with the side that gives the place. */
function listCarriers(
  { staging, schedule, phase }: IMovementSource,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) return [];
  const here: readonly AutoMovieKinematicsHolderReading.IHeld[] = held.value.filter(
    (one) => one.phase === phase,
  );
  const names = (frame: IAutoMovieResolvedFrame, body: number): boolean =>
    (frame.type === "derived"
      ? frame.of.some((one) => names(one, body)) || frame.bodies.includes(body)
      : frame.body === body);
  return Array.from(schedule.phases[phase]!.relations).flatMap((relation) => {
    const [a, b] = staging.statements[relation]!.frames;
    const [givesB, givesA]: readonly boolean[] = [b!, a!].map((frame) =>
      here.some(
        ({ body, relations }) => relations.includes(relation) && names(frame, body),
      ),
    );
    return givesA || givesB
      ? [{ a: a!, b: b!, lead: givesA && givesB ? 0.5 : givesB ? 1 : 0 }]
      : [];
  });
}

/** The mass of all links with its centre and its velocity. Links that weigh nothing together count alike. */
function findCentre(
  { frames, velocities }: Sweep,
  masses: readonly IAutoMovieRigMass[],
): AutoMovieKinematicsTreeSweep.IMass {
  const mass: number = masses.reduce((sum, one) => sum + one.mass, 0);
  const shares: readonly number[] = masses.map((one) => (mass > 0
    ? one.mass / mass
    : 1 / masses.length));
  const mean = (of: (link: number) => Vector): Vector => shares.reduce(
    (sum, share, link) => V.addScaled(sum, of(link), share),
    { x: 0, y: 0, z: 0 },
  );
  const at = (link: number): Vector => mass > 0
    ? Rigid.preparePoint(readLinkFrame(frames, link))(masses[link]!.centre)
    : readLinkFrame(frames, link).position;
  return {
    mass,
    centre: mean(at),
    velocity: velocities && mean((link) => {
      const [x, y, z, a, b, c] = velocities.subarray(6 * link, 6 * link + 6);
      const arm: Vector = V.subtract(at(link), readLinkFrame(frames, link).position);
      return V.addScaled({ x: x!, y: y!, z: z! }, V.cross({ x: a!, y: b!, z: c! }, arm), Math.PI / 180);
    }),
    derivative: new Float64Array(),
    turning: new Float64Array(),
  };
}
