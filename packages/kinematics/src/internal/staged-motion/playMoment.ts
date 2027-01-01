import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlacedBody } from "./IPlacedBody";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import type { ISection } from "./ISection";
import { evaluateGroups } from "./evaluateGroups";
import { groupCurves } from "./groupCurves";
import { locatePiece } from "./locatePiece";
import { momentWithin } from "./momentWithin";
import { placeRoot } from "./placeRoot";

/**
 * Place every computed body at one second and side within the motion, a holder before what it holds.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): stateless time-indexed pose sampling.
 */
export function playMoment(
  playback: IPlayback,
  asked: number,
  facing: AutoMovieCompilerSide,
  rated: boolean,
  cursor?: Int32Array,
  firstOf?: (body: number) => number,
): IPlayedMoment {
  const { motion, still, curves, begins, scratch } = playback;
  const { second, side } = momentWithin(motion.interval, asked, facing);
  const index: number = locatePiece(
    begins,
    begins.length,
    second,
    side,
  );
  const section: ISection = playback.sections[index]!;
  const active = playback.active?.[index] ?? playback;
  const outgoing = facing === "right";
  const terminal = second > active.firstTerminal || (second === active.firstTerminal && outgoing);
  let applied = 0;
  const slot: number = scratch.depth++;
  try {
    scratch.values[slot] ??= still.slice();
    const values: Float64Array = scratch.values[slot];
    let rates: Float64Array | null = null;
    if (rated) {
      let r: Float64Array | undefined = scratch.rates[slot];
      if (r === undefined) {
        r = new Float64Array(still.length);
        scratch.rates[slot] = r;
      } else if (playback.selectedPieces) {
        // A held piece can be constant where the previous one was moving.
        r.fill(0);
      }
      rates = r;
    }
    const groups = playback.selectedPieces
      ? groupCurves(motion.curves, curves, values, { second, side })
      : active.groups;
    evaluateGroups(groups, second, side, values, rates, cursor);
    // Existence and ordinary rates keep the inward side at the motion end.
    // Only a curve with an explicit final value can change there.
    if (terminal)
      for (const cut of active.terminals) {
        const at = cut.second;
        if (second < at || (second === at && !outgoing)) {
          if (playback.singleMoment) continue;
          break;
        }
        values.set(cut.values, cut.slot);
        ++applied;
        rates?.fill(0, cut.slot, cut.slot + cut.width);
      }

    const bodies: Map<number, IPlacedBody> = new Map();
    for (let o: number = 0; o < section.order.length; ++o) {
      const number: number = section.order[o]!;
      const placementIndex: number = section.placements[number]!;
      if (placementIndex < 0) continue;
      const body: IAutoMovieStagedBody = motion.bodies[number]!;
      const placement: IAutoMovieStagedPlacement = body.placements[placementIndex]!;
      // Only this reading of a held frame sees a declared start. A nested frame
      // reads the original curves at its own second.
      const start = body.start && firstOf?.(number) === second
        ? body.start
        : undefined;
      const slots: Int32Array = playback.coordinates[number]!;
      const coordCount: number = slots.length;
      const read: Float64Array = new Float64Array(coordCount);
      const readRates: Float64Array | null = rates
        ? new Float64Array(coordCount)
        : null;
      for (let i: number = 0; i < coordCount; ++i) {
        const s: number = slots[i]!;
        read[i] = start ? (start.values[i] ?? body.still[i])! : values[s]!;
        if (!start && readRates !== null) readRates[i] = rates![s]!;
      }
      const whole: IPlayback["wholes"][number] = playback.wholes[number]!;
      // Each body owns both arrays for this reading. Extend the followers
      // in place, keeping the completed values separate from their rates.
      const own: Float64Array = whole ? whole.values(read, read) : read;
      const ownRates: Float64Array | null = whole && readRates
        ? whole.rates(own, readRates, readRates)
        : readRates;
      const root = start
        ? declaredRoot(start.root, rated)
        : placeRoot(
            values,
            rates,
            curves[placement.place]!,
            curves[placement.attitude]!,
            placement.type === "held"
              ? { ...bodies.get(placement.body)!.links, link: placement.link }
              : null,
          );
      const sectionParted = section.parted[number]!;
      const parted = sectionParted.length === 0
        ? null
        : sectionParted.map(({ link, place, attitude }) => {
            const { root: frame, velocity } = placeRoot(
              values,
              rates,
              curves[place]!,
              curves[attitude]!,
              null,
            );
            return { link, frame, velocity };
          });
      const masses: IPlayback["masses"][number] = playback.masses[number]!;
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        ...(masses && { masses }),
        rig: body.rig,
        want: rated ? playback.wantsRated[number]! : playback.wantsPlain[number]!,
        pose: {
          body: number,
          ...root,
          values: own,
          rates: ownRates,
          ...(parted !== null && { parted }),
        },
      });
      if (!swept.success)
        throw new Error(swept.errors[0]?.reason ?? `The links of ${body.id} were not placed.`);
      bodies.set(number, { links: swept.value, values: own, rates: ownRates });
    }
    // A hold reads the old pose of a body already here. Only a body
    // entering now needs the other side, including its declared start.
    if (firstOf && side === "left" && second < motion.interval.end) {
      let entered: IPlayedMoment | undefined;
      for (let i = 0; i < playback.asked.length; ++i) {
        if (!playback.asked[i] || firstOf(i) !== second) continue;
        entered ??=
          playMoment(playback, second, "right", rated, undefined, firstOf);
        const body = entered.bodies.get(i);
        if (body) bodies.set(i, { ...body, entered: entered.section });
      }
    }
    return { second, side, section, bodies };
  } finally {
    --scratch.depth;
    // A terminal can overwrite a constant. Restore it on this read so
    // earlier seeks need no reset, even when the active holders change.
    if (applied && !playback.singleMoment) {
      const values = scratch.values[slot]!;
      for (let index = 0; index < applied; ++index) {
        const cut = active.terminals[index]!;
        for (let i = 0; i < cut.width; ++i)
          values[cut.slot + i] = still[cut.slot + i]!;
      }
    }
  }
}

/** Apply the same normalization as for a constant placement curve. */
function declaredRoot(
  { position, rotation }: NonNullable<IAutoMovieStagedBody["start"]>["root"],
  rated: boolean,
): ReturnType<typeof placeRoot> {
  return placeRoot(
    Float64Array.of(
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ),
    rated ? new Float64Array(7) : null,
    0,
    3,
    null,
  );
}
