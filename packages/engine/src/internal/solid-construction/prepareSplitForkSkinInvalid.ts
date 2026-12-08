import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

export function prepareSplitForkSkinInvalid(reason: string): never {
  throw new AutoMovieEngineLoftAdmissionError(
    "The split fork chart " + reason + ".",
  );
}
