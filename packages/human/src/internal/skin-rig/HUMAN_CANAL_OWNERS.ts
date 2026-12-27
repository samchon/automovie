import type { IHumanSurfacePart } from "./IHumanSurfacePart";
import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/** Owners of the skin inside a nostril or an ear, which no light reaches. */
export const HUMAN_CANAL_OWNERS: ReadonlySet<string> =
  pickHumanSurfaceOwners(
    ({ opening }: IHumanSurfacePart): boolean => opening === "nose" || opening === "ear",
  );
