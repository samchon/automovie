/**
 * The events the transfer's instants carry: each stance's name where it is
 * reached.
 */
export const EVENTS = {
  clasp: "sourceSupported",
  stand: "clasped",
  lead: "standingTogether",
  follow: "leadingFoot",
  sit: "destinationFeet",
  release: "destinationSupported",
  end: "released",
} as const;
