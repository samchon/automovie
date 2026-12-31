import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeStrap,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { distance } from "../vectors/vector3";
import type { IStrapEnd } from "./IStrapEnd";
import type { ITautString } from "./ITautString";
import type { TellWrap } from "./TellWrap";
import { countBars } from "./countBars";
import { outOfSupport } from "./outOfSupport";
import { prepareWrapSurroundings } from "./prepareWrapSurroundings";
import { restOnSupport } from "./restOnSupport";
import { runLength } from "./runLength";
import { shareBars } from "./shareBars";
import { splitBars } from "./splitBars";
import { startOver } from "./startOver";
import { strapBar } from "./strapBar";
import { strapDepth } from "./strapDepth";
import { strapSize } from "./strapSize";
import { tautString } from "./tautString";
import { wrapSupport } from "./wrapSupport";

/** Draw a strap tight over any parts, past the places it states. */
export function overForms(
  shape: IAutoMovieModelShapeStrap & IAutoMovieModelShapeStrap.IOver,
  part: (id: string, index: number) => IModelPlacement | undefined,
  anchor: (
    at: IAutoMovieModelAnchor,
    index: number,
  ) => IAutoMovieTransform | undefined,
  tell: TellWrap,
): readonly IModelForm[] {
  const { half, gap } = strapSize(shape, tell);
  const radius: number = half + gap;
  const tolerance: number = Math.min(REST, half / 10);
  const wanted: number = countBars(shape.segments, tell);
  const { anchors, parts, closed = false, taut = false } = shape.over;
  const bodies: ISurfaceGapBody[] = parts.flatMap((id, i) => {
    const placed: IModelPlacement | undefined = part(id, i);
    return placed ? wrapSupport(placed) : [];
  });
  const around: ReturnType<typeof prepareWrapSurroundings> = prepareWrapSurroundings(bodies);
  const ends: IStrapEnd[] = [];
  for (const [i, at] of anchors.entries()) {
    const placed: IAutoMovieTransform | undefined = anchor(at, i);
    if (!placed) continue;
    const end: ReturnType<typeof restOnSupport> = restOnSupport(
      placed.translation,
      around,
      radius,
      tolerance,
    );
    if (end.depth > 0)
      tell(
        "missed",
        "over",
        `The centre at anchor ${i} remains ${end.depth} m too near a support after placement.`,
        end.depth,
        i,
      );
    const last: IStrapEnd | undefined = ends.at(-1);
    if (last && distance(last.point, end.point) <= tolerance)
      tell("duplicate", "over", `Place ${i} is where the one before it is, and is passed once.`, i);
    else ends.push(end);
  }
  if (
    closed &&
    ends.length > 2 &&
    distance(ends[0]!.point, ends.at(-1)!.point) <= tolerance
  )
    ends.pop();
  if (ends.length < 2)
    throw new RangeError("A strap over parts passes two places at least");
  if (closed && ends.length === 2)
    tell("undecided", "over", "Two places do not say by which way a closed strap comes back. It comes back as it went.", 2);
  const ways: IAutoMovieVector3[][] = (closed ? [...ends, ends[0]!] : ends).slice(1).map(
    (to, i) =>
      startOver(ends[i]!, to, around, radius, tolerance, () =>
        tell(
          "undecided",
          "over",
          `Both ways round the parts are as short from place ${i} to the next. A place between them decides.`,
          i,
        ),
      ),
  );

  let strings: ITautString[] | null = null;
  if (taut) {
    const way: IAutoMovieVector3[] = ways.flatMap((one, i) =>
      i === 0 ? one : one.slice(1),
    );
    if (closed) way.pop();
    const string: ITautString = tautString(
      way,
      closed,
      Math.min(PLACED, Math.max(closed ? 3 : 1, wanted)),
      around,
      radius,
      tolerance,
    );
    // A loop round anything is wider than its own room on both sides.
    if (
      closed &&
      string.points.every((point) => distance(point, string.points[0]!) < radius)
    )
      tell("missed", "over", "A closed strap that is drawn tight slips off these parts. It is held at each of its places.", null);
    else strings = [string];
  }
  if (!strings) {
    const held: number = Math.min(Math.max(PLACED, ways.length), wanted);
    const trialStrings: readonly (ITautString | null)[] = ways.length === 1
      ? [null]
      : ways.map((way) => tautString(way, false, TRIAL, around, radius, tolerance));
    const trials: readonly (readonly IAutoMovieVector3[])[] = ways.length === 1
      ? ways
      : trialStrings.map((trial) => trial!.points);
    const counts: number[] = shareBars(
      trials.map((way) => runLength(way, false)),
      held,
    );
    strings = trials.map((way, i) =>
      counts[i] === TRIAL && trialStrings[i] !== null
        ? trialStrings[i]!
        : tautString(way, false, counts[i]!, around, radius, tolerance),
    );
  }

  const drift: number = Math.max(...strings.map((one) => one.drift));
  if (drift > 0)
    tell("missed", "over", `The strap is up to ${drift} m from its tightest way.`, drift);
  const depth: number = Math.max(...strings.map((one) => one.depth));
  if (depth > 0)
    tell("missed", "over", `The strap has no room between the parts and lies up to ${depth} m too near to one.`, depth);

  const loop: boolean = strings.length === 1 && closed;
  const points: IAutoMovieVector3[] = strings.flatMap((one, i) =>
    i === 0 ? [...one.points] : one.points.slice(1),
  );
  if (loop) points.push(points[0]!);
  const placed = splitBars(
    points,
    outOfSupport(
      strings.flatMap((one) => one.touches),
      ends[0]!.out,
    ),
    wanted,
  );
  const bars: IModelForm[] = placed.marks.map((out, i) =>
    strapBar(shape, placed.points[i]!, placed.points[i + 1]!, out),
  );
  if (bars.length > wanted)
    tell("range", "segments", `This strap has ${bars.length} bars at least and is drawn in as many.`, wanted);
  if ("width" in shape) {
    const edge: number = strapDepth(
      bars,
      shape.width,
      shape.thickness,
      bodies,
      gap,
      around.index,
    );
    if (edge > tolerance)
      tell("missed", "width", `The parts are hollow across the strap, and its edges lie up to ${edge} m too near to them.`, edge);
  }
  return bars;
}

/** Metres to which a contact at rest is found (`contact` in the skill of `physics`), and a tenth of a thin strap. */
const REST: number = 0.001;

/** Bars that are placed. Round a full turn so many lie within 0.0001 of the radius, and more are cut from them. */
const PLACED: number = 256;

/** Bars of a stretch while only its length is asked. */
const TRIAL: number = 16;
