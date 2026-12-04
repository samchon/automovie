export function trim(values: bigint[]): bigint[] {
  while (values.at(-1) === 0n) values.pop();
  return values;
}
