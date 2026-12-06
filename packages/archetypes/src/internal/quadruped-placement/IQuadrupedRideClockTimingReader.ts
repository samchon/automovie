import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

/** Read one committed gait's clock at a film second. */
export type IQuadrupedRideClockTimingReader = (t: number) => AutoMovieArchetypeQuadrupedGait.ITiming;
