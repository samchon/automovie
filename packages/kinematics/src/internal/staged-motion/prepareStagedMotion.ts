import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IPlayback } from "./IPlayback";
import { cutSections } from "./cutSections";
import { groupCurves } from "./groupCurves";
import { isWhole } from "./isWhole";
import type { momentWithin } from "./momentWithin";
import { spanLoose } from "./spanLoose";

/**
 * Bring a sound motion into the order in which it is read.
 *
 * Everything that changes is known beforehand, so a reading only searches: once for the
 * section and once in each list of times.
 *
 * @param asked Which bodies the answer holds, by number. Their holders are computed too.
 * @param wants What is read of a body, by its number. Where it names links, only the curves
 *   on the way to them are read, and the links that hold others must be named. Absent, the
 *   whole body is read.
 * @param demand One moment, held frames with their startup checks, or any moment.
 */
export function prepareStagedMotion(
  motion: IAutoMovieStagedMotion,
  asked: readonly boolean[],
  wants: ReadonlyMap<number, AutoMovieKinematicsTreeSweep.IWant> = new Map(),
  demand: ReturnType<typeof momentWithin> | "held" | null = null,
): IPlayback {
  const only = demand === "held" ? null : demand;
  const computed: boolean[] = [...asked];
  if (!only) {
    const open = asked.flatMap((one, number) => one ? [number] : []);
    for (const number of open)
      for (const placement of motion.bodies[number]!.placements)
        if (placement.type === "held" && !computed[placement.body]) {
          computed[placement.body] = true;
          open.push(placement.body);
        }
  }
  const cuts = cutSections(
    motion,
    computed,
    computed.some((one, i) => one && !asked[i]) ? asked : null,
    only,
  );
  const here = only ? cuts.sections[0]! : null;
  if (here) {
    computed.fill(false);
    for (const index of here.order) computed[index] = true;
  }

  const curves: Int32Array = new Int32Array(motion.curves.length).fill(-1);
  const terminals: IPlayback["terminals"][number][] = [];
  let firstTerminal = Infinity;
  let size: number = 0;
  const lay = (curve: number): number => {
    if (curves[curve]! < 0) {
      curves[curve] = size;
      const { width, times, terminal, repeats } = motion.curves[curve]!;
      if (terminal) {
        const pass = (repeats?.count ?? 1) - 1;
        const second = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, times.length - 1, pass);
        firstTerminal = Math.min(firstTerminal, second);
        terminals.push({
          second,
          slot: size,
          values: repeats ? terminal.map((value, i) => value + pass * repeats.rise[i]!) : terminal,
        });
      }
      size += width;
    }
    return curves[curve]!;
  };
  const wholes: IPlayback["wholes"] = motion.bodies.map(({ rig }, number) => {
    if (!computed[number] || !isWhole(rig)) return null;
    const { links, mass } = wants.get(number) ?? {};
    return !links || mass || links.some((link) => link >= rig.whole!.first.link)
      ? AutoMovieGeometryRigPoseOperations.prepareWholeRig(rig)
      : null;
  });
  const numbers: [slot: number, value: number][] = [];
  const coordinates: readonly (Int32Array | null)[] = motion.bodies.map(
    (body, number) => {
      if (!computed[number]) return null;
      const roots = here
        ? [body.placements[here.placements[number]!]!, ...here.parted[number]!]
        : [...body.placements, ...(body.parted ?? [])];
      for (const root of roots) {
        lay(root.place);
        lay(root.attitude);
      }
      const read: Uint8Array | null = readCoordinates(
        body.rig,
        wants.get(number),
        wholes[number]!,
      );
      return body.coordinates.map((curve, index) => {
        if (curve >= 0 && (!read || read[index])) return lay(curve);
        numbers.push([size, curve >= 0 ? Number.NaN : body.still[index]!]);
        size += 1;
        return size - 1;
      });
    },
  );
  const still: Float64Array = new Float64Array(size);
  for (const [slot, value] of numbers) still[slot] = value;
  const groups: IPlayback["groups"] = demand === "held" ? [] : groupCurves(
    motion.curves,
    curves,
    still,
    only,
  );
  const weighed: readonly (ReturnType<typeof weighLinks> | null)[] = motion.bodies.map((
    { rig },
    number,
  ) =>
    (computed[number] && wants.get(number)?.mass ? weighLinks(rig) : null));
  return {
    motion,
    asked,
    groups,
    ...(demand === "held" && { selectedPieces: true }),
    firstTerminal,
    terminals,
    still,
    curves,
    coordinates,
    wholes,
    masses: weighed.map((one) => one && one.masses),
    findings: weighed.flatMap((one) => one?.findings ?? []),
    wants: motion.bodies.map((_, number) => wants.get(number) ?? {}),
    loose: motion.bodies.map((body, number) => (asked[number]
      ? spanLoose(body)
      : [])),
    ...cuts,
    scratch: { depth: 0, values: [], rates: [] },
  };
}

/**
 * Which coordinates lie on the way from the root to the wanted links or lead one that does, or
 * `null` for all.
 */
function readCoordinates(
  { links, coordinates }: IAutoMovieResolvedRig,
  want: AutoMovieKinematicsTreeSweep.IWant | undefined,
  whole: IPlayback["wholes"][number],
): Uint8Array | null {
  if (!want?.links || want.mass) return null;
  const read: Uint8Array = new Uint8Array(coordinates.length);
  for (const leader of whole?.leaders ?? []) read[leader] = 1;
  for (const asked of want.links)
    for (let link: number = asked; link >= 0; link = links[link]!.parent) {
      const { first, count } = links[link]!;
      if (count > 0) read.fill(1, first, first + count);
    }
  return read;
}
