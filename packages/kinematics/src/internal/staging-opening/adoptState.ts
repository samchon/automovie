import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagedState,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import { sameRigStructure } from "./sameRigStructure";

const { matchRigs, pickRows, prepareWholeRig } = AutoMovieGeometryRigPoseOperations;

/**
 * Write the bodies of an earlier state in the numbers of the rigs that go on from it.
 *
 * Two stagings of one body can have left other links out of its rig, because each keeps those that
 * it names. The body is the same, and what one of them has less follows from the rest. Such a body
 * gets the rig that goes on. The numbers of links in `held` and in the relations stay those
 * of the earlier rigs, because a start is read in the world.
 *
 * @param rigs The admitted rig of each body by its id.
 * @returns The same state when every rig has the numbers of the earlier one or is another body's.
 */
export function adoptState(
  state: IAutoMovieStagedState | null,
  rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>,
): IAutoMovieStagedState | null {
  if (state === null) return null;
  let bodies: IAutoMovieStagedState.IBody[] | undefined;
  for (let index = 0; index < state.bodies.length; ++index) {
    const body = state.bodies[index]!;
    const rig: IAutoMovieResolvedRig | null | undefined = rigs[body.id];
    if (
      !rig ||
      body.partial ||
      body.sample.type !== "present" ||
      rig.digest === body.rig.digest ||
      !sameRigStructure(rig, body.rig)
    ) {
      if (bodies) bodies.push(body);
      continue;
    }
    bodies ??= state.bodies.slice(0, index);
    bodies.push({ ...body, rig, sample: renumber(body.rig, body.sample, rig) });
  }
  return bodies ? { ...state, bodies } : state;
}

function renumber(
  before: IAutoMovieResolvedRig,
  sample: IAutoMovieStagedSamplePresent,
  after: IAutoMovieResolvedRig,
): IAutoMovieStagedSamplePresent {
  const whole: AutoMovieGeometryRigPoseOperations.IWholeRig = prepareWholeRig(
    before,
  );
  const { rig } = whole;
  const { values, frames } = whole.read(sample);
  const rates: Float64Array | null = sample.rates &&
    whole.rates(values, sample.rates);
  const { links, coordinates } = matchRigs(rig, after);
  const mapped = new Map<number, number>();
  if (sample.parted?.length) links.forEach((link, index) => {
    if (!mapped.has(link)) mapped.set(link, index);
  });
  const linkOf = (link: number): number => mapped.get(link) ?? -1;
  const couplings = new Map<string, number>();
  if (sample.opened?.length) after.rig.couplings?.forEach(({ id }, i) => couplings.set(id, i));
  const couplingOf = (coupling: number): number => couplings.get(before.rig.couplings![coupling]!.id) ?? -1;
  const remembered = sample.ties && new Map(sample.ties.map((state, index) =>
    [before.rig.couplings![index]!.id, state]));
  return {
    ...sample,
    ...(remembered && {
      ties: (after.rig.couplings ?? []).map(({ id }) =>
        remembered.get(id) ?? { engaged: true, at: 0, caught: null }),
    }),
    values: pickRows(values, coordinates, 1),
    rates: rates && pickRows(rates, coordinates, 1),
    frames: pickRows(frames, links, 7),
    velocities: sample.velocities && pickRows(speedsOf(sample.velocities), links, 6),
    ...(sample.parted && { parted: sample.parted.map(linkOf) }),
    ...(sample.opened && { opened: sample.opened.map(couplingOf) }),
  };

  /** The velocity of every link, where those that were left out ride on the others. */
  function speedsOf(known: Float64Array): Float64Array {
    if (known.length === 6 * rig.links.length) return known;
    const all: Float64Array = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      want: { velocities: true },
      pose: {
        body: 0,
        root: frameOfLink(frames, 0),
        values,
        velocity: velocityOfLink(known, 0),
        rates,
        ...(sample.parted && {
          parted: sample.parted.map((link) => ({
            link, frame: frameOfLink(frames, link), velocity: velocityOfLink(known, link),
          })),
        }),
      },
    }).value!.velocities!;
    all.set(known);
    return all;
  }
}
