import { AutoMovieHumanHandDigitChain } from "../../generation/AutoMovieHumanHandDigitChain";
import { AutoMovieHumanHandEvents } from "../../generation/AutoMovieHumanHandEvents";
import { AutoMovieHumanHandFingers } from "../../generation/AutoMovieHumanHandFingers";
import { AutoMovieHumanHandMap } from "../../generation/AutoMovieHumanHandMap";
import { AutoMovieHumanHandPalm } from "../../generation/AutoMovieHumanHandPalm";
import { AutoMovieHumanHandSolve } from "../../generation/AutoMovieHumanHandSolve";

export namespace AutoMovieHumanHandSkinTargetsData {
  export const { handPoint }: typeof AutoMovieHumanHandMap = AutoMovieHumanHandMap;

  export const { digitsOf }: typeof AutoMovieHumanHandFingers =
    AutoMovieHumanHandFingers;

  export const { palmOf }: typeof AutoMovieHumanHandPalm = AutoMovieHumanHandPalm;

  export const { fingerOf }: typeof AutoMovieHumanHandDigitChain =
    AutoMovieHumanHandDigitChain;

  export const { events }: typeof AutoMovieHumanHandEvents = AutoMovieHumanHandEvents;

  export const { solve }: typeof AutoMovieHumanHandSolve = AutoMovieHumanHandSolve;
}
