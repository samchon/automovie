import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreRigidTransform,
  type IAutoMovieCoreMotionChainHinges,
  type IAutoMovieCoreMotionChainWave,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionTravelWave,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

type Wave = IAutoMovieCoreMotionChainHinges<string>["wave"];

/**
 * Run a body wave along a chain of links.
 *
 * `AutoMovieCoreMotionChain.wave` carries the growing transverse wave of a
 * swimmer and the serpenoid curve of a snake (Hirose and Yamada 2009,
 * DOI 10.1109/MRA.2009.932130, eq. 8). On hinges the rig plays it
 * (`AutoMovieCoreMotionChain.hinges`), and without them every link is a part.
 *
 * @param travel The wave.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @param entity The moved entity; none for a wave without a rig.
 * @param root The root's motion, which places the chain's head.
 * @returns The hinges' moves with the root's turn, or one part for each link, or
 *   the finding of the wave or a hinge that cannot play it.
 */
export function prepareWaveTravel(
  travel: IAutoMovieMotionTravelWave,
  path: string,
  rig: IMovementRig,
  entity: IAutoMovieEntity<string> | undefined,
  root: IMovementRoot,
): MovementResult<IMovementTravel> {
  const { links, hinges, plane, shape, wavelength, frequency, phase }: IAutoMovieMotionTravelWave =
    travel;
  const base: IAutoMovieCoreMotionChainWave.IBase = {
    links,
    wavelength,
    frequency,
    ...(phase === undefined ? {} : { phase }),
  };
  const wave: Wave =
    shape.type === "serpenoid"
      ? { ...base, plane, ...shape }
      : {
          ...base,
          plane,
          type: "transverse",
          amplitude: prepareEnvelope(links, shape.amplitudes),
        };
  if (hinges === undefined || entity === undefined) {
    const prepared: ReturnType<typeof AutoMovieCoreMotionChain.wave> =
      locateMovementFindings(AutoMovieCoreMotionChain.wave(wave), path, rig.location);
    if (!prepared.success) return prepared;
    const { at }: IAutoMovieCoreMotionChainWave.IPrepared = prepared.value;
    return {
      ...prepared,
      value: {
        parts: links.map(
          (_length, i) =>
            (t: number): IAutoMovieRigidTransform =>
              AutoMovieCoreRigidTransform.prepareCompose(root.at(t))(at(t)[i]!),
        ),
      },
    };
  }
  const prepared: ReturnType<typeof AutoMovieCoreMotionChain.hinges<string>> =
    locateMovementFindings(
      AutoMovieCoreMotionChain.hinges({ rig: entity.rig, hinges, wave }),
      path,
      rig.location,
    );
  if (!prepared.success) return prepared;
  const { at, travels }: IAutoMovieCoreMotionChainHinges.IPrepared<string> =
    prepared.value;
  return {
    ...prepared,
    value: {
      lead: (t: number): IAutoMovieRigidTransform => at(t).root,
      moves: hinges.map((link, i): IMovementMove => {
        const turn = (t: number): number => at(t).travels[link]!;
        const { minimum, maximum }: (typeof travels)[number] = travels[i]!;
        return {
          link,
          path: `${path}.hinges[${i}]`,
          start: -Infinity,
          end: Infinity,
          settled: Infinity,
          at: turn,
          reach: prepareMovementReach.within(turn, { min: minimum, max: maximum }),
        };
      }),
    },
  };
}

/** Read an amplitude between the stations that state one. */
function prepareEnvelope(
  links: readonly number[],
  amplitudes: readonly number[],
): (distance: number) => number {
  const stations: number[] = [0];
  for (const length of links) stations.push(stations[stations.length - 1]! + length);
  return (distance: number): number => {
    let i: number = 1;
    while (i < stations.length - 1 && stations[i]! < distance) ++i;
    const from: number = stations[i - 1]!;
    const share: number = (distance - from) / (stations[i]! - from);
    return amplitudes[i - 1]! * (1 - share) + amplitudes[i]! * share;
  };
}
