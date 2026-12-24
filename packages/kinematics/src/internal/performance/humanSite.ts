import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieCompilerModel as Model,
} from "@automovie/interface";

const sockets: ReadonlySet<string> = new Set([
  "gripLeft", "gripRight", "fistLeft", "fistRight", "palmLeft", "palmRight",
  "soleLeft", "soleRight", "heelLeft", "heelRight", "toeLeft", "toeRight",
  "ballLeft", "ballRight", "instepLeft", "instepRight", "seat", "back",
] satisfies AutoMovieHumanoidSocket[]);

/** Return whether a site name identifies a humanoid socket, fingertip or surface region. */
export function humanSite(name: string): name is Model.IHumanoidSite["site"] {
  return terminal.test(name) || name === "palmBearingLeft" || name === "palmBearingRight" ||
    name === "thighInnerLeft" || name === "thighInnerRight" || sockets.has(name) || Object.hasOwn(K.HUMANOID_SURFACE_REGION_TABLE, name);
}

const terminal = /^(?:thumb|index|middle|ring|little)(?:Tip|Pad)(?:Left|Right)$/;
