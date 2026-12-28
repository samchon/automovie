import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartBlocked,
  IAutoMoviePartClearance,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartUndecided,
  IAutoMovieResult,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsLinkTravel } from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { finding } from "../../diagnostics/finding";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
import { provePairs } from "./provePairs";
import { tellOpenings } from "./tellOpenings";

/**
 * Prove how near bodies of a finished motion come to an opening.
 *
 * The solids of the bodies are met with the body that stands for the opening, as the same motion
 * moves it, and with everything that rests there. Nothing is solved: the places and the bounds of
 * the movement follow from its curves. The proof goes from cut to cut, where a rate jumps or a body
 * changes its holder, and reads the end of the time as the limit from before it.
 */
export function measurePartClearance(
  motion: IAutoMovieStagedMotion,
  openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings,
  bodyIndexById?: ReadonlyMap<string, number>,
): IAutoMoviePartPlay["clearance"] {
  const numbers: ReadonlyMap<string, number> =
    bodyIndexById ?? new Map(motion.bodies.map(({ id }, i) => [id, i]));
  let prepareSolids: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections> | undefined;
  let prepareProof: ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare> | undefined;
  return (input) =>
    measure(
      motion,
      openings,
      numbers,
      () => (prepareSolids ??= AutoMoviePhysicsClearancePreparing.prepareSelections()),
      () => (prepareProof ??= AutoMoviePhysicsClearanceProof.prepare()),
      input,
    );
}

/** Motion bounds and witnesses belong to one question. Solids stay with the playback. */
function measure(
  motion: IAutoMovieStagedMotion,
  openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings,
  numbers: ReadonlyMap<string, number>,
  getPrepareSolids: () => ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections>,
  getPrepareProof: () => ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare>,
  input: IAutoMoviePartPlay.IClearanceInput,
): IAutoMovieResult<
  IAutoMoviePartClearance,
  IAutoMovieError,
  IAutoMoviePartUndecided | null
