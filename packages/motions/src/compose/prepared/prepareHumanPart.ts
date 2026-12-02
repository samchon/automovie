import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

/*
 * A part from only what a command produced, every other list empty, so a
 * command names its tracks, events, contacts, claims and holds as data and
 * nothing more.
 */
export function prepareHumanPart(
  props: Partial<IAutoMovieMotionHumanPreparedPart>,
): IAutoMovieMotionHumanPreparedPart {
  return {
    tracks: props.tracks ?? [],
    inputs: props.inputs ?? [],
    events: props.events ?? [],
    contacts: props.contacts ?? [],
    claims: props.claims ?? [],
    defaults: props.defaults ?? [],
    variations: props.variations ?? [],
    holds: props.holds ?? [],
    wears: props.wears ?? [],
    mounts: props.mounts ?? [],
    drives: props.drives ?? [],
    launches: props.launches ?? [],
    cues: props.cues ?? [],
    weapons: props.weapons ?? [],
    modifiers: props.modifiers ?? [],
    limits: props.limits ?? [],
    forces: props.forces ?? [],
    flights: props.flights ?? 0,
    ...(props.wields === undefined ? {} : { wields: props.wields }),
    ...(props.ends === undefined ? {} : { ends: props.ends }),
  };
}
