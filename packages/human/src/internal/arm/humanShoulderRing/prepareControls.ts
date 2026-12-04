import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { IAutoMovieHumanDeltoidCap, IAutoMovieHumanShoulderRing, IAutoMovieHumanTrunkSection, IAutoMovieHumanTrunkSolve } from "@automovie/interface";
import { AutoMovieHumanArmRootArc } from "../../../generation/AutoMovieHumanArmRootArc";
import { AutoMovieHumanArmRootOval } from "../../../generation/AutoMovieHumanArmRootOval";
import { AutoMovieHumanShoulderGirdle } from "../../../generation/AutoMovieHumanShoulderGirdle";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { MINIMUM_RX } from "./MINIMUM_RX";

export function prepareControls(
  input: IAutoMovieHumanShoulderRing.IInput,
): (y: number) => number[] {
  const merged: number = input.oval.glenohumeral[1];
  const span: number = merged - input.axilla;
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (y: number): number[] => {
    const s: IAutoMovieHumanTrunkSection = AutoMovieHumanShoulderGirdle.section(
      input,
      y,
    );
    if (y >= input.line.from) return AutoMovieHumanTrunkRing.controls(s);

    // Below the shoulder point the arm's ellipse and the outline's extreme
    // set the arc; an ellipse too small to keep an arc leaves the torso's own ring.
    const oval: IAutoMovieHumanDeltoidCap.IOval | null =
      AutoMovieHumanArmRootOval.at(input.oval, y);
    if (oval === null) return AutoMovieHumanTrunkRing.controls(s);
    const outline: IAutoMovieHumanTrunkSolve.IJet =
      AutoMovieHumanArmRootOval.outline(input.oval, y);
    const kept: IAutoMovieHumanDeltoidCap.IOval = {
      ...oval,
      rx: Math.max(oval.rx, MINIMUM_RX),
    };

    // The torso's folds hold the arc at the vault and let it go as the arm merges.
    const torso: number = 1 - smooth((y - input.axilla) / span);

    return AutoMovieHumanTrunkRing.controls(
      s,
      AutoMovieHumanArmRootArc.create(s, kept, outline.value, torso),
    );
  };
}
