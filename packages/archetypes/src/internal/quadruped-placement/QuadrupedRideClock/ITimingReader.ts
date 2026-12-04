import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";

/** Read one committed gait's clock at a film second. */
export type ITimingReader = (t: number) => AutoMovieArchetypeQuadrupedGait.ITiming;
