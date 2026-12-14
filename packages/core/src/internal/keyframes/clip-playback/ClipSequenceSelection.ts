/** A channel's latest started candidate at a shot time, given a sample's ordinals. */
export type ClipSequenceSelection<Candidate> = (
  t: number,
  ordinals: number[] | undefined,
) => Candidate | undefined;
