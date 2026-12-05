import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { IAutoMovieHumanDeltoidCap, IAutoMovieHumanShoulderRing, IAutoMovieHumanTrunkSection, IAutoMovieHumanTrunkSolve } from "@automovie/interface";
import { HUMAN_SHOULDER_RING_MINIMUM_RX } from "./HUMAN_SHOULDER_RING_MINIMUM_RX";
import { humanArmRootArcCreate } from "../arm-root-arc/humanArmRootArcCreate";
import { humanArmRootOvalAt } from "../arm-root-oval/humanArmRootOvalAt";
import { humanArmRootOvalOutline } from "../arm-root-oval/humanArmRootOvalOutline";
import { humanShoulderGirdleSection } from "../shoulder-girdle/humanShoulderGirdleSection";
import { humanTrunkRingControls } from "../../trunk/trunk-ring/humanTrunkRingControls";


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
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (y: number): number[] => {
    const s: IAutoMovieHumanTrunkSection = humanShoulderGirdleSection(
      input,
      y,
    );
    if (y >= input.line.from) return humanTrunkRingControls(s);

    // Below the shoulder point the arm's ellipse and the outline's extreme
    // set the arc; an ellipse too small to keep an arc leaves the torso's own ring.
    const oval: IAutoMovieHumanDeltoidCap.IOval | null =
      humanArmRootOvalAt(input.oval, y);
    if (oval === null) return humanTrunkRingControls(s);
    const outline: IAutoMovieHumanTrunkSolve.IJet =
      humanArmRootOvalOutline(input.oval, y);
    const kept: IAutoMovieHumanDeltoidCap.IOval = {
      ...oval,
      rx: Math.max(oval.rx, HUMAN_SHOULDER_RING_MINIMUM_RX),
    };

    // The torso's folds hold the arc at the vault and let it go as the arm merges.
    const torso: number = 1 - smooth((y - input.axilla) / span);

    return humanTrunkRingControls(
      s,
      humanArmRootArcCreate(s, kept, outline.value, torso),
    );
  };
}
