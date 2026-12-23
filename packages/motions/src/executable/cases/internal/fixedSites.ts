import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { toolCaseContact } from "./toolCaseContact";

/** Places of a case that stand still in the world and take no force, such as a mark or a pot. */
export function fixedSites(
  id: string,
  at: IAutoMovieVector3,
  contacts: readonly IAutoMovieAffordance[],
): IAutoMovieMotionPerformance.IProp {
  const location = here();
  return {
    id,
    location,
    frame: { position: at, rotation: AutoMovieGeometryQuaternion.identity() },
    points: {},
    fixed: true,
    subject: {
      type: "supplied-model",
      id,
      location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id,
            bones: [{ bone: id, parent: null, joint: { type: "fixed" }, rest: AutoMovieGeometryTransform.identity() }],
          },
          bodies: [],
          slots: [],
          effectors: [],
          sites: contacts.map((affordance) => ({ id: affordance.id, link: id, affordance })),
        },
      },
    },
  };
}

export namespace fixedSites {
  /** One place, read as the site `at` of the prop. It faces up. */
  export function mark(id: string, at: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
    return fixedSites(id, at, [
      toolCaseContact("at", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }),
    ]);
  }
}
