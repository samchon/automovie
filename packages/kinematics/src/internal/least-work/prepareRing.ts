import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { KeptPart } from "./KeptPart";
import { couplingCoordinates } from "./couplingCoordinates";
import { statementFaults } from "./statementFaults";

/**
 * Prepare to find where two frames of one rig do not stay joined as its ring says.
 *
 * The ring is asked as a goal over the whole time between both of its frames, so it is read
 * as every other statement is. A rig has no clock, so a value that needs one
 * leaves it untested.
 *
 * @returns Finds it in one movement after another of the same statements.
 */
export function prepareRing(
  { staging, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "reads">,
  body: number,
  { a, b, hold }: IAutoMovieResolvedRig.ILoop,
): (
  props: AutoMovieKinematicsBaseChecking.IProps,
  interval: IAutoMovieMotionInterval,
  kept: KeptPart,
) => IFaults {
  const directions: { -readonly [Name in keyof IDirections]: IDirections[Name] } = {};
  for (const name of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES) {
    const stated: IAutoMovieDirection | undefined = hold[name];
    const plain: IDirection | null = stated === undefined
      ? { type: "held", value: 0 }
      : plainDirection(stated);
    if (plain === null)
      return () => ({ faults: [], missing: `The ring keeps ${name} at a value that needs a second, and a rig has none.` });
    directions[name] = plain;
  }
  const frame = (
    { link, transform }: IAutoMovieResolvedRig.IFixed
  ): IAutoMovieResolvedFrameFixed => ({
    type: "fixed",
    body,
    link,
    site: -1,
    transform,
  });
  const { location } = staging.staging;
  const asked: IAutoMovieResolvedStatement = {
    address: { path: ["ring"], passes: [] },
    location,
    from: 0,
    to: 1,
    cuts: new Int32Array(0),
    frames: [frame(a), frame(b)],
    bodies: new Int32Array(0),
    sets: [],
    statements: new Int32Array(0),
    moments: Int32Array.of(0, 1),
    coordinates: [],
    rank: null,
    statement: {
      type: "goal",
      id: "ring",
      location,
      when: { type: "moment", at: { type: "instant", id: "ring" } },
      aim: {
        type: "frame",
        in: { type: "world" },
        frame: { type: "world" },
        hold: directions,
      },
    },
  };
  const end = (link: number, target: boolean): IAutoMovieResolvedReads.IEnd => ({
    body,
    link,
    target,
  });
  const loopCoords: Int32Array = Int32Array.from(
    couplingCoordinates(staging.bodies[body]!.rig, { type: "loop", a, b, hold }),
  );
  const bodyRoot: number = reads.roots[body]!;
  const read: IAutoMovieResolvedReads.IStatement = {
    reads: Int32Array.from(loopCoords, (coord: number): number => bodyRoot + 1 + coord),
    moves: new Int32Array(0),
    ends: [end(a.link, true), end(b.link, false)],
    world: false,
    unknowns: [{ body, root: false, coordinates: loopCoords }],
    may: [],
    changes: Int32Array.of(body),
    values: [],
    statements: new Int32Array(0),
    loose: new Int32Array(0),
    masses: new Int32Array(0),
    carried: new Int32Array(0),
  };
  const statements: readonly IAutoMovieResolvedStatement[] = [
    ...staging.statements,
    asked,
  ];
  const whole: IAutoMovieResolvedReads = {
    ...reads,
    statements: [...reads.statements, read],
  };
  return (props, interval, kept) => statementFaults(
    { ...props, staging: { ...props.staging, statements }, reads: whole },
    statements.length - 1,
    null,
    interval,
    kept,
  );
}
type IDirection = AutoMovieResolvedNumbers<IAutoMovieDirection>;

type IDirections = AutoMovieResolvedNumbers<IAutoMovieDirections>;

/** The same direction with plain numbers, or `null` when it needs a second. */
function plainDirection(stated: IAutoMovieDirection): IDirection | null {
  if (stated.type === "open") return { type: "open" };
  if (stated.type === "held")
    return typeof stated.value === "number" ? { type: "held", value: stated.value } : null;
  if (stated.type !== "bounded") return null;
  const { least = -Infinity, most = Infinity } = stated;
  return typeof least === "number" && typeof most === "number"
    ? { type: "bounded", least, most }
    : null;
}
