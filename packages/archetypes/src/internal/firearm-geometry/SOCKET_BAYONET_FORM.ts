/** The form of a socket bayonet in shares of its own sizes, estimates. */
export const SOCKET_BAYONET_FORM = {
  /** The socket's lengths from its lower end, and how far a collar stands out there, a share of the wall. */
  collar: [
    [0, 0.8],
    [0.07, 0.8],
    [0.09, 0],
    [1, 0],
  ],

  /** A side of the blade from its edge to its ridge: shares of the way, and what is left of the triangle. */
  hollow: [
    [0.2, 0.86],
    [0.5, 0.7],
    [0.8, 0.86],
  ],

  /** The blade's lengths from its shoulder, and what is left of its section there. */
  taper: [
    [0, 1],
    [0.98, 0.02],
    [1, 0.004],
  ],
} as const;
