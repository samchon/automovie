import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

/**
 * Build a part from the tracks, events and other records a command supplies.
 *
 * Fill omitted record lists with empty arrays.
 */
export function prepareMotionPart(
  props: Partial<IAutoMovieMotionHumanPreparedPart>,
): IAutoMovieMotionHumanPreparedPart {
  return {
    tracks: props.tracks ?? [],
    inputs: props.inputs ?? [],
    events: props.events ?? [],
    contacts: props.contacts ?? [],
    ...(props.bears === undefined ? {} : { bears: props.bears }),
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
