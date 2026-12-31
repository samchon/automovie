import type {
  IAutoMovieRigLoose,
  IAutoMovieStagedBody,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { findBreak } from "./findBreak";
import { pointsAt } from "./pointsAt";

/**
 * Greatest error of the sum of the weights of an origin. At this share a point of a
 * part of 1 km lies 1 µm beside its place, and a few divisions round by a ten-millionth of it.
 */
const WEIGHTS: number = 1e-9;

/** Share of a block by which its steps may fall short of its end. Its step is a rounded division of its length. */
const STEPS: number = 1e-9;

/** How many points one cell of each kind of matter names. */
const CELLS: Readonly<Record<IMatter["type"], number>> = {
  cord: 2,
  sheet: 3,
  volume: 4,
};

/**
 * Test the stored states of the loose parts of one body: that each block belongs to a part,
 * that its arrays fit its points and its steps, and that what it takes from the block before
 * it exists there.
 *
 * @param covered Whether the times in which the body exists are sound, so that the blocks
 *   can be tested against them.
 */
export function checkLoose(
  motion: IAutoMovieStagedMotion,
  number: number,
  covered: boolean,
  report: ReportDamage,
): void {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const path: readonly (string | number)[] = ["bodies", number, "loose"];
  const parts: readonly IAutoMovieRigLoose[] = body.rig.rig.loose ?? [];
  const known = (block: IAutoMovieStagedLoose): boolean => pointsAt(block.part, parts.length) &&
    parts[block.part]!.type !== "joints";
  body.loose.forEach((block, index) => {
    if (!known(block))
      report([...path, index, "part"], block.part, `The number of a part made of points, of ${parts.length} loose parts`);
  });
  const stray: boolean = !body.loose.every(known);
  for (const [part, matter] of parts.entries()) {
    if (matter.type === "joints") continue;
    const blocks: readonly (readonly [index: number, block: IAutoMovieStagedLoose])[] = body.loose.flatMap(
      (block, index) => (block.part === part ? [[index, block] as const] : []),
    );
    const gap: number = covered && !stray
      ? findBreak(
          blocks.map(([, { interval }]) => interval),
          body.exists,
        )
      : -1;
    if (gap >= 0)
      report(blocks[gap] ? [...path, blocks[gap]![0], "interval"] : path, blocks[gap]?.[1].interval.start ?? null, `Blocks of ${matter.id} that follow each other without a gap over the time in which the body exists`);
    const count: number = matter.rest.length / 3;
    // A cord joins its points in their order, so its cells name the last one.
    let before: IBefore = {
      count,
      highest: matter.type === "cord"
        ? count - 1
        : greatest(
            matter.type === "sheet" ? matter.triangles : matter.tetrahedra,
          ),
    };
    for (const [index, block] of blocks) {
      const damage: ReportDamage = (segments, found, expected) => report(
        [...path, index, ...segments],
        found,
        expected,
      );
      before = checkBlock(block, matter, body.rig.links.length, before, damage);
    }
  }
}

/** A loose part that is made of points. */
type IMatter = Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>;

/** What a block takes over from the one before it, or from the rig. */
interface IBefore {
  /** Number of points, or `null` where it is damaged. */
  readonly count: number | null;

  /** The greatest number of a point that the cells name. */
  readonly highest: number;
}

function checkBlock(
  block: IAutoMovieStagedLoose,
  matter: IMatter,
  links: number,
  before: IBefore,
  report: ReportDamage,
): IBefore {
  const { interval, step, points, link, from, cells, places, speeds } = block;
  const lost: IBefore = { count: null, highest: before.highest };
  if (link !== -1 && !pointsAt(link, links))
    report(["link"], link, `-1 or the number of one of ${links} links`);
  if (!pointsAt(points - 1, Infinity)) {
    report(["points"], points, "A whole number from 1 on");
    return lost;
  }
  if (from) {
    // A point inside a tetrahedron comes from four others, any other one from three at most.
    const width: number = from.points.length === 4 * points ? 4 : 3;
    if (
      from.points.length !== width * points ||
      from.weights.length !== width * points
    ) {
      const field: "points" | "weights" = from.points.length !== width * points
        ? "points"
        : "weights";
      report(["from", field], from[field].length, field === "points"
        ? `${3 * points} or ${4 * points} numbers, three or four for each point`
        : `${width * points} numbers, as many as there are origins`);
      return lost;
    }
    const far: number = before.count === null
      ? -1
      : from.points.findIndex((one) => one >= before.count!);
    if (far >= 0)
      report(["from", "points", far], from.points[far]!, `The number of one of ${before.count} points before this block`);
    const wrong: number = Array.from({ length: points }, (_, point) => width * point).findIndex((
      at,
    ) => {
      const own: Float64Array = from.weights.subarray(at, at + width);
      const sum: number = own.reduce((total, one) => total + one, 0);
      const isShare: boolean = own.every((one) => one >= 0 && one <= 1) &&
        Math.abs(sum - 1) <= WEIGHTS;
      return !isShare;
    });
    if (wrong >= 0)
      report(["from", "weights", width * wrong], from.weights[width * wrong]!, `${width === 4 ? "Four" : "Three"} weights from 0 to 1 whose sum is 1 within ${WEIGHTS}`);
  } else if (before.count !== null && points !== before.count) {
    report(
      ["points"],
      points,
      `${before.count} points, as many as before this block, or their origins`,
    );
    return lost;
  }

  const steps: number = places.length / (3 * points);
  if (!pointsAt(steps - 1, Infinity))
    report(["places"], places.length, `A multiple of ${3 * points} numbers, for one step at least`);
  else if (speeds.length !== places.length)
    report(["speeds"], speeds.length, `${places.length} numbers, as many as there are places`);
  else if (step <= 0) report(["step"], step, "Seconds above 0");
  else if (
    steps > 1 &&
    (steps - 1) * step < (1 - STEPS) * (interval.end - interval.start)
  )
    report(["step"], step, `${steps} steps that reach from ${interval.start} to ${interval.end} s`);

  const highest: number = cells ? greatest(cells) : before.highest;
  if (cells && cells.length % CELLS[matter.type] > 0)
    report(["cells"], cells.length, `A multiple of ${CELLS[matter.type]} numbers, one group for each cell of a ${matter.type}`);
  else if (cells && highest >= points)
    report(["cells", cells.indexOf(highest)], highest, `The number of one of ${points} points`);
  else if (highest >= points)
    report(["points"], points, `More than ${highest} points, which the cells before this block name, or cells of its own`);
  return { count: points, highest };
}

function greatest(numbers: Uint32Array): number {
  return numbers.reduce((most, one) => Math.max(most, one), -1);
}
