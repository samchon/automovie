import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedBound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionBounding } from "../../services/AutoMovieKinematicsMotionBounding";
import type { IBoundChain } from "./IBoundChain";
import type { ISolidSize } from "./ISolidSize";
import { MotionBox } from "./MotionBox";
import type { ReportFinding } from "./ReportFinding";
import { boundGround } from "./boundGround";
import { chainBodies } from "./chainBodies";
import { encloseSection } from "./encloseSection";
import { heldSpans } from "./heldSpans";
import { measureSolid } from "./measureSolid";
import { pointsAt } from "./pointsAt";
import { stagedFinding } from "./stagedFinding";

const PRODUCER: string = "AutoMovieKinematicsMotionBounding.bound";

const DEGREE: number = 180 / Math.PI;

/** The origin of a link, which is bounded as a solid of no size. */
const ORIGIN: ISolidSize = { points: new Float64Array(3), radius: 0, disc: null, lever: 0, arm: 0 };

/** Bound bodies of a motion over an interval, section by section between the knots on their ways. */
export function boundMotion({ motion, interval, bodies, links }: AutoMovieKinematicsMotionBounding.IProps): IAutoMovieStagingResult<readonly IAutoMovieStagedBound[]> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const report: ReportFinding = (finding) => {
    errors.push(stagedFinding(PRODUCER, finding));
  };
  const { start, end } = interval;
  if ((start >= motion.interval.start && start <= end && end <= motion.interval.end) === false)
    report({
      kind: "range", segments: ["interval"], value: [start, end], expected: `An interval inside ${motion.interval.start} to ${motion.interval.end} s`,
      reason: `The motion has no movement over the whole time from ${start} to ${end} s.`, fix: "Ask inside the seconds of the motion.",
    });
  const asked: readonly number[] = bodies ? Array.from(bodies) : Array.from(motion.bodies.keys());
  asked.forEach((body, index) => {
    if (!pointsAt(body, motion.bodies.length))
      report({
        kind: "reference", segments: ["bodies", index], value: body, expected: `The number of one of ${motion.bodies.length} bodies`,
        reason: `The motion has no body with the number ${body}.`, fix: "Name a body that the motion has.",
      });
  });
  if (errors.length) return { success: false, value: null, errors };

  const bounds: readonly IAutoMovieStagedBound[] = asked.flatMap((body) => {
    const { id, rig, loose } = motion.bodies[body]!;
    const spans = heldSpans(motion, body, interval);
    if (!spans.length) return [];
    const { sizes, grounds } = measureLinks(rig);
    const boxes: readonly MotionBox[] = rig.links.map(() => new MotionBox());
    const free: MotionBox = new MotionBox();
    for (const [link, ground] of grounds) boxes[link]!.join(boundGround(ground.ground));
    for (const span of spans) {
      const chain: readonly IBoundChain[] = chainBodies(motion, span);
      const cuts: readonly number[] = cutChain(chain, span.interval);
      for (const [index, begin] of cuts.slice(0, -1).entries()) {
        const failed: IAutoMovieMotionInterval | null = encloseSection(
          chain, loose, sizes, { start: begin, end: cuts[index + 1]! },
          // Between two sections a knot is read from inside on both of its sides.
          [index === 0 ? span.sides[0] : "right", index === cuts.length - 2 ? span.sides[1] : "left"], boxes, free,
        );
        if (failed)
          report({
            kind: "undecided", segments: ["interval"], value: [failed.start, failed.end], expected: `An attitude of ${id} and of what holds it that stays away from a length of 0`,
            reason: `The turning speed of ${id} has no bound from ${failed.start} to ${failed.end} s.`, fix: "Compile the motion again, or join its attitudes by shorter pieces.",
          });
      }
    }
    const whole: MotionBox = new MotionBox();
    for (const box of [...boxes, free]) whole.join(box);
    const write = (link: number, box: MotionBox): IAutoMovieStagedBound => ({
      body, link, interval, least: box.corner("least"), most: box.corner("most"), speed: box.speed, turn: DEGREE * box.turn,
    });
    return [write(-1, whole), ...(links ? boxes.map((box, link) => write(link, box)) : [])];
  });
  return errors.length ? { success: false, value: null, errors } : { success: true, value: bounds };
}

/** The solids of each link, its origin with them, and the grounds that stand in the world. */
function measureLinks({ rig, links }: IAutoMovieResolvedRig): { readonly sizes: readonly (readonly ISolidSize[])[]; readonly grounds: readonly (readonly [link: number, ground: IAutoMovieRigSolidGround])[] } {
  const solids: ReadonlyMap<string, readonly IAutoMovieRigSolid[]> = new Map(rig.links.map((link) => [link.id, link.solids]));
  return {
    sizes: links.map(({ id }) => [ORIGIN, ...solids.get(id)!.flatMap((solid) => (solid.kind === "terrain" ? [] : [measureSolid(solid)]))]),
    grounds: links.flatMap(({ id }, link) => solids.get(id)!.flatMap((solid) => (solid.kind === "terrain" ? [[link, solid] as const] : []))),
  };
}

/** Both ends of an interval and between them the knots of all curves that move the last body of a chain. */
function cutChain(chain: readonly IBoundChain[], { start, end }: IAutoMovieMotionInterval): readonly number[] {
  if (start === end) return [start, end];
  const inside: Set<number> = new Set();
  for (const { rig, curves: { place, attitude, coordinates }, links } of chain) {
    const joints = links.flatMap((link) => {
      const { first, count } = rig.links[link]!;
      return first < 0 ? [] : coordinates.slice(first, first + count);
    });
    for (const curve of [place, attitude, ...joints])
      if (curve) for (const second of curve.times) if (second > start && second < end) inside.add(second);
  }
  return [start, ...Array.from(inside).sort((a, b) => a - b), end];
}
