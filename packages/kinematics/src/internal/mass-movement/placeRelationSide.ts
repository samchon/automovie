import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { piecesFromStart } from "../frame-moving/piecesFromStart";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { massGroup } from "../frame-reading/massGroup";
import { firstLaid } from "../least-work/firstLaid";
import { nearestCut } from "../phase-cut/nearestCut";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { addWarnings } from "../staged-answers/addWarnings";
import { holdsAt } from "../staged-motion/holdsAt";
import { weighFilled } from "../tree-sweep/weighFilled";
import type { IMovementSource } from "./IMovementSource";
import { listCarriers } from "./listCarriers";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { preparePhasePlacing } from "./preparePhasePlacing";
import { readBodyValues } from "./readBodyValues";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";

/**
 * Place a frame of a relation in the world at one second, with its velocity where the links
 * have one.
 *
 * A frame that stays from another moment is placed at that moment first, and one with a delay
 * that long before. One on a common mass reads the named bodies and all that they carry in the phase, and no other.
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
  side: AutoMovieCompilerSide = "right",
): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> {
  const { staging, schedule, pieces } = source;
  const links: (Sweep | null)[] = [];
  const warnings: StagedFinding[] = [];
  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  // Every sample of a fixed contact needs at most one sweep. No carrier
  // group, delayed dependency or ordering of several bodies is involved.
  if (frame.type === "fixed") {
    if (frame.body >= 0) {
      const swept = place(frame.body);
      if (!swept.success) return swept;
      if (swept.warnings) warnings.push(...swept.warnings);
      links[frame.body] = swept.value;
    }
    return finish([]);
  }
  const parts: readonly IAutoMovieResolvedFrame[] = listParts(frame);
  const groups: readonly Int32Array[] = parts.flatMap(
    (part) => (part.type === "derived" && part.rule.type === "mass"
      ? [part.bodies]
      : []),
  );
  const relations: readonly AutoMovieKinematicsFrameReading.IRelation[] = groups.length > 0
    ? (source.carriers?.() ?? source.carriersAt?.(source.phase) ?? listCarriers(source))
    : [];
  const weighed: ReadonlySet<number> = new Set(
    groups.flatMap((bodies) => massGroup(relations, bodies)),
  );
  const read: ReadonlySet<number> = new Set(
    parts.flatMap((part) => (part.type === "fixed" && part.body >= 0
      ? [part.body]
      : [])),
  );

  // FrameReading indexes links by body. Visit just those indices, in
  // staging order so two failed dependencies keep their precedence.
  const needed = weighed.size ? new Set([...read, ...weighed]) : read;
  const ordered = needed.size > 1 ? [...needed].sort((a, b) => a - b) : needed;
  for (const body of ordered) {
    const swept: IAutoMovieStagingResult<Sweep> = place(body);
    if (!swept.success && read.has(body))
      return addWarnings<AutoMovieKinematicsFrameReading.IPlaced>(swept, [{ warnings }]);
    if (swept.warnings) warnings.push(...swept.warnings);
    links[body] = swept.success
        ? weighed.has(body)
          ? {
              ...swept.value,
              mass: findCentre(
                swept.value,
                weighFilled(
                  staging.bodies[body]!.rig,
                  readBodyValues(
                    staging,
                    pieces,
                    body,
                    { start: second, end: second },
                    second,
                    side,
                    source.lookup?.(),
                  ),
                  source.weigh?.(staging.bodies[body]!.rig).masses,
                ),
              ),
            }
          : swept.value
        : null;
  }

  for (const part of parts) {
    if (part.type !== "derived" || !isElsewhere(part)) continue;
    const held: boolean = part.rule.type === "held";
    const then = held
      ? { second: heldAt(part.moment), stands: true, side: "left" as const }
      : delayedSecond(part, second, side, -Infinity, source.firstOf ?? firstLaid(pieces));
    let before: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced>;
    const distTol: number = source.tolerance?.distance ?? staging.staging.tolerance.distance;
    const cachedHeld: IMovementSource.IHeld | undefined = held
      ? getHeldCache(source.heldFrames, part, staging, schedule, then.second, distTol, producer)
      : undefined;
    if (cachedHeld !== undefined) {
      if (cachedHeld.warnings.length > 0) warnings.push(...cachedHeld.warnings);
      before = cachedHeld.result;
    } else {
      const phase: number = schedule.phases.findIndex(
        ({ interval }) => held
          ? interval.start <= then.second && then.second <= interval.end
          : holdsAt(interval, then.second, then.side),
      );
      // A contact preview may supply a subset of the phases. Only a mass
      // frame needs the phase's carriers. A held link uses its original pose.
      const inStage = schedule.seconds[0]! <= then.second && then.second <= schedule.seconds[1]!;
      if (held && phase < 0 && (!inStage || listParts(part.of[0]!).some(
        (one) => one.type === "derived" && one.rule.type === "mass",
      )))
        return refuseMass(producer, "missing", part.moment, "The second of a moment", `A frame stays where it was at moment ${part.moment} (${then.second} s), outside the phases of the staging from ${schedule.seconds[0]} to ${schedule.seconds[1]} s.`, "Name a moment that comes within the staging.");
      const from = held
        ? piecesFromStart(staging, schedule.seconds, pieces, then.second)
        : { success: true as const, value: pieces };
      if (!from.success) return addWarnings<AutoMovieKinematicsFrameReading.IPlaced>(from, [{ warnings }]);
      const heldWarnings: StagedFinding[] = [];
      if (held && "warnings" in from && from.warnings) {
        heldWarnings.push(...from.warnings);
        warnings.push(...from.warnings);
      }
      const instant = { start: then.second, end: then.second };
      const placing = held
        ? prepareBodyPlacing(producer, staging, from.value, instant, then.second)
        : (source.placingAt ?? preparePhasePlacing(producer, staging, pieces, false))(
            instant, then.second, !then.stands, then.side,
          );
      before = placeRelationSide(
        producer,
        {
          staging, schedule, pieces: from.value, phase: Math.max(0, phase),
          ...(source.tolerance && { tolerance: source.tolerance }),
          ...(source.weigh && { weigh: source.weigh }),
          ...(source.carriersAt && { carriersAt: source.carriersAt }),
          ...(!held && source.placingAt && { placingAt: source.placingAt }),
          ...(!held && source.firstOf && { firstOf: source.firstOf }),
          ...(!held && source.lookup && { lookup: source.lookup }),
          ...(!held && source.heldFrames && { heldFrames: source.heldFrames }),
        },
        part.of[0]!,
        placing.now,
        then.second,
        then.side,
      );
      if (held && before.success) {
        source.heldFrames?.set(part, {
          staging,
          schedule,
          second: then.second,
          tolerance: distTol,
          producer,
          warnings: heldWarnings,
          result: before,
        });
      }
    }
    if (!before.success) return addWarnings<AutoMovieKinematicsFrameReading.IPlaced>(before, [{ warnings }]);
    if (before.warnings) warnings.push(...before.warnings);
    const { at, velocity } = before.value;
    kept.push({
      frame: part,
      at,
      ...(then.stands || velocity === null ? {} : { velocity }),
    });
  }

  return finish(relations);

  function finish(
    relations: readonly AutoMovieKinematicsFrameReading.IRelation[],
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> {
    const placed = AutoMovieKinematicsFrameReading.place({
      bodies: staging.bodies,
      relations,
      loose: [],
      frames: [frame],
      links,
      bases: null,
      kept,
      tolerance: source.tolerance?.distance ?? staging.staging.tolerance.distance,
    });
    const result: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> =
      placed.success ? { ...placed, value: placed.value[0]! } : placed;
    return warnings.length ? addWarnings(result, [{ warnings }]) : result;
  }

  // groupMoments admits instants just outside the staging at the nearest
  // endpoint. The held pose and its phase must use that same instant.
  function heldAt(moment: number): number {
    const at = schedule.seconds[moment]!;
    const start = schedule.seconds[0]!;
    const end = schedule.seconds[1]!;
    const near = nearestCut(staging.staging.tolerance.time);
    if (at < start && start - at < near) return start;
    if (at > end && at - end < near) return end;
    return at;
  }
}

type Sweep = AutoMovieKinematicsTreeSweep.ISweep;

function getHeldCache(
  held: IMovementSource["heldFrames"],
  part: IAutoMovieResolvedFrameDerived,
  staging: IMovementSource["staging"],
  schedule: IMovementSource["schedule"],
  second: number,
  tolerance: number,
  producer: string,
): IMovementSource.IHeld | undefined {
  const entry = held?.get(part);
  if (
    entry !== undefined &&
    entry.staging === staging &&
    entry.schedule === schedule &&
    Object.is(entry.second, second) &&
    Object.is(entry.tolerance, tolerance) &&
    entry.producer === producer
  )
    return entry;
  return undefined;
}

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

/** The mass of all links with its centre and its velocity. Links that weigh nothing together count alike. */
function findCentre(
  { frames, velocities }: Sweep,
  masses: readonly IAutoMovieRigMass[],
): AutoMovieKinematicsTreeSweep.IMass {
  const mass: number = masses.reduce((sum, one) => sum + one.mass, 0);
  let centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let velocity: IAutoMovieVector3 | null = velocities ? { x: 0, y: 0, z: 0 } : null;
  for (let link = 0; link < masses.length; ++link) {
    const one = masses[link]!;
    const share = mass > 0 ? one.mass / mass : 1 / masses.length;
    const frame = readLinkFrame(frames, link);
    const point = mass > 0
      ? AutoMovieGeometryRigidTransform.preparePoint(frame)(one.centre)
      : frame.position;
    centre = AutoMovieGeometryVector3.addScaled(centre, point, share);
    if (velocities && velocity) {
      const at = 6 * link;
      const arm = AutoMovieGeometryVector3.subtract(point, frame.position);
      const speed = AutoMovieGeometryVector3.addScaled(
        { x: velocities[at]!, y: velocities[at + 1]!, z: velocities[at + 2]! },
        AutoMovieGeometryVector3.cross(
          { x: velocities[at + 3]!, y: velocities[at + 4]!, z: velocities[at + 5]! },
          arm,
        ),
        Math.PI / 180,
      );
      velocity = AutoMovieGeometryVector3.addScaled(velocity, speed, share);
    }
  }
  return {
    mass,
    centre,
    velocity,
    derivative: new Float64Array(),
    turning: new Float64Array(),
  };
}