> {
  const { path, bodies, from, to, gap } = input;
  const opening: IPlayedOpening | undefined = openings.get(JSON.stringify(path));
  const refused: readonly IAutoMovieError[] = admit();
  if (opening === undefined || refused.length > 0)
    return { success: false, value: null, errors: refused };
  const prepareSolids = getPrepareSolids();
  const prepareProof = getPrepareProof();

  const { body: door, rests } = opening;
  const travelers: readonly number[] = bodies.map((id) => numbers.get(id)!);
  const asked: readonly number[] = [
    ...travelers,
    ...(door === null ? [] : [numbers.get(door)!]),
  ];
  const errors: IAutoMovieError[] = [];
  let least: number = Infinity;
  let blocked: Omit<IAutoMoviePartBlocked, "interval" | "shape"> | undefined;
  let open: Pick<IAutoMoviePartUndecided, "bracket" | "reason"> | undefined;
  for (const held of parts(from, to, holdings())) {
    const whole = travel(held);
    if (whole === null) return { success: false, value: null, errors };
    const steady = parts(held.start, held.end, whole.jumps);
    for (const interval of steady) {
      const movement = steady.length === 1 ? whole : travel(interval);
      if (movement === null || !prove(movement, interval))
        return { success: false, value: null, errors };
    }
  }
  const basis = { interval: [from, to], shape: "proxy" } as const;
  if (blocked !== undefined)
    return { success: true, value: { ...blocked, ...basis } };
  if (open === undefined)
    return {
      success: true,
      value: { type: "clear", minimumLowerBound: least, ...basis },
    };
  const { bracket, reason } = open;
  return {
    success: false,
    value: { type: "undecided", bracket, reason, ...basis },
    errors: [
      ...errors,
      finding(
        "unsupported",
        [],
        [],
        [...bracket],
        `Proof that the bodies keep ${gap} m`,
        `Between ${bracket[0]} and ${bracket[1]} s the distance is not decided: ${REASONS[reason]}`,
        "Ask for a shorter time or another gap, or give the bodies solids that can be measured.",
      ),
    ],
  };

  function admit(): readonly IAutoMovieError[] {
    const told: IAutoMovieError[] = [];
    if (opening === undefined)
      told.push(
        tellOpenings(
          path,
          "paths" in openings ? openings.paths : [...openings.values()].map((one) => one.path),
        ),
      );
    else if (opening.rests.length === 0 && (opening.body === null || isBare(opening.body)))
      told.push(
        finding("missing", ["path"], [], path.join("/"), "An opening with solids", `Neither the wall nor the model of "${path.join("/")}" has a solid that could touch anything.`, "Give the wall a thickness or the model a solid shape."),
      );
    if (bodies.length === 0)
      told.push(
        finding("missing", ["bodies"], [], null, "At least one body", "No body is asked about.", "Name the traveler and what it carries."),
      );
    for (const [i, id] of bodies.entries()) {
      const number: number | undefined = numbers.get(id);
      if (number === undefined)
        told.push(
          finding("reference", ["bodies", i], [], id, "A body of this playback", `The playback has no body "${id}".`, "Name a body of the scene."),
        );
      else if (id === opening?.body)
        told.push(
          finding("conflict", ["bodies", i], [], id, "A body beside the opening", `The body "${id}" is the opening itself.`, "Name only what goes through it."),
        );
      else if (isBare(id))
        told.push(
          finding("missing", ["bodies", i], [], id, "A body with solids", `The body "${id}" has no solid that could touch anything.`, "Give its part model a solid shape."),
        );
    }
    if (from < 0 || from >= motion.interval.end)
      told.push(
        finding("range", ["from"], [], from, `A second from 0 to before ${motion.interval.end}`, `The playback has no second ${from}.`, "Begin within the playback."),
      );
    if (to <= from || to > motion.interval.end)
      told.push(
        finding("range", ["to"], [], to, `A second after ${from} and at most ${motion.interval.end}`, `The time ends at ${to} s.`, "End after the begin and within the playback."),
      );
    if (gap < 0)
      told.push(
        finding("range", ["gap"], [], gap, "A distance of at least 0 m", `The gap is ${gap} m.`, "State the distance that has to stay free."),
      );
    return told;
  }

  function isBare(id: string): boolean {
    return motion.bodies[numbers.get(id)!]!.rig.rig.links.every(
      (link) => link.solids.length === 0,
    );
  }

  /** Seconds at which something else begins to hold one of the bodies or what holds it. */
  function holdings(): Float64Array {
    const seconds: number[] = [];
    const chain: Set<number> = new Set(asked);
    for (const number of chain)
      for (const placement of motion.bodies[number]!.placements) {
        seconds.push(placement.interval.start);
        if (placement.type === "held") chain.add(placement.body);
      }
    return Float64Array.from(seconds).sort();
  }

  function travel(
    interval: IAutoMovieMotionInterval,
  ): AutoMovieKinematicsLinkTravel.ITravel | null {
    const made = AutoMovieKinematicsLinkTravel.prepare({
      movement: { type: "motion", motion },
      bodies: Int32Array.from(asked),
      interval,
    });
    if (made.success) return made.value;
    tell(made.errors);
    return null;
  }

  function tell(
    found: readonly Pick<IAutoMovieError, "kind" | "value" | "expected" | "reason" | "fix">[],
  ): void {
    for (const { kind, value, expected, reason, fix } of found)
      errors.push(finding(kind, ["bodies"], [], value, expected, reason, fix));
  }

  /** Prove every pair over an interval. Returns whether the solids could be read. */
  function prove(
    { links, first, place, vary, bend, shapes }: AutoMovieKinematicsLinkTravel.ITravel,
    interval: IAutoMovieMotionInterval,
  ): boolean {
    // Each thing that rests is one more link, which never moves.
    const still: number = links.length;
    const prepared = prepareSolids({
      links: [
        ...links,
        ...rests.map(({ solids }) => ({ parent: -1, line: null, solids })),
      ],
    });
    if (!prepared.success) {
      tell(prepared.errors);
      return false;
    }
    const ask = prepareProof(prepared.value);
    const own = (number: number): readonly number[] =>
      motion.bodies[number]!.rig.links.flatMap((_, i) =>
        links[first[number]! + i]!.solids.length > 0 ? [first[number]! + i] : [],
      );
    const blockers: readonly Pick<IPair, "b" | "other">[] = [
      ...(door === null
        ? []
        : own(numbers.get(door)!).map((b) => ({ b, other: door }))),
      ...rests.map(({ id }, i) => ({ b: still + i, other: id })),
    ];
    const proven = provePairs({
      ask,
      pairs: travelers.flatMap((number, i) =>
        own(number).flatMap((a) =>
          blockers.map((one): IPair => ({ a, id: bodies[i]!, ...one })),
        ),
      ),
      interval,
      gap,
      slacks: SLACKS,
      resolution: RESOLUTION,
      place: (at, out) => {
        place(at, out);
        out.fill(0, 7 * still);
        for (const i of rests.keys()) out[7 * (still + i) + 6] = 1;
      },
      vary: (a, b, out) => {
        vary(a, b, out);
        out.fill(0, 3 * still);
      },
      bend: (a, b, out) => {
        bend(a, b, out);
        out.fill(0, 4 * still);
      },
      ...(shapes !== undefined && {
        shapes: {
          solids: (link, at) => (link < still ? shapes.solids(link, at) : null),
          change: (link, a, b) => (link < still ? shapes.change(link, a, b) : 0),
        },
      }),
    });
    least = Math.min(least, proven.least);
    for (const one of proven.rest) enter(one);
    return true;
  }

  /** Enter a breach of one pair, or what no proof could settle. */
  function enter(
    { pair: { id, other }, answer: { type, spans }, interval, isSpent }: ReturnType<typeof provePairs<IPair>>["rest"][number],
  ): void {
    let isBreached: boolean = false;
    for (const { from: begin, to: finish, worst } of spans) {
      if (worst === null || worst.distance >= gap) continue;
      isBreached = true;
      if (blocked === undefined || worst.distance < blocked.gapUpperBound)
        blocked = {
          type: "blocked",
          pair: [id, other],
          bracket: [begin[0]!, finish[0]!],
          witness: [
            outward(worst.pointA, worst.normal),
            outward(worst.pointB, { x: -worst.normal.x, y: -worst.normal.y, z: -worst.normal.z }),
          ],
          gapUpperBound: worst.distance,
        };
    }
    if (isBreached) return;
    open ??= {
      bracket: spans.length === 0
        ? [interval.start, interval.end]
        : [spans[0]!.from[0]!, spans[0]!.to[0]!],
      reason: type === "untested"
        ? "unsupported"
        // Solids whose distance is not known well enough end undecided with poses left.
        : type === "undecided" && isSpent
          ? "budget"
          : "unresolved",
    };
  }
}

