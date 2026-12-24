import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IMovementSource } from "./IMovementSource";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { readLinkFrame } from "./readLinkFrame";
import { refuseMass } from "./refuseMass";

/**
 * Place a frame of a relation in the world at one second, with its velocity where the links
 * have one.
 *
 * A frame that stays from another moment is placed at that moment first. One on a common
 * mass reads every body that the named ones carry in the phase.
 *
 * @param place The links of a body at that second.
 */
export function placeRelationSide(
  producer: string,
  source: IMovementSource,
  frame: IAutoMovieResolvedFrame,
  place: (body: number) => IAutoMovieStagingResult<Sweep>,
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
          ? { ...swept.value, mass: findCentre(rig, swept.value.frames) }
          : swept.value
        : null,
    );
  }

  const kept: AutoMovieKinematicsFrameReading.IKept[] = [];
  for (const part of parts) {
    if (part.type !== "derived" || part.rule.type !== "held") continue;
    const second: number = schedule.seconds[part.moment]!;
    const phase: number = schedule.phases.findIndex(
      ({ interval }) => interval.start <= second && second <= interval.end,
    );
    if (phase < 0)
      return refuseMass(producer, "missing", part.moment, "The second of a moment", `A frame stays where it was at moment ${part.moment}, and that moment lies in no phase.`, "Name a moment that comes within the staging.");
    const before: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = placeRelationSide(
      producer,
      { ...source, phase },
      part.of[0]!,
      prepareBodyPlacing(producer, staging, pieces, { start: second, end: second }, second).now,
    );
    if (!before.success) return before;
    kept.push({ frame: part, at: before.value.at });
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

/** A frame with all that it is made from, but not what one that stays from another moment is. */
function listParts(
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedFrame[] {
  const held = (one: IAutoMovieResolvedFrameDerived): boolean => one.rule.type ===
    "held";
  return frame.type === "derived" && !held(frame)
    ? [frame, ...frame.of.flatMap(listParts)]
    : [frame];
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

/** The mass of all links with its centre. Links that weigh nothing together count alike. */
function findCentre(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
): AutoMovieKinematicsTreeSweep.IMass {
  const { masses } = weighLinks(rig);
  const mass: number = masses.reduce((sum, one) => sum + one.mass, 0);
  const shares: readonly number[] = masses.map((one) => (mass > 0
    ? one.mass / mass
    : 1 / masses.length));
  const centre: Vector = masses.reduce(
    (sum, one, link) => {
      const { position }: ReturnType<typeof readLinkFrame> = readLinkFrame(
        frames,
        link,
      );
      return V.addScaled(
        sum,
        mass > 0
          ? Rigid.preparePoint(readLinkFrame(frames, link))(one.centre)
          : position,
        shares[link]!,
      );
    },
    { x: 0, y: 0, z: 0 },
  );
  return {
    mass,
    centre,
    derivative: new Float64Array(),
    turning: new Float64Array(),
  };
}
