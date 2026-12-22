import type { MirrorOp } from "./MirrorOp";

/** How the signed or sided fields of one part change, by field name. */
export type MirrorRow = Readonly<Partial<Record<string, MirrorOp>>>;