/** Cut a time at the given rising seconds that lie inside it. */
function parts(
  start: number,
  end: number,
  seconds: Float64Array,
): readonly IAutoMovieMotionInterval[] {
  const borders: readonly number[] = [
    start,
    ...new Set(seconds.filter((second) => second > start && second < end)),
    end,
  ];
  return borders
    .slice(1)
    .map((second, i): IAutoMovieMotionInterval => ({ start: borders[i]!, end: second }));
}

/** A frame at a point of a surface whose `+Y` leads out of it. */
function outward(
  { x, y, z }: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMoviePartFrame {
  const turn = AutoMovieGeometryMath.rotationBetween({ x: 0, y: 1, z: 0 }, normal);
  return { xyz: [x, y, z], xyzw: [turn.x, turn.y, turn.z, turn.w] };
}

/** Two links that have to keep the gap. */
interface IPair {
  /** Link of a traveler. */
  readonly a: number;

  /** Link of the opening. */
  readonly b: number;

  /** Id of the traveler. */
  readonly id: string;

  /** Id of the body or of the resting thing of `b`. */
  readonly other: string;
}

/**
 * Metres by which a proof may be short. The first one settles all that is not near the gap at the
 * least cost, and the second one the rest.
 */
const SLACKS: readonly number[] = [1e-3, 1e-5];

/** Seconds below which the end of a breach is not refined, as in the tolerance of a scene. */
const RESOLUTION: number = 1e-3;

const REASONS: Readonly<Record<IAutoMoviePartUndecided["reason"], string>> = {
  budget: "the poses that a proof may place are used up.",
  unsupported: "one of the solids has no distance, or its motion no bound.",
  unresolved: "the distance is not known more finely than it differs from the gap.",
};
