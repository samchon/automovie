/** Refuse an ensemble input on one axis. */
export type Refuse = (
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
) => never;
