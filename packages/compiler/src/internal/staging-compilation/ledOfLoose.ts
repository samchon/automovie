import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { findPieces } from "./findPieces";
import { lifeOfFrames } from "./lifeOfFrames";
import { linkFrame } from "./linkFrame";
import { looseLinks } from "./looseLinks";
import { standCurve } from "./standCurve";
import { tellAt } from "./tellAt";
import { trackFrames } from "./trackFrames";

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** The bodies that lead loose things over some seconds. */
interface ILeading {
  /** Every link of them by its solids. */
  readonly led: readonly AutoMoviePhysicsLooseSimulation.ILed[];

  /** Each body as one entry in the world, for its own loose parts. */
  readonly pieces: ReadonlyMap<number, IAutoMovieResolvedPieces>;

  /** Times in which one of them does not exist, so that nothing meets it. */
  readonly absent: readonly { readonly body: number; readonly during: IAutoMovieMotionInterval }[];
}

/**
 * Write bodies whose movement is finished as what leads in a simulation of loose things.
 *
 * A link that moves by itself is not among them.
 *
 * @param props.moves Whether a part moves by itself.
 * @param props.tell Takes the findings, each at its body.
 */
export function ledOfLoose(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly bodies: readonly number[];
  readonly interval: IAutoMovieMotionInterval;
  readonly moves: (part: IPart) => boolean;
  readonly tell: IPasses["tell"];
}): ILeading {
  const { timed, pieces, bodies, interval, moves } = props;
  const { staging, schedule: { seconds } } = timed;
  const led: AutoMoviePhysicsLooseSimulation.ILed[] = [];
  const own: Map<number, IAutoMovieResolvedPieces> = new Map();
  const absent: { readonly body: number; readonly during: IAutoMovieMotionInterval }[] = [];
  for (const body of bodies) {
    const { id, rig } = staging.bodies[body]!;
    const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, [linkFrame(body, 0)], interval);
    if (life === null || (life.start === life.end && interval.start < interval.end)) continue;
    const links: readonly number[] = [...rig.links.keys()].filter((link) => !moves({ body, link, loose: null }));
    const tell: IPasses["tell"] = tellAt(props, ["bodies", body]);
    const tracks: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
      timed, pieces, frames: links.map((link) => linkFrame(body, link)), within: null, interval: life, name: `A link of ${id}`, tell,
    });
    if (!tracks.success) {
      tracks.errors.forEach((error) => tell({ ...error, segments: [] }));
      continue;
    }
    for (const [index, link] of links.entries()) {
      const { solids } = rig.rig.links.find((one) => one.id === rig.links[link]!.id)!;
      const base = { body, link, move: tracks.value[index]! };
      if (solids.length === 0) led.push({ ...base, solid: null, material: null });
      for (const solid of solids) led.push({ ...base, solid, material: rig.rig.materials?.find((one) => one.id === solid.material) ?? null });
    }
    // The root of a body stands first among its links and is led here.
    own.set(body, { body, interval: life, holder: -1, ...tracks.value[0]!, ...joinCoordinates(timed, pieces, body, life) });
    if (interval.start < life.start) absent.push({ body, during: { start: interval.start, end: life.start } });
    if (life.end < interval.end) absent.push({ body, during: { start: life.end, end: interval.end } });
  }
  return { led, pieces: own, absent };
}

/**
 * The joints of a body over a time in which its holder may change.
 *
 * The simulation reads where they stand at the begin, and which of them move at all.
 */
function joinCoordinates(
  { staging }: Pick<ITimed, "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): Pick<IAutoMovieResolvedPieces, "coordinates" | "still"> {
  const { rig } = staging.bodies[body]!;
  const still: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const first: IAutoMovieResolvedPieces | null = findPieces(pieces, body, start, "right");
  if (first === null) return { coordinates: rig.coordinates.map(() => null), still };
  const others: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one) => one !== first && one.body === body && one.interval.start < end && start < one.interval.end,
  );
  const loose: ReadonlySet<number> = new Set(
    looseLinks(rig).flatMap((link) => Array.from({ length: rig.links[link]!.count }, (_, index) => rig.links[link]!.first + index)),
  );
  const coordinates: readonly (IAutoMovieStagedCurve | null)[] = rig.coordinates.map((_, coordinate) => {
    if (loose.has(coordinate)) return null;
    still[coordinate] = first.still[coordinate]!;
    const curve: IAutoMovieStagedCurve | null = first.coordinates[coordinate]!;
    if (curve !== null) return curve;
    const changes: boolean = others.some((one) => one.coordinates[coordinate] !== null || one.still[coordinate] !== still[coordinate]);
    return changes ? standCurve("scalar", [still[coordinate]!], { start, end }) : null;
  });
  return { coordinates, still };
}
