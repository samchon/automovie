/**
 * The maker's bike read.
 */
const PELOTON: string =
  "Peloton Bike user manual, specifications: 135 lb (61 kg), a 4 x 2 ft (120 x 60 cm) footprint (https://manualshive.com/en/manual/peloton/pl-01/1523449?page=7)";

/**
 * What no source read gives.
 */
const UNREAD: string =
  "the Peloton manual read lists the saddle and the handlebar as adjustable but gives no figure";

export const AutoMovieArchetypeExerciseBikeData = {
  PELOTON,
  UNREAD,
} as const;
