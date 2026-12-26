import type {
  IAutoMovieMotionInterval,
  IAutoMovieRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { drawChain } from "./drawChain";
import { playStated } from "./playStated";
import { TRIAL_ORIGIN } from "./trial/TRIAL_ORIGIN";

/** An 8 kg base with a 2 kg load one metre aside, detached at a massless joint at 0.5 s. */
export function partedLoad(): IMeasureContext {
  function point(mass: number, x: number): IAutoMovieRigMass {
    return {
      mass, centre: { x, y: 0, z: 0 }, moments: TRIAL_ORIGIN.position, products: TRIAL_ORIGIN.position,
    };
  }
  function patch(id: string, bottom: boolean): IAutoMovieRig {
    return {
      type: "rig", id, materials: [{ id: "steel", friction: 0.6 }],
      links: [{ id: "base", solids: [], mass: point(8, 0) }],
      sites: [{
        id: "face", material: "steel",
        on: {
          type: "link", id: "base",
          frame: bottom ? { ...TRIAL_ORIGIN, rotation: { x: 1, y: 0, z: 0, w: 0 } } : TRIAL_ORIGIN,
        },
        surface: {
          type: "patch",
          outline: [{ x: -0.5, z: -0.5 }, { x: 0.5, z: -0.5 }, { x: 0.5, z: 0.5 }, { x: -0.5, z: 0.5 }],
        },
      }],
    };
  }
  const chain: IAutoMovieRig = drawChain("arm", [{ length: 0.25 }, { length: 0.5 }]);
  const crate: IAutoMovieRig = {
    ...patch("crate", true), joints: chain.joints,
    links: chain.links.map((link: IAutoMovieRigLink, i: number): IAutoMovieRigLink => ({
      ...link, mass: [point(8, 0), point(0, 0), point(2, 1)][i]!,
    })),
  };
  const played: playStated.IPlayed = playStated({
    end: 1,
    bodies: [{ id: "floor", rig: patch("floor", false), fixed: true }, { id: "crate", rig: crate }],
    statements: [{
      type: "relation", id: "rest", meet: "surfaces",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: { type: "body", body: "floor", frame: "face" },
      b: { type: "body", body: "crate", frame: "face" },
    }],
  });
  const body: IAutoMovieStagedBody = played.motion.bodies[1]!;
  const placement: IAutoMovieStagedPlacement = body.placements[0]!;
  const after: IAutoMovieMotionInterval = { start: 0.5, end: 1 };
  const motion: IAutoMovieStagedMotion = {
    ...played.motion, bodies: [played.motion.bodies[0]!, {
      ...body,
      placements: [
        { ...placement, interval: { start: 0, end: 0.5 } },
        { ...placement, interval: after },
      ],
      parted: [{ link: 1, interval: after, place: placement.place, attitude: placement.attitude }],
    }],
  };
  return createContext({ ...played, motion }, null);
}
