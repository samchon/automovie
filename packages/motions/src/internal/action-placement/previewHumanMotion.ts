import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

/** Retain the prepared display without publishing an unrealized action's effects. */
export function previewHumanMotion(motion: IAutoMovieMotionHumanPrepared): IAutoMovieMotionHumanPrepared {
  const { decisive, launch, wields, offers, ...display } = motion;
  return {
    ...display,
    events: [],
    contacts: motion.contacts.filter((contact) =>
      contact.support.kind === "ground" &&
      (contact.kind === "plant" || contact.kind === "pivot" || contact.kind === "bear")),
    claims: [],
    holds: [],
    wears: [],
    mounts: [],
    drives: [],
    launches: [],
    cues: [],
    weapons: [],
    forces: [],
    flights: 0,
    physicalWindow: null,
  };
}
