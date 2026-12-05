/**
 * Whether a configuration is valid by a reading of another alone.
 */
export type Cover<State> = (other: State) => boolean;
