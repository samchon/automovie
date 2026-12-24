import type { IAutoMovieStagedLoose } from "@automovie/interface";

/** What a change of a loose part states about its points: how many there are, where each comes from and which belong together. */
export type ILooseBlock = Pick<IAutoMovieStagedLoose, "points" | "from" | "cells">;
