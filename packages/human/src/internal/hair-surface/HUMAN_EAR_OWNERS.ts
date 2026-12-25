import { pickHumanSurfaceOwners } from "../skin-rig/pickHumanSurfaceOwners";

/** Ear surfaces of a head: the auricle and the walls of its hollow. */
export const HUMAN_EAR_OWNERS: ReadonlySet<string> =
  pickHumanSurfaceOwners(({ region }) => region === "ear");
