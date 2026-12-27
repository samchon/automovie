import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { isRolled } from "../contact-resting/isRolled";
import { activeAt } from "../frame-moving/activeAt";
import { linksApart } from "../frame-owners/linksApart";
import { freedBy } from "../joint-keeping/freedBy";
import { isRated } from "../joint-keeping/isRated";
import { openTied } from "../joint-keeping/openTied";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import type { IRootSection } from "../root-carrying/IRootSection";
import { basesAt } from "../root-carrying/basesAt";
import { rootSections } from "../root-carrying/rootSections";

/**
 * Tell what a relation may move at a second outside its own time.
 *
 * Joints move before the root does, so a body is not carried away by one of its ends. One without
 * joints on the way is moved by what holds it, and by its root where nothing does. A root that a base
 * or a way places stays there, because that place has an owner.
 */
export function openForLift(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  relation: number,
  second: number,
  led: readonly IMovement.ILed[] = [],
  sections: readonly IRootSection[] = rootSections(timed, true),
): IOpened {
  const { staging, reads, schedule: { seconds } } = timed;
  const freed: ReturnType<typeof freedBy> = freedBy(
    staging,
    basesAt(staging, seconds, second),
  );
  const active: readonly number[] = [...activeAt(staging, seconds, second)];
  const side: AutoMovieCompilerSide = second === seconds[1] ? "left" : "right";
  function onSide({ start, end }: IAutoMovieMotionInterval): boolean {
    return side === "right"
      ? start <= second && second < end
      : start < second && second <= end;
  }
  /** Whether rolling, a rate or a base that lets nothing go decides a coordinate. */
  const isDecided = (body: number, one: number): boolean =>
    !freed(body, one) ||
      isRolled(timed, body, one, second) ||
      isRated(timed, body, one, second);
  const found: Map<number, IAutoMovieResolvedPart.IUnknown> = new Map();
  const carried: Set<number> = new Set();
  const holders: Map<number, IAutoMovieResolvedFrameFixed> = new Map();
  // Open the relation's own joints before visiting any holder. Otherwise the carrier
  // can claim the same body first and hide the branch that actually lifts the frame.
  const pending: Set<number> = new Set([relation]);
  for (const statement of pending) {
    for (const { body, root, coordinates } of reads.statements[statement]!.may) {
      if (found.has(body)) continue;
      const { fixed, rig } = staging.bodies[body]!;
      const free: Int32Array = coordinates.filter(
        (one) =>
          !isDecided(body, one) && rig.coordinates[one]!.least < rig.coordinates[one]!.most,
      );
      if (free.length > 0) {
        found.set(body, { body, root: false, coordinates: free });
        continue;
      }
      if (!root || fixed) continue;
      const by: IRootSection["by"] | undefined = (sections.find(
        (one: IRootSection): boolean => one.body === body && onSide(one.interval),
      ) ?? sections.find(
        ({ body: other, interval: { start, end } }) => other === body && start <= second && second <= end,
      ))?.by;
      const holder: number = findPieces(pieces, body, second, side)?.holder ??
        -1;
      const isLedRoot: boolean =
        by === "rest" &&
        led.some(
          (one: IMovement.ILed): boolean => one.body === body && onSide(one.interval),
        );
      // A body whose root is led in world space is rebased by carryRoots when its bearer moves,
      // so lifting the bearer alone does not carry it and its root must stay in moved.
      const isHeld: boolean = typeof by === "number" || holder !== -1;
      if (!isHeld && by !== "rest") continue;
      found.set(body, { body, root: true, coordinates: free });
      if (!isHeld) continue;
      if (typeof by === "number" || !isLedRoot) carried.add(body);
      if (statement === relation && typeof by === "number")
        for (const frame of staging.statements[by]!.frames.slice(0, 2))
          if (frame.type === "fixed" && frame.body !== body && frame.body >= 0)
            holders.set(by, frame);
      for (const other of active)
        if (
          staging.statements[other]!.statement.type === "relation" &&
          reads.statements[other]!.may.some((one) => one.body === body && one.root)
        )
          pending.add(other);
    }
  }
  // A joint above both branches moves the frames together. Keep it open only for
  // an independent demand, or for a mechanical coupling restored by openTied.
  for (const [by, holder] of holders) {
    const { body } = holder;
    const own: IAutoMovieResolvedPart.IUnknown | undefined = found.get(body);
    if (own === undefined || own.root) continue;
    const frame: IAutoMovieResolvedFrame | undefined = staging.statements[relation]!.frames
      .slice(0, 2)
      .find((one) => one.type === "fixed" && one.body === body);
    if (frame === undefined) continue;
    const { rig } = staging.bodies[body]!;
    const links: readonly number[] | null = linksApart(rig, [frame], [holder]);
    if (links === null) continue;
    const coordinates: Int32Array = own.coordinates.filter((one) =>
      links.includes(rig.coordinates[one]!.link) ||
      active.some((other) =>
        other !== by && other !== relation &&
        reads.statements[other]!.may.some((part) => part.body === body && part.coordinates.includes(one)),
      ),
    );
    if (coordinates.length === 0) found.delete(body);
    else found.set(body, { ...own, coordinates });
  }
  const open: readonly IAutoMovieResolvedPart.IUnknown[] = openTied(
    staging,
    [...found.values()].sort((a, b) => a.body - b.body),
    isDecided,
  );
  return { open, moved: open.filter(({ body }) => !carried.has(body)) };
}

/** What may move at a second so that a frame gets away from a surface. */
interface IOpened {
  /** Everything that a solve there finds. */
  readonly open: readonly IAutoMovieResolvedPart.IUnknown[];

  /** The part of it that gets a difference of its own. A root that something carries follows its holder. */
  readonly moved: readonly IAutoMovieResolvedPart.IUnknown[];
}
