import { ArchetypeMassLocal } from "./ArchetypeMassLocal";

/**
 * The shared local owner supplies primitive or cell principal data.
 */
export type IMassLocal = NonNullable<ReturnType<typeof ArchetypeMassLocal>>;
