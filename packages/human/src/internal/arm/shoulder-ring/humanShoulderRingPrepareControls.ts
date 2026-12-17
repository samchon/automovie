import { AutoMovieCoreEnvelope } from "@automovie/core";
import type {
  IAutoMovieHumanDeltoidCap,
  IAutoMovieHumanShoulderRing,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkRingControls } from "../../trunk/trunk-ring/humanTrunkRingControls";
import { humanArmRootArcCreate } from "../arm-root-arc/humanArmRootArcCreate";
import type { IHumanArmRootCut } from "../arm-root-oval/IHumanArmRootCut";
import { humanArmRootCut } from "../arm-root-oval/humanArmRootCut";
import { humanArmRootOvalAt } from "../arm-root-oval/humanArmRootOvalAt";
import { humanShoulderGirdleSection } from "../shoulder-girdle/humanShoulderGirdleSection";

/**
 * The ring's controls at a height, from the axilla vault up: at the vault
 * the arm's arc leaves the torso at the full crease.
 *
 * @param input What the ring reads.
 * @returns The 256-control section at a height in millimetres.
 */
export function humanShoulderRingPrepareControls(
  input: IAutoMovieHumanShoulderRing.IInput,
): (y: number) => number[] {
  const merged: number = input.oval.glenohumeral[1];
  const span: number = merged - input.axilla;
  const cut: IHumanArmRootCut = humanArmRootCut(input.oval.humerus);
  const smooth: (ratio: number) => number =
    AutoMovieCoreEnvelope.prepareSmooth();
  return (y: number): number[] => {
    const s: IAutoMovieHumanTrunkSection = humanShoulderGirdleSection(input, y);
    if (y >= input.line.from) return humanTrunkRingControls(s);

    const oval: IAutoMovieHumanDeltoidCap.IOval | null =
      humanArmRootOvalAt(input.oval, y, cut);
    if (oval === null) return humanTrunkRingControls(s);

    // The torso's folds hold the arc at the vault and let it go as the arm merges.
    const torso: number = 1 - smooth((y - input.axilla) / span);

    return humanTrunkRingControls(
      s,
      humanArmRootArcCreate(s, oval, oval.z + oval.rz, torso),
    );
  };
}
