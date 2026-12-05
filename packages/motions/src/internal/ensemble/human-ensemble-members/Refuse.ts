export type Refuse = (
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
) => never;
