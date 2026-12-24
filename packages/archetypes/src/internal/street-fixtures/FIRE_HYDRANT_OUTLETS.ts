import type { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import type { IFireHydrantOutlet } from "./IFireHydrantOutlet";

const hose = {
  axis: "x",
  bore: "hoseBore",
  reach: "hoseReach",
  reason: "The hose nozzles reach out of the barrel.",
} as const;

/** Each outlet a hydrant may have. */
export const FIRE_HYDRANT_OUTLETS: Readonly<
  Record<AutoMovieArchetypeFireHydrant.Outlet, Readonly<IFireHydrantOutlet>>
> = {
  pumper: {
    part: "pumper",
    axis: "z",
    sign: 1,
    bore: "pumperBore",
    reach: "pumperReach",
    reason: "The pumper nozzle reaches out of the barrel.",
  },
  hoseLeft: { ...hose, part: "hose-left", sign: 1 },
  hoseRight: { ...hose, part: "hose-right", sign: -1 },
};
