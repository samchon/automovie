import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IHeldFrame } from "./IHeldFrame";
import type { IRelationSide } from "./IRelationSide";
import { holdFrame } from "./holdFrame";
import { relationBodies } from "./relationBodies";

const LINKED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Tell which bodies place one side of a relation, and in which link it is rigid if in one. */
export function takeRelationSide(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IRelationSide> {
  return readSide(staging, frame, finish, undefined);
}

/** Read the frame and site in declaration order, even if the pair will be discarded. */
function readSide<Result, Context>(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
  accept: (
    frame: IAutoMovieResolvedFrame,
    bodies: readonly number[],
    held: IAutoMovieStagingResult<IHeldFrame> | null,
    context: Context,
  ) => Result,
  context: Context,
): Result {
  let base: IAutoMovieResolvedFrame = frame;
  while (base.type === "derived" && base.rule.type === "offset")
    base = base.of[0]!;
  const listed: readonly number[] = relationBodies(frame);
  // A singleton is already unique. Set also converts a negative zero to positive zero.
  const bodies: readonly number[] = listed.length > 1
    ? [...new Set(listed)]
    : Object.is(listed[0], -0) ? [0] : listed;
  return accept(frame, bodies, base.type === "fixed" ? holdFrame(staging, frame, base) : null, context);
}

function finish(
  frame: IAutoMovieResolvedFrame,
  bodies: readonly number[],
  held: IAutoMovieStagingResult<IHeldFrame> | null,
): IAutoMovieStagingResult<IRelationSide> {
  if (held === null)
    return { success: true, value: { frame, bodies, slides: true, body: bodies[0] ?? -1, link: -1, site: -1, place: LINKED, at: LINKED } };
  return held.success
    ? { ...held, value: { ...held.value, frame, bodies, slides: false } }
    : held;
}

export namespace takeRelationSide {
  /** A held frame needs a contact side only if the relation crosses the group. */
  export type Pending = IRelationSide | {
    readonly frame: IAutoMovieResolvedFrame;
    readonly bodies: readonly number[];
    readonly held: IHeldFrame;
  };

  /** Keep findings in side order, including failures on unrelated offsets. */
  export function prepare(
    staging: IAutoMovieResolvedStaging,
    frame: IAutoMovieResolvedFrame,
    findings: StagedFinding[],
  ): Pending | null {
    return readSide(staging, frame, pending, findings);
  }

  function pending(
    frame: IAutoMovieResolvedFrame,
    bodies: readonly number[],
    held: IAutoMovieStagingResult<IHeldFrame> | null,
    findings: StagedFinding[],
  ): Pending | null {
    if (held === null) return takeStaged(finish(frame, bodies, held), findings);
    const value: IHeldFrame | null = takeStaged(held, findings);
    return value === null ? null : { frame, bodies, held: value };
  }

  /** Complete a side after its group has been selected. */
  export function complete(side: Pending): IRelationSide {
    return "held" in side
      ? { ...side.held, frame: side.frame, bodies: side.bodies, slides: false }
      : side;
  }
}

