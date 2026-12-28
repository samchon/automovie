import type { IStagePeriodGunBuild } from "./IStagePeriodGunBuild";

/** The measures of the build that a part reads. It weighs by matter, so it takes no density. */
export type IStagePeriodGunPartBuild = Readonly<Omit<IStagePeriodGunBuild, "density">>;
