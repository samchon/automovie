/** The next launch or first strictly later grip that takes the prop. */
export type Handover = (
  time: number,
  next: number | undefined,
) => number | undefined;
