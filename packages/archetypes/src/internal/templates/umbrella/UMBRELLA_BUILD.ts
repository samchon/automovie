import type { AutoMovieArchetypeUmbrella } from "../../../templates/props/household/AutoMovieArchetypeUmbrella";
import { UMBRELLA_HANDLE } from "./UMBRELLA_HANDLE";
import { UMBRELLA_SHAFT } from "./UMBRELLA_SHAFT";
import { AutoMovieArchetypeUmbrellaRunner } from "../../../templates/props/household/AutoMovieArchetypeUmbrellaRunner";

export const UMBRELLA_BUILD: Readonly<AutoMovieArchetypeUmbrella.IBuild> = {
  handle: UMBRELLA_HANDLE,
  shaftRadius: UMBRELLA_SHAFT,
  ferrule: 0.03,
  ferruleRadius: 0.004,
  runner: 0.03,
  runnerRadius: 0.012,
  ribs: AutoMovieArchetypeUmbrellaRunner.RIBS,
  ribThickness: 0.004,
  opening: AutoMovieArchetypeUmbrellaRunner.OPEN,
  stretcherAt: AutoMovieArchetypeUmbrellaRunner.STRETCHER_AT,
  stretcher: AutoMovieArchetypeUmbrellaRunner.STRETCHER,
  stretcherRadius: 0.0015,
};
