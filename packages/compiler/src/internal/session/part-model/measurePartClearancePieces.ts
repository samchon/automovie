import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartUndecided,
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
 * Prove ordered continuous clearance pieces for bodies passing through one demanded
 * opening over `[from, to)`, preserving every breach and undecided bracket before
 * reducing to a single verdict (#8813).
 *
 * Preserves all ordered admission/travel/solid errors and avoids preparing any
 * undemanded opening.
 */
export function measurePartClearancePieces(
  props: measurePartClearancePieces.IProps,
): measurePartClearancePieces.IResult {
  const {
    motion,
    openings,
    numbers,
    getPrepareSolids,
    getPrepareProof,
    input,
  } = props;
  const { path, bodies, from, to, gap } = input;
  const opening: IPlayedOpening | undefined = openings.get(JSON.stringify(path));
  const refused: readonly IAutoMovieError[] = admit();
  if (opening === undefined || refused.length > 0) {
    return {
      admitted: false,
      minimumLowerBound: Infinity,
      blocked: [],
      undecided: [],
      errors: refused,
    };
  }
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
  const blocked: measurePartClearancePieces.IBlockedPiece[] = [];
  const undecided: measurePartClearancePieces.IUndecidedPiece[] = [];

  for (const held of parts(from, to, holdings())) {
    const whole = travel(held);
    if (whole === null) {
      return {
        admitted: false,
        minimumLowerBound: Infinity,
        blocked: [],
        undecided: [],
        errors,
      };
    }
    const steady = parts(held.start, held.end, whole.jumps);
    for (const interval of steady) {
      const movement = steady.length === 1 ? whole : travel(interval);
      if (movement === null || !prove(movement, interval)) {
        return {
          admitted: false,
          minimumLowerBound: Infinity,
          blocked: [],
          undecided: [],
          errors,
        };
      }
    }
  }

  blocked.sort((a, b) => a.start - b.start || a.end - b.end);
  undecided.sort((a, b) => a.start - b.start || a.end - b.end);

  return {
    admitted: true,
    minimumLowerBound: least,
    blocked,
    undecided,
    errors,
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
    for (const one of proven.rest) record(one);
    return true;
  }

  /** Record every ordered breach and undecided span without collapsing multiple pieces. */
  function record(
    { pair: { id, other }, answer: { type, spans }, interval, isSpent }: ReturnType<typeof provePairs<IPair>>["rest"][number],
  ): void {
    const fallbackReason: IAutoMoviePartUndecided["reason"] =
      type === "untested"
        ? "unsupported"
        : type === "undecided" && isSpent
          ? "budget"
          : "unresolved";
    if (spans.length === 0) {
      undecided.push({
        start: interval.start,
        end: interval.end,
        reason: fallbackReason,
      });
      return;
    }
    for (const { from: begin, to: finish, worst } of spans) {
      const start: number = begin[0]!;
      const end: number = finish[0]!;
      if (worst !== null && worst.distance < gap) {
        blocked.push({
          start,
          end,
          pair: [id, other],
          witness: [
            outward(worst.pointA, worst.normal),
            outward(worst.pointB, { x: -worst.normal.x, y: -worst.normal.y, z: -worst.normal.z }),
          ],
          gapUpperBound: worst.distance,
        });
      } else {
        undecided.push({
          start,
          end,
          reason: fallbackReason,
        });
      }
    }
  }
}

export namespace measurePartClearancePieces {
  export interface IProps {
    readonly motion: IAutoMovieStagedMotion;
    readonly openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings;
    readonly numbers: ReadonlyMap<string, number>;
    readonly getPrepareSolids: () => ReturnType<
      typeof AutoMoviePhysicsClearancePreparing.prepareSelections
    >;
    readonly getPrepareProof: () => ReturnType<
      typeof AutoMoviePhysicsClearanceProof.prepare
    >;
    readonly input: IAutoMoviePartPlay.IClearanceInput;
  }

  /** One proven continuous clearance breach span inside `[from, to)`. */
  export interface IBlockedPiece extends IAutoMovieMotionInterval {
    readonly pair: readonly [string, string];
    readonly witness: readonly [IAutoMoviePartFrame, IAutoMoviePartFrame];
    readonly gapUpperBound: number;
  }

  /** One undecided continuous clearance span inside `[from, to)`. */
  export interface IUndecidedPiece extends IAutoMovieMotionInterval {
    readonly reason: IAutoMoviePartUndecided["reason"];
  }

  /** Ordered continuous clearance pieces prior to single-verdict reduction. */
  export interface IResult {
    readonly admitted: boolean;
    readonly minimumLowerBound: number;
    readonly blocked: readonly IBlockedPiece[];
    readonly undecided: readonly IUndecidedPiece[];
    readonly errors: readonly IAutoMovieError[];
  }
}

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

function outward(
  { x, y, z }: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMoviePartFrame {
  const turn = AutoMovieGeometryMath.rotationBetween({ x: 0, y: 1, z: 0 }, normal);
  return { xyz: [x, y, z], xyzw: [turn.x, turn.y, turn.z, turn.w] };
}

interface IPair {
  readonly a: number;
  readonly b: number;
  readonly id: string;
  readonly other: string;
}

const SLACKS: readonly number[] = [1e-3, 1e-5];
const RESOLUTION: number = 1e-3;
